import { useLocaleDict } from '@/lib/i18n/LocaleProvider.tsx';
import { useEffect, useState } from 'react';
import type { ApiKeys } from '@/lib/types/api-keys.ts';
import { EMPTY_KEYS, hasKeys, normalizeKeys, readKeys, savePreference, STORAGE_KEYS } from '@/lib/ui/preferences.ts';

export function useApiKeys() {
    const { texts } = useLocaleDict();
    const [keys, setKeys] = useState<ApiKeys>({ ...EMPTY_KEYS });
    const [remember, setRemember] = useState(false);
    const [notice, setNotice] = useState('');

    useEffect(() => {
        const { value, error } = readKeys(() => window.localStorage);
        if (value) {
            setKeys(value);
            setRemember(true);
        }
        if (error) setNotice(texts.settings.storageError);

        function onStorage(event: StorageEvent) {
            if (event.key === null || (event.key === STORAGE_KEYS.keys && !event.newValue)) {
                setRemember(false);
                setNotice('');
            }
        }
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, [texts]);

    function saveKeys(draft: ApiKeys, persist: boolean) {
        const next = normalizeKeys(draft);
        setKeys(next);
        const result = savePreference(() => window.localStorage, { id: 'keys', value: next }, persist);
        setRemember(result.remembered);
        const messages = texts.settings;
        setNotice(result.error ? messages.storageError : result.remembered ? messages.saved
            : hasKeys(next) ? messages.temporary : messages.removed);
    }

    return { keys, remember, notice, saveKeys, hasCustomKeys: hasKeys(keys) };
}
