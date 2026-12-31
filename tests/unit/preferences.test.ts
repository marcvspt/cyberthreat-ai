import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_MODEL } from '@/lib/catalog/models.ts';
import { buildRequestHeaders } from '@/lib/ui/ctai-client.ts';
import { EMPTY_KEYS, normalizeKeys, readKeys, readModel, savePreference, STORAGE_KEYS } from '@/lib/ui/preferences.ts';

function memory() {
    const data = new Map<string, string>();
    const store = () => ({
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => data.set(key, value),
        removeItem: (key: string) => data.delete(key),
    });
    return { data, store };
}

const model = { id: 'model', value: DEFAULT_MODEL } as const;
const keys = { id: 'keys', value: normalizeKeys({ virustotal: ' synthetic ', unknown: 'ignored' }) } as const;

test('sin elección o al rechazar no se persiste ni se borra otro dato', () => {
    const { data, store } = memory();
    data.set('other', 'ok');
    assert.deepEqual(readKeys(store), { value: null, error: false });
    assert.deepEqual(readModel(store), { value: null, error: false });
    for (const selection of [model, keys]) {
        assert.deepEqual(savePreference(store, selection, false), { remembered: false, error: false });
    }
    assert.deepEqual([...data.keys()], ['other']);
});

test('recarga y retirada independientes, olvidar mantiene el envío de la sesión y limpiar lo evita', () => {
    const { store } = memory();
    savePreference(store, model, true);
    assert.equal(readKeys(store).value, null);
    savePreference(store, keys, true);
    const active = readKeys(store).value!;
    assert.deepEqual(Object.keys(buildRequestHeaders(active)), ['X-VT-Key']);
    assert.equal(readModel(store).value, DEFAULT_MODEL);
    savePreference(store, keys, false);
    assert.equal(readKeys(store).value, null);
    assert.equal(readModel(store).value, DEFAULT_MODEL);
    assert.equal(Object.keys(buildRequestHeaders(active)).length, 1);
    savePreference(store, keys, true);
    savePreference(store, model, false);
    assert.equal(readModel(store).value, null);
    assert.ok(readKeys(store).value);
    savePreference(store, { id: 'keys', value: EMPTY_KEYS }, true);
    assert.equal(readKeys(store).value, null);
    assert.deepEqual(buildRequestHeaders(EMPTY_KEYS), {});
});

test('ignora modelos automáticos o desconocidos y no expone contenido corrupto', () => {
    const { data, store } = memory();
    for (const value of [DEFAULT_MODEL, 'remember:unknown']) {
        data.set(STORAGE_KEYS.model, value);
        assert.equal(readModel(store).value, null);
        assert.equal(data.has(STORAGE_KEYS.model), false);
    }
    data.set(STORAGE_KEYS.keys, '{invalid');
    assert.deepEqual(readKeys(store), { value: null, error: true });
});

test('bloqueo, errores de lectura, escritura y borrado no confirman persistencia ni filtran valores', () => {
    const fail = (): never => { throw new Error('synthetic'); };
    const { store, data } = memory();
    const blocked = () => ({ getItem: fail, setItem: fail, removeItem: fail });
    for (const access of [fail, blocked]) {
        assert.deepEqual(readKeys(access), { value: null, error: true });
        assert.deepEqual(readModel(access), { value: null, error: true });
        for (const selection of [model, keys]) {
            savePreference(store, selection, true);
            for (const remember of [false, true]) {
                assert.deepEqual(savePreference(access, selection, remember), { remembered: false, error: true });
            }
            assert.ok(data.has(STORAGE_KEYS[selection.id]));
        }
    }
});
