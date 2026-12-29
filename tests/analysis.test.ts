import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProviderError } from '@/lib/server/errors.ts';
import { getClientIp } from '@/lib/server/http.ts';
import { createOpenRouterStream } from '@/lib/server/openrouter.ts';
import { normalizeAbuseIPDB } from '@/lib/server/providers/abuseipdb.ts';
import { fetchAllSources, fetchProviderJson } from '@/lib/server/providers/fetcher.ts';
import { normalizePolySwarm } from '@/lib/server/providers/polyswarm.ts';
import { normalizeRobtex } from '@/lib/server/providers/robtex.ts';
import { normalizeVirusTotal } from '@/lib/server/providers/virustotal.ts';
import { createAnalysisMeta, createNoDataStream } from '@/lib/server/sse.ts';
import { readSse } from '@/lib/sse.ts';
import { es } from '@/lib/i18n/es.ts';
import { en } from '@/lib/i18n/en.ts';
import { getLinks } from '@/lib/links.ts';
import { isLocaleCode, resolveLocale } from '@/lib/i18n/locale.ts';
import type { IocAnalysisResult, OpenRouterStreamParams } from '@/lib/types/analysis.ts';
import { IOC_EXAMPLES } from '@/lib/catalog/ioc-examples.ts';
import { detectHashType, detectIocType } from '@/lib/validation/ioc.ts';
import { buildHttpErrorMessage, parseAnalysisMeta } from '@/lib/ui/ctai-client.ts';
import { readVerdict } from '@/lib/ui/verdict.ts';

test('el resumen se muestra solo al terminar y conserva las evidencias', () => {
    for (const label of ['Malicioso', 'Sospechoso', 'Benigno', 'Evidencia insuficiente']) {
        const body = '**Resumen:** Ejemplo\n\n- Evidencia parcial';
        const data = `**Veredicto:** ${label}  \r\n\r\n**Confianza:** Baja\r\n${body}`;
        assert.deepEqual(readVerdict(data, 'done'), { label, confidence: 'Baja', body });
        for (const status of ['idle', 'analyzing', 'streaming', 'error', 'cancelled', 'no_data'] as const) {
            assert.equal(readVerdict(data, status), null);
        }
    }
});

test('el resumen no infiere clasificaciones o confianza a partir de texto libre', () => {
    assert.equal(readVerdict('**Veredicto:** Benigno según una fuente', 'done'), null);
    assert.equal(readVerdict('Ejemplo\n**Veredicto:** Malicioso', 'done'), null);
    const body = '**Confianza:** Alta solo para una fuente';
    const result = readVerdict(`**Veredicto:** Sospechoso\n${body}`, 'done');
    assert.equal(result?.confidence, undefined);
    assert.equal(result?.body, body);
});

const metricLabels = es.results.metrics;
const analysis: IocAnalysisResult = {
    ioc: '192.0.2.1',
    type: 'IPv4',
    sources: [{ name: 'VirusTotal', metrics: [{ label: metricLabels.malicious, value: 2 }] }],
};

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

test('la IP proviene del contexto de Astro y tiene un fallback para adaptadores sin dirección', () => {
    assert.equal(getClientIp({ clientAddress: '2001:db8::1' }), '2001:db8::1');
    assert.equal(getClientIp({ clientAddress: 'invalid' }), 'unknown');
    assert.equal(getClientIp({ get clientAddress(): string { throw new Error('Unavailable'); } }), 'unknown');
});

test('los normalizadores conservan cero y descartan texto arbitrario de los proveedores', () => {
    const virusTotal = normalizeVirusTotal({ data: { attributes: {
        last_analysis_stats: { malicious: 0, suspicious: 2 }, whois: 'Texto externo',
    } } });
    assert.deepEqual(virusTotal, [
        { label: metricLabels.malicious, value: 0 },
        { label: metricLabels.suspicious, value: 2 },
    ]);
    const abuseIPDB = normalizeAbuseIPDB({ data: { abuseConfidenceScore: 80, totalReports: 2, reports: ['Texto externo'] } });
    assert.deepEqual(abuseIPDB.map(({ value }) => value), [80, 2]);
    assert.throws(() => normalizeAbuseIPDB({ data: { abuseConfidenceScore: 110, totalReports: 2 } }), ProviderError);
    assert.deepEqual(normalizeRobtex({ majestic: { rank: 42 }, tranco_rank: 12 }), [
        { label: metricLabels.majesticRank, value: 42 },
        { label: metricLabels.trancoRank, value: 12 },
    ]);
    assert.deepEqual(normalizeRobtex({ majestic: { rank: null }, tranco_rank: 0 }), []);
});

test('PolySwarm procesa el sobre de resultados y cuenta las detecciones válidas', () => {
    const matches = { results: [{ failed: true }, { polyscore: '12.5', assertions: [
        { mask: true, verdict: true }, { mask: true, verdict: false }, { mask: false, verdict: true },
    ] }] };
    assert.deepEqual(normalizePolySwarm(matches).map(({ value }) => value), [12.5, 1, 1]);
    assert.deepEqual(normalizePolySwarm({ result: [] }), []);
});

test('el agregador mantiene evidencia parcial y distingue ausencia de datos de un fallo crítico', async () => {
    const signal = new AbortController().signal;
    const available = { name: 'VirusTotal', fetch: async () => analysis.sources[0].metrics };
    const missing = { name: 'Robtex', fetch: async () => [] };
    const unavailable = { name: 'AbuseIPDB', fetch: async () => { throw new ProviderError('ioc', 'AbuseIPDB', 'api_unavailable'); } };
    const partial = await fetchAllSources([available, unavailable], signal);
    assert.deepEqual(partial.results, analysis.sources);
    assert.equal(partial.warnings[0].reason, 'api_unavailable');
    assert.equal(partial.error, undefined);
    const empty = await fetchAllSources([missing], signal);
    assert.deepEqual(empty.results, []);
    assert.equal(empty.warnings[0].reason, 'not_found');
    assert.equal(empty.error, undefined);
    const failed = await fetchAllSources([missing, unavailable], signal);
    assert.equal(failed.error?.errorType, 'api_unavailable');
    assert.equal(failed.warnings.length, 2);
});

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

test('el lector SSE admite CRLF, datos multilínea y caracteres UTF-8 divididos', async () => {
    const bytes = new TextEncoder().encode('event: chunk\r\ndata: análisis\r\ndata: útil\r\n\r\n');
    const body = new ReadableStream<Uint8Array>({
        start(controller) {
            for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
            controller.close();
        },
    });
    const chunks = [];
    for await (const frame of readSse(body)) chunks.push(frame);
    assert.deepEqual(chunks, [{ event: 'chunk', data: 'análisis\nútil' }]);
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

test('los ejemplos del formulario corresponden a los seis formatos admitidos', () => {
    assert.equal(IOC_EXAMPLES.length, 6);
    for (const [label, value] of IOC_EXAMPLES) {
        const type = detectIocType(value);
        if (type === 'hash') assert.equal(detectHashType(value), label.toLowerCase().replace('-', ''));
        else if (type === 'ip') assert.equal(label, value.includes(':') ? 'IPv6' : 'IPv4');
        else {
            assert.equal(type, 'domain');
            assert.equal(label, es.search.domain);
        }
    }
    for (const value of ['  ', 'https://example.org', 'example.org/path']) {
        assert.equal(detectIocType(value), null);
    }
});

test('la interfaz muestra la espera solo para un 429 con tiempo válido', () => {
    const payload = { error: es.errors.rateLimitError, retryAfterSeconds: 12 };
    assert.equal(buildHttpErrorMessage(429, payload), es.results.retry(12));
    assert.equal(buildHttpErrorMessage(500, payload), payload.error);
    assert.equal(buildHttpErrorMessage(429, { ...payload, retryAfterSeconds: -1 }), payload.error);
});

test('las rutas y las etiquetas dependen del idioma de cada solicitud', async () => {
    assert.equal(resolveLocale(null), 'es');
    assert.equal(isLocaleCode('fr'), false);
    assert.equal(getLinks('en').PAGES.guide.href, '/en/guide');
    assert.equal(getLinks('es').PAGES.privacy.href, '/es/privacy');
    assert.equal(normalizeRobtex({ majestic: 42 }, en.results.metrics)[0].label, 'Majestic rank');
    const { warnings } = await fetchAllSources([{ name: 'Test', fetch: async () => [] }], new AbortController().signal, en);
    assert.equal(warnings[0].message, en.errors.sourceNotFound('Test'));
    assert.equal(buildHttpErrorMessage(429, { retryAfterSeconds: 5 }, en), en.results.retry(5));
    assert.deepEqual(readVerdict('**Verdict:** Insufficient evidence\n**Confidence:** Low\nDetails', 'done'),
        { label: 'Insufficient evidence', confidence: 'Low', body: 'Details' });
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
