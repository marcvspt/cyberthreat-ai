import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import config from '../astro.config.mjs';

async function locations(file) {
    const xml = await readFile(new URL(`../dist/${file}`, import.meta.url), 'utf8');
    return Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), match => match[1].trim()).sort();
}

test('El índice apunta al sitemap del dominio configurado', async () => {
    assert.deepEqual(await locations('sitemap-index.xml'), [
        new URL('/sitemap-0.xml', config.site).href,
    ]);
});

test('El sitemap incluye únicamente las tres páginas públicas', async () => {
    const expected = ['/', '/guia/', '/privacidad/'].map(path => new URL(path, config.site).href);
    assert.deepEqual(await locations('sitemap-0.xml'), expected.sort());
});
