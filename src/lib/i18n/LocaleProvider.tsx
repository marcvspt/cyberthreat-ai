import { createContext, useContext, type ReactNode } from 'react';
import { DEFAULT_LOCALE, getLocaleDict, type LocaleCode } from '@/lib/i18n/locale.ts';

const LocaleContext = createContext<LocaleCode>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: LocaleCode; children: ReactNode }) {
    return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocaleDict() {
    const locale = useContext(LocaleContext);
    return { locale, texts: getLocaleDict(locale) };
}
