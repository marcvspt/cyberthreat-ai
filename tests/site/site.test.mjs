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

test('El sitemap incluye únicamente las seis páginas localizadas', async () => {
    const expected = ['/es', '/es/guide', '/es/legal', '/en', '/en/guide', '/en/legal'].map(path => new URL(path, config.site).href);
    assert.deepEqual(await locations('sitemap-0.xml'), expected.sort());
});

function attributes(tag) {
    const pairs = tag.matchAll(/([\w-]+)=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g);
    return Object.fromEntries(Array.from(pairs, ([, key, double, single, bare]) => [key, double ?? single ?? bare]));
}

test('Las seis páginas declaran su idioma, canónica, traducciones y tarjeta social', async () => {
    for (const locale of ['es', 'en']) {
        const image = new URL(locale === 'en' ? '/social-en.png' : '/social.png', config.site).href;
        for (const suffix of ['', '/guide', '/legal']) {
            const path = `/${locale}${suffix}`;
            const html = await readFile(new URL(`../../dist${path}/index.html`, import.meta.url), 'utf8');
            const footer = html.slice(html.lastIndexOf('<footer'));
            assertLegalLinks(footer, locale);
            assert.doesNotMatch(html, /href=["']\/(?:es|en)\/(?:privacy|terms)["']/);
            if (suffix === '/legal') assertLegalPage(html, locale);
            if (suffix === '/guide') assert.ok(html.includes(`href="/${locale}/legal"`));
            if (!suffix) {
                const notice = html.indexOf('id="ioc-notice"');
                assert.ok(notice >= 0 && notice < html.indexOf('id="ioc-input"'));
                const checkboxes = [...html.matchAll(/<input\b[^>]*>/g)].filter(m => attributes(m[0]).type === 'checkbox');
                assert.equal(checkboxes.length, 1);
                assert.doesNotMatch(checkboxes[0][0], /\schecked\b/);
                assertLegalLinks(html.slice(notice, html.indexOf('</p>', notice)), locale);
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
    for (const [path, destination] of [['/guia', '/es/guide'], ['/guide', '/es/guide']]) {
        const redirect = config.redirects?.[path];
        assert.equal(redirect?.status, 301, path);
        assert.equal(redirect?.destination, destination, path);
        assert.ok(pages.includes(new URL(destination, config.site).href), destination);
    }
});

const sections = ['terms', 'privacy', 'cookies'];
const headings = {
    es: ['Información legal', 'Términos y condiciones', 'Aviso de privacidad', 'Cookies y almacenamiento local'],
    en: ['Legal information', 'Terms and conditions', 'Privacy notice', 'Cookies and local storage'],
};
const subtitles = {
    es: [
        ['Objeto y alcance', 'Condiciones de uso', 'Contenidos y propiedad intelectual', 'Disponibilidad y responsabilidad', 'Cambios y contacto'],
        ['Responsable y contacto', 'Datos, finalidades y bases jurídicas', 'Destinatarios y transferencias', 'Conservación', 'Derechos y reclamaciones', 'Decisiones automatizadas'],
        ['Qué utilizamos', 'Inventario', 'Cómo gestionar tus preferencias'],
    ],
    en: [
        ['Purpose and scope', 'Conditions of use', 'Content and intellectual property', 'Availability and liability', 'Changes and contact'],
        ['Controller and contact', 'Data, purposes and legal bases', 'Recipients and transfers', 'Retention', 'Rights and complaints', 'Automated decisions'],
        ['What we use', 'Inventory', 'How to manage your preferences'],
    ],
};

function assertLegalLinks(fragment, locale) {
    const links = [...fragment.matchAll(/<a\b([^>]*)>([^<]*)<\/a>/g)]
        .map(([, tag, label]) => [attributes(tag).href, label.trim()])
        .filter(([href]) => href?.includes('/legal#'));
    assert.deepEqual(links, sections.map((id, i) => [`/${locale}/legal#${id}`, headings[locale][i + 1]]));
}

function assertLegalPage(html, locale) {
    assert.doesNotMatch(html, /<astro-island\b|<meta[^>]*noindex/i);
    assert.equal(html.match(/<main\b/g)?.length, 1);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(ids.length, new Set(ids).size);
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
    assertLegalLinks(main.split('<section')[0], locale);
    assert.deepEqual([...main.matchAll(/<h[12]\b[^>]*>([^<]+)<\/h[12]>/g)].map(m => m[1].trim()), headings[locale]);
    assert.equal(main.match(/<h1\b/g)?.length, 1);
    assert.match(main, /<time\b[^>]*datetime="\d{4}-\d{2}-\d{2}"/);
    assert.match(main, /href="mailto:[^"]+"/);
    assert.ok(main.includes(`href="/${locale}"`));
    for (const key of ['ctai_api_keys', 'ctai:selected-model']) assert.ok(main.includes(key));
    const blocks = main.split('<section').slice(1);
    assert.equal(blocks.length, sections.length);
    blocks.forEach((block, i) => {
        const heading = attributes(block.match(/<h2\b[^>]*>/)[0]);
        assert.equal(heading.id, sections[i]);
        assert.equal(heading.tabindex, '-1');
        assert.deepEqual([...block.matchAll(/<h3\b[^>]*>([^<]+)<\/h3>/g)].map(m => m[1].trim()), subtitles[locale][i]);
    });
    for (const code of ['es', 'en']) {
        const selector = [...html.matchAll(/<a\b[^>]*>/g)].map(m => attributes(m[0])).find(a => a.hreflang === code);
        assert.equal(selector.href, `/${code}/legal`);
        assert.equal(selector['data-sections'], sections.join(' '));
    }
}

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
