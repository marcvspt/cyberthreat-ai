import { useEffect, useRef, useState } from 'react';
import { useLocaleDict } from '@/lib/i18n/LocaleProvider.tsx';
import type { AnalyzeIoCMeta } from '@/lib/types/analysis.ts';

type Props = {
    meta: AnalyzeIoCMeta;
    data: string;
    startedAt: string;
    onRepeat: (ioc: string) => void;
};

export default function ReportActions({ meta, data, startedAt, onRepeat }: Props) {
    const { texts } = useLocaleDict();
    const [notice, setNotice] = useState('');
    const [manualCopy, setManualCopy] = useState<{ value: string } | null>(null);
    const copyField = useRef<HTMLTextAreaElement>(null);
    const { results } = texts;

    useEffect(() => {
        if (!manualCopy) return;
        copyField.current?.focus();
        copyField.current?.select();
    }, [manualCopy]);

    async function copy(value: string) {
        setNotice('');
        setManualCopy(null);
        try {
            await navigator.clipboard.writeText(value);
            setNotice(results.copied);
        } catch {
            setManualCopy({ value });
            setNotice(results.failed);
        }
    }

    function copyReport() {
        const evidence = meta.sources.map(({ name, metrics }) => [
            name,
            ...metrics.map(({ label, value }) => {
                const display = typeof value === 'number' ? value : value ? texts.common.yes : texts.common.no;
                return `- ${label}: ${display}`;
            }),
        ].join('\n'));
        const warnings = meta.warnings?.map(({ message }) => message) ?? [];
        return copy([meta.ioc, meta.type, startedAt, meta.model, data, ...evidence, ...warnings, results.caution].join('\n\n'));
    }

    function download() {
        const report = JSON.stringify({ startedAt, ...meta, verdict: data || null }, null, 2);
        const url = URL.createObjectURL(new Blob([report], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'cyberthreat-ai.json';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    return (
        <div>
            <div className="flex flex-wrap gap-3">
                <button type="button" className="action" onClick={() => copy(meta.ioc)}>{results.copy}</button>
                {data && <button type="button" className="action" onClick={copyReport}>{results.copyReport}</button>}
                <button type="button" className="action" onClick={download}>{results.download}</button>
                <button type="button" className="action" onClick={() => onRepeat(meta.ioc)}>{results.repeat}</button>
            </div>
            <p id="copy-notice" role="status" className="mt-2 text-sm text-secondary empty:mt-0">{notice}</p>
            {manualCopy && (
                <label className="mt-3 block text-sm font-semibold">
                    {results.manualCopy}
                    <textarea
                        readOnly
                        aria-describedby="copy-notice"
                        value={manualCopy.value}
                        rows={manualCopy.value === meta.ioc ? 2 : 8}
                        ref={copyField}
                        className="mt-2 block w-full rounded-xl border border-control bg-surface p-3 font-mono text-base font-normal"
                    />
                </label>
            )}
        </div>
    );
}
