import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import config from '../../astro.config.mjs';

test('El origen del sitio coincide con SITE_URL del proceso', () => {
    assert.equal(config.site, new URL(process.env.SITE_URL).origin);
});

async function locations(file) {
    const xml = await readFile(new URL(`../../dist/${file}`, import.meta.url), 'utf8');
    return Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), match => match[1].trim()).sort();
}

test('El índice apunta al sitemap del dominio configurado', async () => {
    assert.deepEqual(await locations('sitemap-index.xml'), [
        new URL('/sitemap-0.xml', config.site).href,
    ]);
});

test('El sitemap incluye únicamente las ocho páginas localizadas', async () => {
    const expected = ['/es', '/es/guide', '/es/privacy', '/es/terms', '/en', '/en/guide', '/en/privacy', '/en/terms'].map(path => new URL(path, config.site).href);
    assert.deepEqual(await locations('sitemap-0.xml'), expected.sort());
});

function attributes(tag) {
    const pairs = tag.matchAll(/([\w-]+)=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g);
    return Object.fromEntries(Array.from(pairs, ([, key, double, single, bare]) => [key, double ?? single ?? bare]));
}

test('Las ocho páginas declaran su idioma, canónica, traducciones y tarjeta social', async () => {
    for (const locale of ['es', 'en']) {
        const image = new URL(locale === 'en' ? '/social-en.png' : '/social.png', config.site).href;
        for (const suffix of ['', '/guide', '/privacy', '/terms']) {
            const path = `/${locale}${suffix}`;
            const html = await readFile(new URL(`../../dist${path}/index.html`, import.meta.url), 'utf8');
            for (const legal of ['privacy', 'terms']) {
                assert.ok(html.includes(`href="/${locale}/${legal}"`), `${path} → ${legal}`);
            }
            const head = html.split('</head>', 1)[0];
            const links = (head.match(/<link\b[^>]*>/g) ?? []).map(attributes);
            const meta = (head.match(/<meta\b[^>]*>/g) ?? []).map(attributes);
            const canonical = new URL(path, config.site).href;
            assert.equal(attributes(head.match(/<html\b[^>]*>/)?.[0] ?? '').lang, locale, path);
            assert.deepEqual(links.filter(link => link.rel === 'canonical').map(link => link.href), [canonical], path);
            for (const code of ['es', 'en', 'x-default']) {
                const expected = new URL(`/${code === 'x-default' ? 'es' : code}${suffix}`, config.site).href;
                const matches = links.filter(link => link.rel === 'alternate' && link.hreflang === code);
                assert.deepEqual(matches.map(link => link.href), [expected], `${path} hreflang=${code}`);
            }
            assert.equal(meta.find(tag => tag.property === 'og:url')?.content, canonical, path);
            assert.equal(meta.find(tag => tag.property === 'og:image')?.content, image, path);
            assert.equal(meta.find(tag => tag.name === 'twitter:image')?.content, image, path);
        }
    }
});

test('Las rutas anteriores tienen una redirección permanente a su página canónica', async () => {
    const pages = await locations('sitemap-0.xml');
    for (const [path, destination] of [['/guia', '/es/guide'], ['/privacidad', '/es/privacy'], ['/guide', '/es/guide'], ['/privacy', '/es/privacy']]) {
        const redirect = config.redirects?.[path];
        assert.equal(redirect?.status, 301, path);
        assert.equal(redirect?.destination, destination, path);
        assert.ok(pages.includes(new URL(destination, config.site).href), destination);
    }
});

function assertPng(bytes, width, height) {
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(bytes.toString('ascii', 12, 16), 'IHDR');
    assert.equal(bytes.readUInt32BE(16), width);
    assert.equal(bytes.readUInt32BE(20), height);
}

test('Las imágenes sociales y de iOS tienen las dimensiones anunciadas', async () => {
    assertPng(await readFile(new URL('../../dist/social.png', import.meta.url)), 1200, 630);
    assertPng(await readFile(new URL('../../dist/social-en.png', import.meta.url)), 1200, 630);
    assertPng(await readFile(new URL('../../dist/apple-touch-icon.png', import.meta.url)), 180, 180);
});

test('El favicon SVG coincide con la marca y el ICO contiene los tres tamaños', async () => {
    const source = await readFile(new URL('../../src/assets/icon.svg', import.meta.url), 'utf8');
    const svg = await readFile(new URL('../../dist/favicon.svg', import.meta.url), 'utf8');
    assert.equal(svg.replaceAll('\r\n', '\n'), source.replaceAll('\r\n', '\n'));

    const ico = await readFile(new URL('../../dist/favicon.ico', import.meta.url));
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
