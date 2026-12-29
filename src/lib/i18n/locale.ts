import { es } from '@/lib/i18n/es.ts';
import { en } from '@/lib/i18n/en.ts';

export const LOCALES = ['es', 'en'] as const;
export type LocaleCode = typeof LOCALES[number];
export type Dictionary = typeof es;
export const DEFAULT_LOCALE = 'es';

export function isLocaleCode(value: string | null | undefined): value is LocaleCode {
    return value === 'es' || value === 'en';
}

export function resolveLocale(value: string | null | undefined): LocaleCode {
    return isLocaleCode(value) ? value : DEFAULT_LOCALE;
}

export function getLocaleDict(locale: LocaleCode = DEFAULT_LOCALE): Dictionary {
    return locale === 'en' ? en : es;
}
