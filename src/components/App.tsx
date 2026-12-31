import { LocaleProvider } from '@/lib/i18n/LocaleProvider.tsx';
import { getLinks } from '@/lib/links.ts';
import type { LocaleCode } from '@/lib/i18n/locale.ts';
import { useLocaleDict } from '@/lib/i18n/LocaleProvider.tsx';
import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { useAnalyzeIoC } from '@/lib/ui/useAnalyzeIoC.ts';
import { useApiKeys } from '@/lib/ui/useApiKeys.ts';
import IoCSearchForm from '@/components/IoCSearchForm.tsx';
import AIResponsePanel from '@/components/AIResponsePanel.tsx';
const ApiKeysModal = lazy(() => import('@/components/ApiKeysModal.tsx'));

export default function App({ locale }: { locale: LocaleCode }) {
    return <LocaleProvider locale={locale}><Analyzer /></LocaleProvider>;
}

function Analyzer() {
    const { locale, texts } = useLocaleDict();
    const { LEGAL_LINKS } = getLinks(locale);
    const { keys, remember, notice, saveKeys, hasCustomKeys } = useApiKeys();
    const { startedAt, data, error, loading, status, meta, modelSettings, handleSubmit, cancelAnalysis } = useAnalyzeIoC(keys);
    const [modalOpen, setModalOpen] = useState(false);
    const settingsTrigger = useRef<HTMLButtonElement | null>(null);

    const openSettings = useCallback((trigger: HTMLButtonElement) => {
        settingsTrigger.current = trigger;
        setModalOpen(true);
    }, []);

    return (
        <div>
            <p id="ioc-notice" className="mb-4 max-w-[72ch] text-sm leading-6 text-slate-300">
                {texts.search.notice}{' '}
                {LEGAL_LINKS.map(({ id, href, label }) => (
                    <a key={id} href={href} className="mr-3 inline-block text-secondary underline underline-offset-4">{label}</a>
                ))}
            </p>
            <IoCSearchForm
                loading={loading}
                onSubmit={handleSubmit}
                onCancel={cancelAnalysis}
                hasCustomKeys={hasCustomKeys}
                onOpenSettings={openSettings}
                {...modelSettings}
            />
            <p role="status" className="mt-3 text-sm text-secondary empty:mt-0">{notice}</p>
            <p role="status" className="sr-only">{status === 'idle' ? '' : texts.status.messages[status]}</p>
            <AIResponsePanel startedAt={startedAt} onRepeat={handleSubmit} data={data} error={error} loading={loading} status={status} meta={meta} />
            {modalOpen && (
                <Suspense fallback={<p role="status">{texts.settings.opening}</p>}>
                    <ApiKeysModal remember={remember}
                        keys={keys}
                        onSave={saveKeys}
                        onClose={() => {
                            setModalOpen(false);
                            settingsTrigger.current?.focus();
                        }}
                    />
                </Suspense>
            )}
        </div>
    );
}
