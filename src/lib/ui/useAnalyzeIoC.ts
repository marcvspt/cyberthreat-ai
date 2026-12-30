import { useCallback, useEffect, useRef, useState } from 'react';
import { readSse } from '@/lib/sse.ts';
import { useLocaleDict } from '@/lib/i18n/LocaleProvider.tsx';
import type { ApiKeys } from '@/lib/types/api-keys.ts';
import type { StreamStatus, AnalyzeIoCMeta } from '@/lib/types/analysis.ts';
import { usePersistentModel } from '@/lib/ui/usePersistentModel.ts';
import { buildHttpErrorMessage, buildRequestHeaders, buildUiErrorMessage, parseAnalysisMeta } from '@/lib/ui/ctai-client.ts';

export function useAnalyzeIoC(keys: ApiKeys) {
    const { locale, texts } = useLocaleDict();
    const modelSettings = usePersistentModel();
    const { selectedModel } = modelSettings;
    const [data, setData] = useState('');
    const [error, setError] = useState('');
    const [status, setStatus] = useState<StreamStatus>('idle');
    const [meta, setMeta] = useState<AnalyzeIoCMeta | null>(null);
    const [startedAt, setStartedAt] = useState('');
    const activeRequest = useRef<AbortController | null>(null);
    const loading = status === 'analyzing' || status === 'streaming';

    useEffect(() => () => {
        activeRequest.current?.abort();
        activeRequest.current = null;
    }, []);

    const cancelAnalysis = useCallback(() => {
        const request = activeRequest.current;
        if (!request) return;
        activeRequest.current = null;
        request.abort();
        setData('');
        setStatus('cancelled');
    }, []);

    const handleSubmit = useCallback(async (ioc: string) => {
        if (activeRequest.current || !ioc) return;
        setStartedAt(new Date().toISOString());
        const request = new AbortController();
        activeRequest.current = request;
        setStatus('analyzing');
        setMeta(null);
        setData('');
        setError('');

        const fail = (message: string) => {
            setData('');
            setError(message);
            setStatus('error');
        };

        try {
            const query = new URLSearchParams({ ioc, lang: locale, model: selectedModel });
            const response = await fetch(`/api/ctai?${query}`, {
                headers: buildRequestHeaders(keys),
                signal: request.signal,
            });
            if (activeRequest.current !== request) return;

            if (!response.ok) {
                const result = await response.json().catch(() => null);
                if (activeRequest.current === request) {
                    if (result?.meta) setMeta(parseAnalysisMeta(result.meta, texts));
                    fail(buildHttpErrorMessage(response.status, result, texts));
                }
                return;
            }

            if (!response.body) {
                fail(texts.errors.streamUnavailable);
                return;
            }

            let hasEvidence: boolean | undefined;
            for await (const { event: name, data: frame } of readSse(response.body)) {
                if (activeRequest.current !== request) return;
                const payload = JSON.parse(frame);

                switch (name) {
                    case 'meta': {
                        const analysisMeta = parseAnalysisMeta(payload, texts);
                        setMeta(analysisMeta);
                        hasEvidence = analysisMeta.hasEvidence;
                        if (hasEvidence) setStatus('streaming');
                        break;
                    }
                    case 'model': {
                        const model: unknown = payload?.model;
                        if (typeof model === 'string') {
                            setMeta((current) => current ? { ...current, model } : current);
                        }
                        break;
                    }
                    case 'chunk': {
                        const content: unknown = payload?.content;
                        if (typeof content === 'string') setData((current) => current + content);
                        break;
                    }
                    case 'error':
                        fail(buildUiErrorMessage(payload, texts));
                        return;
                    case 'done':
                        if (payload?.done !== true || hasEvidence === undefined) {
                            fail(texts.errors.streamInvalid);
                            return;
                        }
                        setStatus(hasEvidence ? 'done' : 'no_data');
                        return;
                }
            }

            if (activeRequest.current === request) fail(texts.errors.streamInterrupted);
        } catch (cause: unknown) {
            if (activeRequest.current === request) {
                const invalidStream = cause instanceof SyntaxError
                    || (cause instanceof Error && cause.message === texts.errors.streamInvalid);
                fail(invalidStream ? texts.errors.streamInvalid : texts.errors.streamInterrupted);
            }
        } finally {
            if (activeRequest.current === request) activeRequest.current = null;
        }
    }, [keys, selectedModel, locale, texts]);

    return { startedAt, data, error, loading, status, meta, modelSettings, handleSubmit, cancelAnalysis };
}
