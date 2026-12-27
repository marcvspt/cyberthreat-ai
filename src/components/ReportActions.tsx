import { useState } from 'react';
import { TEXTS_GENERAL } from '@/lib/texts.ts';
import type { AnalyzeIoCMeta } from '@/lib/types/analysis.ts';

type Props = {
    meta: AnalyzeIoCMeta;
    data: string;
    startedAt: string;
    onRepeat: (ioc: string) => void;
};

export default function ReportActions({ meta, data, startedAt, onRepeat }: Props) {
    const [notice, setNotice] = useState('');
    const { results } = TEXTS_GENERAL;

    async function copy(value: string) {
        try {
            await navigator.clipboard.writeText(value);
            setNotice(results.copied);
        } catch {
            setNotice(results.failed);
        }
    }

    function copyReport() {
        const evidence = meta.sources.map(({ name, metrics }) => [
            name,
            ...metrics.map(({ label, value }) => {
                const display = typeof value === 'number' ? value : value ? TEXTS_GENERAL.common.yes : TEXTS_GENERAL.common.no;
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
            <p role="status" className="mt-2 text-sm text-secondary empty:mt-0">{notice}</p>
        </div>
    );
}
