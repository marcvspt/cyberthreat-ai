import { LocaleProvider } from '@/lib/i18n/LocaleProvider.tsx';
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
    const { texts } = useLocaleDict();
    const { keys, remember, notice, saveKeys, hasCustomKeys } = useApiKeys();
    const { startedAt, data, error, loading, status, meta, selectedModel, setSelectedModel, handleSubmit, cancelAnalysis } = useAnalyzeIoC(keys);
    const [modalOpen, setModalOpen] = useState(false);
    const settingsTrigger = useRef<HTMLButtonElement | null>(null);

    const openSettings = useCallback((trigger: HTMLButtonElement) => {
        settingsTrigger.current = trigger;
        setModalOpen(true);
    }, []);

    return (
        <div>
            <IoCSearchForm
                loading={loading}
                onSubmit={handleSubmit}
                onCancel={cancelAnalysis}
                hasCustomKeys={hasCustomKeys}
                onOpenSettings={openSettings}
                selectedModel={selectedModel}
                onModelChange={setSelectedModel}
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
