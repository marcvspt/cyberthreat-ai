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
    const expected = ['/', '/guide/', '/privacy/'].map(path => new URL(path, config.site).href);
    assert.deepEqual(await locations('sitemap-0.xml'), expected.sort());
});

function assertPng(bytes, width, height) {
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(bytes.toString('ascii', 12, 16), 'IHDR');
    assert.equal(bytes.readUInt32BE(16), width);
    assert.equal(bytes.readUInt32BE(20), height);
}

test('Las imágenes sociales y de iOS tienen las dimensiones anunciadas', async () => {
    assertPng(await readFile(new URL('../dist/social.png', import.meta.url)), 1200, 630);
    assertPng(await readFile(new URL('../dist/apple-touch-icon.png', import.meta.url)), 180, 180);
});

test('El favicon SVG coincide con la marca y el ICO contiene los tres tamaños', async () => {
    const source = await readFile(new URL('../src/assets/icon.svg', import.meta.url), 'utf8');
    const svg = await readFile(new URL('../dist/favicon.svg', import.meta.url), 'utf8');
    assert.equal(svg.replaceAll('\r\n', '\n'), source.replaceAll('\r\n', '\n'));

    const ico = await readFile(new URL('../dist/favicon.ico', import.meta.url));
    assert.equal(ico.readUInt16LE(2), 1);
    assert.equal(ico.readUInt16LE(4), 3);
    const sizes = [];
    for (let i = 0; i < 3; i++) {
        const entry = 6 + i * 16;
        const size = ico[entry];
        const length = ico.readUInt32LE(entry + 8);
        const offset = ico.readUInt32LE(entry + 12);
        assert.equal(ico[entry + 1], size);
        assert.ok(offset + length <= ico.length);
        assertPng(ico.subarray(offset, offset + length), size, size);
        sizes.push(size);
    }
    assert.deepEqual(sizes.sort((a, b) => a - b), [16, 32, 48]);
});
