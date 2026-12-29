import { useLocaleDict } from '@/lib/i18n/LocaleProvider.tsx';
import { useEffect, useState } from 'react';
import type { ApiKeys } from '@/lib/types/api-keys.ts';


const STORAGE_KEY = 'ctai_api_keys';

export const EMPTY_KEYS: ApiKeys = {
    openrouter: '',
    virustotal: '',
    abuseipdb: '',
    polyswarm: '',
};

function hasKeys(keys: ApiKeys) {
    return Object.values(keys).some(value => value.trim().length > 0);
}

export function useApiKeys() {
    const { texts } = useLocaleDict();
    const [keys, setKeys] = useState<ApiKeys>({ ...EMPTY_KEYS });
    const [remember, setRemember] = useState(false);
    const [notice, setNotice] = useState('');

    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (!stored) return;
            const parsed = JSON.parse(stored);
            const saved = { ...EMPTY_KEYS };
            for (const id of Object.keys(saved) as (keyof ApiKeys)[]) {
                if (typeof parsed?.[id] === 'string') saved[id] = parsed[id].trim();
            }
            setKeys(saved);
            setRemember(hasKeys(saved));
        } catch {
            setNotice(texts.settings.storageError);
        }
    }, [texts]);

    function saveKeys(draft: ApiKeys, persist: boolean) {
        const next = { ...draft };
        for (const id of Object.keys(next) as (keyof ApiKeys)[]) next[id] = next[id].trim();
        setKeys(next);
        const store = persist && hasKeys(next);
        setRemember(store);
        const messages = texts.settings;
        try {
            if (store) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            else localStorage.removeItem(STORAGE_KEY);
            setNotice(store ? messages.saved : hasKeys(next) ? messages.temporary : messages.removed);
        } catch {
            setNotice(messages.storageError);
        }
    }

    return { keys, remember, notice, saveKeys, hasCustomKeys: hasKeys(keys) };
}
