import { lazy, memo, Suspense, useMemo, useRef } from 'react';
import type { ComponentType } from 'react';
import ReportActions from '@/components/ReportActions.tsx';
import AlertBox from '@/components/AlertBox.tsx';
import { EXTERNAL_RESOURCES } from '@/lib/links.ts';
import { useLocaleDict } from '@/lib/i18n/LocaleProvider.tsx';
import { readVerdict } from '@/lib/ui/verdict.ts';
import type { AnalyzeIoCMeta, StreamStatus } from '@/lib/types/analysis.ts';

type AIResponsePanelProps = {
    startedAt: string;
    onRepeat: (ioc: string) => void;
    data: string;
    error: string;
    loading: boolean;
    status: StreamStatus;
    meta: AnalyzeIoCMeta | null;
};

const sourceLinks = [
    EXTERNAL_RESOURCES.virustotal,
    EXTERNAL_RESOURCES.abuseipdb,
    EXTERNAL_RESOURCES.polyswarm,
    EXTERNAL_RESOURCES.robtex,
];

const SourceEvidence = memo(function SourceEvidence({ meta }: { meta: AnalyzeIoCMeta }) {
    const { locale, texts } = useLocaleDict();
    const numberFormat = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'es-MX');
    const warnings = meta.warnings ?? [];
    if (!meta.sources.length && !warnings.length) return null;

    return (
        <section aria-labelledby="analysis-sources-title" className="space-y-3">
            <h3 id="analysis-sources-title" className="font-semibold text-white">{texts.results.sourcesTitle}</h3>
            {meta.sources.length > 0 && (
                <ul className={meta.sources.length > 1 ? 'grid gap-3 sm:grid-cols-2' : 'max-w-2xl'}>
                    {meta.sources.map(({ name, metrics }) => {
                        const source = sourceLinks.find(({ label }) => label === name);
                        return (
                            <li key={name} className="min-w-0 rounded-xl border border-line bg-surface p-4">
                                <h4 className="mb-3 flex items-center gap-2 font-semibold text-secondary">
                                    <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-primary/10 text-sm">
                                        {name.replace(/[^A-Z]/g, '').slice(0, 2)}
                                    </span>
                                    {source ? (
                                        <a className="underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4" href={source.href} target="_blank" rel="noopener noreferrer">
                                            {name} <span aria-hidden="true">↗</span><span className="sr-only"> ({texts.common.newTab})</span>
                                        </a>
                                    ) : name}
                                </h4>
                                <dl className="space-y-1.5 text-sm">
                                    {metrics.map(({ label, value }) => (
                                        <div key={label} className="flex justify-between gap-3">
                                            <dt>{label}</dt>
                                            <dd className="font-mono font-semibold tabular-nums wrap-anywhere">
                                                {typeof value === 'number' ? numberFormat.format(value) : value ? texts.common.yes : texts.common.no}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </li>
                        );
                    })}
                </ul>
            )}
            {warnings.length > 0 && (
                <AlertBox
                    variant="warning"
                    role="status"
                    ariaLive="polite"
                    lines={warnings.map(({ message }) => ({ title: message }))}
                />
            )}
        </section>
    );
});

function PlainAnalysisText({ data }: { data: string }) {
    return <p className="whitespace-pre-wrap">{data}</p>;
}

const AnalysisMarkdown = lazy<ComponentType<{ data: string; streaming: boolean }>>(() => import('@/components/AnalysisMarkdown.tsx')
    .catch(() => ({ default: PlainAnalysisText })));

export default function AIResponsePanel({ startedAt, onRepeat, data, error, loading, status, meta }: AIResponsePanelProps) {
    const { locale, texts } = useLocaleDict();
    const dateFormat = useMemo(() => new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'es-MX', {
        dateStyle: 'medium', timeStyle: 'medium',
    }), [locale]);
    const results = texts.results;
    const heading = useRef<HTMLHeadingElement>(null);

    if (status === 'idle') return null;
    const summary = readVerdict(data, status);
    const verdict = summary?.label.toLowerCase();
    const body = summary?.body ?? data;
    const accent = verdict === 'malicioso' || verdict === 'malicious' ? 'border-danger'
        : verdict === 'sospechoso' || verdict === 'suspicious' ? 'border-warning'
        : verdict === 'benigno' || verdict === 'benign' ? 'border-emerald-400'
        : 'border-secondary';

    return (
        <section
            className="mt-10 min-w-0"
            aria-labelledby="analysis-results-title"
        >
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-4">
                <h2 ref={heading} tabIndex={-1} id="analysis-results-title" className="text-2xl font-semibold text-white">{results.title}</h2>
                <time className="text-sm text-slate-400" dateTime={startedAt}>{dateFormat.format(new Date(startedAt))}</time>
            </header>

            <div className="space-y-5 py-5 text-gray-100">
                <div className="flex items-center gap-3 text-sm text-slate-200">
                    <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${loading ? 'bg-primary motion-safe:animate-pulse' : 'bg-secondary'}`}
                        aria-hidden="true"
                    />
                    <span>{texts.status.messages[status]}</span>
                </div>

                {error && (
                    <AlertBox
                        variant="error"
                        role="alert"
                        lines={[{ title: results.errorTitle, detail: error }]}
                    />
                )}

                {meta && (
                    <dl className="grid gap-3 rounded-xl bg-surface p-4 text-sm text-slate-200 sm:grid-cols-3">
                        <div className="min-w-0">
                            <dt className="font-semibold text-secondary">{results.iocLabel}</dt>
                            <dd className="wrap-anywhere font-mono">{meta.ioc}</dd>
                        </div>
                        <div>
                            <dt className="font-semibold text-secondary">{results.typeLabel}</dt>
                            <dd>{meta.type === 'domain' ? texts.search.domain : meta.type}</dd>
                        </div>
                        {meta.hasEvidence && (
                            <div className="min-w-0">
                                <dt className="font-semibold text-secondary">{results.modelLabel}</dt>
                                <dd className="wrap-anywhere">{meta.model}</dd>
                            </div>
                        )}
                    </dl>
                )}

                {status === 'no_data' && <p>{results.noEvidence}</p>}
                {data && (
                    <article
                        aria-labelledby="analysis-verdict-title"
                        aria-busy={loading}
                        className={`space-y-3 rounded-xl border-l-4 bg-surface p-5 wrap-anywhere sm:p-7 ${accent}`}
                    >
                        <h3 id="analysis-verdict-title" className="text-xl font-semibold text-white">{results.verdictTitle}</h3>
                        {summary && (
                            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-4">
                                <p className="text-2xl font-bold">{summary.label}</p>
                                {summary.confidence && (
                                    <p className="text-sm text-slate-300">
                                        {results.confidence} <strong className="text-white">{summary.confidence}</strong>
                                    </p>
                                )}
                            </div>
                        )}
                        {body && (
                            <div className="report">
                                <Suspense fallback={<PlainAnalysisText data={body} />}>
                                    <AnalysisMarkdown data={body} streaming={status === 'streaming'} />
                                </Suspense>
                            </div>
                        )}
                        <p className="text-sm text-slate-300">{results.caution}</p>
                    </article>
                )}

                {meta && <SourceEvidence meta={meta} />}

                {meta && (status === 'done' || status === 'no_data') && (
                    <ReportActions meta={meta} startedAt={startedAt} data={data} onRepeat={(ioc) => {
                        heading.current?.focus();
                        onRepeat(ioc);
                    }} />
                )}
            </div>
        </section>
    );
}
