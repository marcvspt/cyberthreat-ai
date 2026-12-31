import { getLinks } from '@/lib/links.ts';
import { DEFAULT_LOCALE, isLocaleCode } from '@/lib/i18n/locale.ts';

export function legalRedirect(section: 'privacy' | 'terms', locale: string = DEFAULT_LOCALE) {
    if (!isLocaleCode(locale)) return new Response(null, { status: 404 });
    const target = getLinks(locale).LEGAL_LINKS.find(link => link.id === section)!;
    return new Response(null, { status: 301, headers: { Location: target.href } });
}
