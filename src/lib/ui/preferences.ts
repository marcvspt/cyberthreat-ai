import { isAllowedModel } from '@/lib/catalog/models.ts';
import type { ApiKeys } from '@/lib/types/api-keys.ts';

export const STORAGE_KEYS = { model: 'ctai:selected-model', keys: 'ctai_api_keys' } as const;
const OPT_IN_PREFIX = 'remember:';
export const EMPTY_KEYS: ApiKeys = { openrouter: '', virustotal: '', abuseipdb: '', polyswarm: '' };

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Preference = keyof typeof STORAGE_KEYS;

export function normalizeKeys(value: unknown) {
    const keys = { ...EMPTY_KEYS };
    if (value && typeof value === 'object') {
        for (const id of Object.keys(keys) as (keyof ApiKeys)[]) {
            const field = (value as Record<string, unknown>)[id];
            if (typeof field === 'string') keys[id] = field.trim();
        }
    }
    return keys;
}

export function hasKeys(keys: ApiKeys) {
    return Object.values(keys).some(Boolean);
}

function read<T>(store: () => Store, id: Preference, parse: (raw: string) => T | null) {
    try {
        const storage = store();
        const raw = storage.getItem(STORAGE_KEYS[id]);
        if (raw === null) return { value: null, error: false };
        const value = parse(raw);
        // Descarta también los modelos antiguos guardados sin petición explícita.
        if (value === null) storage.removeItem(STORAGE_KEYS[id]);
        return { value, error: false };
    } catch {
        return { value: null, error: true };
    }
}

export function readModel(store: () => Store) {
    return read(store, 'model', raw => {
        const model = raw.startsWith(OPT_IN_PREFIX) ? raw.slice(OPT_IN_PREFIX.length) : '';
        return isAllowedModel(model) ? model : null;
    });
}

export function readKeys(store: () => Store) {
    return read(store, 'keys', raw => {
        const keys = normalizeKeys(JSON.parse(raw));
        return hasKeys(keys) ? keys : null;
    });
}

type Selection = { id: 'model'; value: string } | { id: 'keys'; value: ApiKeys };

export function savePreference(store: () => Store, selection: Selection, remember: boolean) {
    const key = STORAGE_KEYS[selection.id];
    try {
        const storage = store();
        if (!remember || (selection.id === 'keys' && !hasKeys(selection.value))) {
            storage.removeItem(key);
            return { remembered: false, error: false };
        }
        const raw = selection.id === 'model' ? OPT_IN_PREFIX + selection.value : JSON.stringify(selection.value);
        storage.setItem(key, raw);
        return { remembered: true, error: false };
    } catch {
        return { remembered: false, error: true };
    }
}
