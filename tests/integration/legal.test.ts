import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { APIContext } from 'astro';
import { GET as privacy } from '@/pages/[locale]/privacy.ts';
import { GET as terms } from '@/pages/[locale]/terms.ts';
import { GET as oldPrivacy } from '@/pages/privacy.ts';
import { GET as privacidad } from '@/pages/privacidad.ts';
import { GET as robots } from '@/pages/robots.txt.ts';
import { getLinks } from '@/lib/links.ts';

test('los seis alias responden 301 en un salto, sin reenviar parámetros', async () => {
    for (const [handler, locale, destination] of [
        [privacy, 'es', '/es/legal#privacy'], [privacy, 'en', '/en/legal#privacy'],
        [terms, 'es', '/es/legal#terms'], [terms, 'en', '/en/legal#terms'],
        [oldPrivacy, undefined, '/es/legal#privacy'], [privacidad, undefined, '/es/legal#privacy'],
    ] as const) {
        const response = await handler({ params: { locale }, url: new URL('https://example.invalid/?q=mock') } as APIContext);
        assert.equal(response.status, 301);
        assert.equal(response.headers.get('Location'), destination);
        assert.ok(getLinks(locale ?? 'es').LEGAL_LINKS.some(link => link.href === destination));
    }
    assert.equal((await privacy({ params: { locale: 'fr' } } as APIContext)).status, 404);
});

test('robots anuncia el índice en el origen configurado', async () => {
    const site = new URL('https://example.invalid');
    const response = await robots({ site } as APIContext);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), 'User-agent: *\nAllow: /\n\nSitemap: https://example.invalid/sitemap-index.xml\n');
});
