import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_MODEL, isAllowedModel } from '@/lib/catalog/models.ts';
import { readModel, savePreference, STORAGE_KEYS } from '@/lib/ui/preferences.ts';

export function usePersistentModel() {
    const [selectedModel, setSelectedModel] = useState<string>(DEFAULT_MODEL);
    const [rememberModel, setRememberModel] = useState(false);
    const [storageError, setStorageError] = useState(false);

    useEffect(() => {
        function handleStorage(event: StorageEvent) {
            if (event.key === null || (event.key === STORAGE_KEYS.model && !event.newValue)) {
                setRememberModel(false);
                setStorageError(false);
            }
        }
        window.addEventListener('storage', handleStorage);
        const { value, error } = readModel(() => window.localStorage);
        if (value) {
            setSelectedModel(value);
            setRememberModel(true);
        }
        setStorageError(error);
        return () => window.removeEventListener('storage', handleStorage);
    }, []);

    const onModelChange = useCallback((model: string, persist: boolean) => {
        if (!isAllowedModel(model)) {
            return;
        }

        setSelectedModel(model);
        if (!persist && !rememberModel) return;
        const result = savePreference(() => window.localStorage, { id: 'model', value: model }, persist);
        setRememberModel(result.remembered);
        setStorageError(result.error);
    }, [rememberModel]);

    return {
        selectedModel,
        rememberModel,
        modelStorageError: storageError,
        onModelChange,
    };
}
