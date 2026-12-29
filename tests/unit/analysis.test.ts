import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProviderError } from '@/lib/server/errors.ts';
import { getClientIp } from '@/lib/server/http.ts';
import { normalizeAbuseIPDB } from '@/lib/server/providers/abuseipdb.ts';
import { fetchAllSources } from '@/lib/server/providers/fetcher.ts';
import { normalizePolySwarm } from '@/lib/server/providers/polyswarm.ts';
import { normalizeRobtex } from '@/lib/server/providers/robtex.ts';
import { normalizeVirusTotal } from '@/lib/server/providers/virustotal.ts';
import { readSse } from '@/lib/sse.ts';
import { es } from '@/lib/i18n/es.ts';
import { en } from '@/lib/i18n/en.ts';
import { getLinks } from '@/lib/links.ts';
import { isLocaleCode, resolveLocale } from '@/lib/i18n/locale.ts';
import { IOC_EXAMPLES } from '@/lib/catalog/ioc-examples.ts';
import { detectHashType, detectIocType } from '@/lib/validation/ioc.ts';
import { buildHttpErrorMessage } from '@/lib/ui/ctai-client.ts';
import { readVerdict } from '@/lib/ui/verdict.ts';
import { analysis } from '../fixtures/analysis.ts';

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
