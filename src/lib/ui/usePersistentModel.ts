import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_MODEL, isAllowedModel } from '@/lib/catalog/models.ts';

const MODEL_STORAGE_KEY = 'ctai:selected-model';
const OPT_IN_PREFIX = 'remember:';

export function usePersistentModel() {
    const [selectedModel, setSelectedModel] = useState<string>(DEFAULT_MODEL);
    const [rememberModel, setRememberModel] = useState(false);
    const [storageError, setStorageError] = useState(false);

    useEffect(() => {
        function handleStorage(event: StorageEvent) {
            if (event.key === null || (event.key === MODEL_STORAGE_KEY && !event.newValue)) {
                setRememberModel(false);
                setStorageError(false);
            }
        }
        window.addEventListener('storage', handleStorage);
        try {
            const saved = window.localStorage.getItem(MODEL_STORAGE_KEY);
            const model = saved?.startsWith(OPT_IN_PREFIX) ? saved.slice(OPT_IN_PREFIX.length) : '';
            if (isAllowedModel(model)) {
                setSelectedModel(model);
                setRememberModel(true);
            } else if (saved !== null) {
                // Las versiones anteriores guardaban la selección automáticamente.
                window.localStorage.removeItem(MODEL_STORAGE_KEY);
            }
        } catch {
            // La selección sigue disponible aunque localStorage esté bloqueado.
        }
        return () => window.removeEventListener('storage', handleStorage);
    }, []);

    const onModelChange = useCallback((model: string, persist: boolean) => {
        if (!isAllowedModel(model)) {
            return;
        }

        setSelectedModel(model);
        if (!persist && !rememberModel) return;
        try {
            if (persist) window.localStorage.setItem(MODEL_STORAGE_KEY, OPT_IN_PREFIX + model);
            else window.localStorage.removeItem(MODEL_STORAGE_KEY);
            setRememberModel(persist);
            setStorageError(false);
        } catch {
            setStorageError(true);
        }
    }, [rememberModel]);

    return {
        selectedModel,
        rememberModel,
        modelStorageError: storageError,
        onModelChange,
    };
}
