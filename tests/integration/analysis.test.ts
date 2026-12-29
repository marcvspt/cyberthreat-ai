import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOpenRouterStream } from '@/lib/server/openrouter.ts';
import { fetchAllSources, fetchProviderJson } from '@/lib/server/providers/fetcher.ts';
import { createAnalysisMeta, createNoDataStream } from '@/lib/server/sse.ts';
import { readSse } from '@/lib/sse.ts';
import { en } from '@/lib/i18n/en.ts';
import type { OpenRouterStreamParams } from '@/lib/types/analysis.ts';
import { parseAnalysisMeta } from '@/lib/ui/ctai-client.ts';
import { analysis } from '../fixtures/analysis.ts';

function openRouterParams(requestSignal = new AbortController().signal): OpenRouterStreamParams {
    return {
        iocType: 'ip',
        meta: createAnalysisMeta(analysis, 'openrouter/auto'),
        apiKey: 'test-key',
        siteUrl: 'https://example.test',
        requestSignal,
    };
}

async function collectEvents(body: ReadableStream<Uint8Array>) {
    const events = [];
    for await (const { event, data } of readSse(body)) events.push({ event, payload: JSON.parse(data) });
    return events;
}

test('la cancelación de CTI llega al fetch y detiene la agregación', { timeout: 1000 }, async (context) => {
    const request = new AbortController();
    const provider: { signal?: AbortSignal } = {};
    context.mock.method(globalThis, 'fetch', async (_url: URL, init: RequestInit) => {
        const signal = init.signal;
        if (!signal) throw new Error('Falta la señal');
        provider.signal = signal;
        return new Promise<Response>((_resolve, reject) => {
            signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        });
    });
    const pending = fetchAllSources([{
        name: 'Fixture',
        fetch: async () => {
            await fetchProviderJson('Fixture', 'https://example.test', { signal: request.signal });
            return [];
        },
    }], request.signal);
    request.abort();
    await assert.rejects(pending, { name: 'AbortError' });
    assert.equal(provider.signal?.aborted, true);
});

test('el flujo sin datos entrega metadatos interpretables por el cliente y termina sin texto', async () => {
    const meta = createAnalysisMeta({ ...analysis, sources: [] }, 'openrouter/auto');
    const events = await collectEvents(createNoDataStream(meta));
    assert.deepEqual(events.map(({ event }) => event), ['meta', 'done']);
    assert.equal(parseAnalysisMeta(events[0].payload).hasEvidence, false);
    assert.throws(() => parseAnalysisMeta({ ...meta, sources: [null] }));
});

test('OpenRouter entrega el contenido visible y separa instrucciones de evidencia', async (context) => {
    context.mock.method(globalThis, 'fetch', async (_url: URL, init: RequestInit) => {
        const { messages } = JSON.parse(String(init.body));
        assert.equal(messages[0].role, 'system');
        assert.equal(messages[1].role, 'user');
        assert.deepEqual(JSON.parse(messages[1].content).sources, analysis.sources);
        return new Response([
            'data: {"model":"test/model","choices":[{"delta":{"reasoning":"privado"}}]}',
            'data: {"choices":[{"delta":{"content":"Veredicto"}}]}',
            'data: [DONE]',
        ].join('\n\n') + '\n\n');
    });
    const events = await collectEvents(createOpenRouterStream(openRouterParams()));
    assert.deepEqual(events.map(({ event }) => event), ['meta', 'model', 'chunk', 'done']);
    assert.deepEqual(events[2].payload, { content: 'Veredicto' });
});

test('OpenRouter termina con error si el stream se cierra sin señal de fin', async (context) => {
    context.mock.method(globalThis, 'fetch', async () => new Response('data: {"choices":[{"delta":{"content":"Parcial"}}]}\n\n'));
    const events = await collectEvents(createOpenRouterStream(openRouterParams()));
    assert.deepEqual(events.map(({ event }) => event), ['meta', 'chunk', 'error']);
    assert.equal(events[2].payload.errorType, 'api_unavailable');
});

test('OpenRouter conserva la evidencia cuando rechaza la clave antes de generar', async (context) => {
    context.mock.method(globalThis, 'fetch', async () => new Response('Detalle privado', { status: 401 }));
    const events = await collectEvents(createOpenRouterStream(openRouterParams()));
    assert.deepEqual(events.map(({ event }) => event), ['meta', 'error']);
    assert.deepEqual(events[0].payload.sources, analysis.sources);
    assert.equal(events[1].payload.errorType, 'invalid_api_key');
    assert.doesNotMatch(events[1].payload.error, /Detalle privado/);
});

test('cancelar el stream de salida aborta OpenRouter mientras inicia la consulta', { timeout: 1000 }, async (context) => {
    const upstream: { signal?: AbortSignal } = {};
    context.mock.method(globalThis, 'fetch', async (_url: URL, init: RequestInit) => {
        const signal = init.signal;
        if (!signal) throw new Error('Falta la señal');
        upstream.signal = signal;
        return new Promise<Response>((_resolve, reject) => {
            signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        });
    });
    const reader = createOpenRouterStream(openRouterParams()).getReader();
    assert.match(new TextDecoder().decode((await reader.read()).value), /event: meta/);
    await reader.cancel();
    assert.equal(upstream.signal?.aborted, true);
});

for (const [reason, errorType, message] of [
    ['length', 'token_limit', en.errors.tokenLimit],
    ['content_filter', 'content_filter', en.errors.contentFilter],
    ['stop', 'empty_response', en.errors.emptyResponse],
    ['error', 'model_error', en.errors.modelError],
] as const) {
    test(`OpenRouter distingue ${errorType} sin exponer el contenido del proveedor`, async context => {
        context.mock.method(globalThis, 'fetch', async (_url: URL, init: RequestInit) => {
            assert.match(JSON.parse(String(init.body)).messages[0].content, /Respond in English/);
            const delta = { reasoning: 'privado', content: reason === 'length' ? 'Partial' : '' };
            const frame = { model: 'test/model', choices: [{ delta, finish_reason: reason }] };
            return new Response(`data: ${JSON.stringify(frame)}\n\ndata: [DONE]\n\n`);
        });
        const events = await collectEvents(createOpenRouterStream({ ...openRouterParams(), locale: 'en' }));
        assert.equal(events.at(-1)?.event, 'error');
        assert.deepEqual(events.at(-1)?.payload, { stage: 'ai', errorType, error: message });
        assert.ok(!events.some(({ event }) => event === 'done'));
        assert.doesNotMatch(JSON.stringify(events), /privado/);
    });
}
