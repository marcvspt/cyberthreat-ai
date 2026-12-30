import { memo, useEffect, useRef, useState } from 'react';
import { detectIocType, detectHashType } from '@/lib/validation/ioc.ts';
import { getLinks } from '@/lib/links.ts';
import { useLocaleDict } from '@/lib/i18n/LocaleProvider.tsx';
import { getModels } from '@/lib/catalog/models.ts';
import ApiKeysSettingsButton from '@/components/ApiKeysSettingsButton.tsx';
import IoCInputField from '@/components/IoCInputField.tsx';
import IocTypeChips from '@/components/IocTypeChips.tsx';
import ModelSelector from '@/components/ModelSelector.tsx';
import type { ModelSettings } from '@/lib/types/model.ts';

type IoCSearchFormProps = ModelSettings & {
    loading: boolean;
    onSubmit: (ioc: string) => void;
    onCancel: () => void;
    hasCustomKeys: boolean;
    onOpenSettings: (trigger: HTMLButtonElement) => void;
};

function describeFormat(value: string, domain: string) {
    switch (detectIocType(value)) {
        case 'ip': return value.includes(':') ? 'IPv6' : 'IPv4';
        case 'domain': return domain;
        case 'hash': return detectHashType(value)?.toUpperCase().replace('SHA', 'SHA-');
    }
}

export default memo(function IoCSearchForm({ loading, onSubmit, onCancel, hasCustomKeys, onOpenSettings, ...modelSettings }: IoCSearchFormProps) {
    const { locale, texts } = useLocaleDict();
    const { search, common } = texts;
    const { PAGES } = getLinks(locale);
    const input = useRef<HTMLInputElement>(null);
    const [ready, setReady] = useState(false);
    useEffect(() => setReady(true), []);
    const [value, setValue] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const format = value.trim() && describeFormat(value, search.domain);
    const invalid = submitted && !format;

    function fill(example: string) {
        setValue(example);
        setSubmitted(false);
        input.current?.focus();
    }

    return (
        <form noValidate className="rounded-2xl border border-line bg-surface p-4 sm:p-6"
            onSubmit={event => {
                event.preventDefault();
                if (loading) return;
                setSubmitted(true);
                if (!format) return input.current?.focus();
                setSubmitted(false);
                onSubmit(value.trim());
            }}>
            <fieldset disabled={!ready} className="min-w-0">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2">
                    <label htmlFor="ioc-input" className="text-lg font-semibold">{search.iocLabel}</label>
                    <ApiKeysSettingsButton hasCustomKeys={hasCustomKeys} onOpenSettings={onOpenSettings} />
                </div>
                <div className="flex flex-col gap-3 md:flex-row">
                    <IoCInputField inputRef={input} value={value} onChange={setValue} invalid={invalid} onClear={() => fill('')} />
                    <button type={loading ? 'button' : 'submit'}
                        onClick={loading ? event => { event.preventDefault(); onCancel(); } : undefined}
                        className={`h-14 rounded-xl px-6 font-semibold md:min-w-48 ${loading
                            ? 'border border-danger bg-danger-bg text-danger-text hover:bg-danger-bg/70'
                            : 'bg-primary text-slate-950 hover:bg-secondary'}`}>
                        {loading ? search.cancelAnalysis : search.analyzeButton}
                    </button>
                </div>
                <p id="ioc-feedback" role="status" className={`mt-2 text-sm empty:mt-0 ${invalid ? 'text-danger-title' : 'text-secondary'}`}>
                    {invalid ? (value.trim() ? search.invalid : search.missing) : format ? search.detected(format) : ''}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <IocTypeChips onSelect={fill} />
                    <ModelSelector loading={loading} {...modelSettings} models={getModels(texts)} />
                </div>
            </fieldset>
            <p id="ioc-notice" className="mt-4 border-t border-line pt-4 text-sm leading-6 text-slate-300">
                {search.notice} <a className="text-secondary underline underline-offset-4" href={PAGES.privacy.href}>{common.privacy}</a>
                {' · '}<a className="text-secondary underline underline-offset-4" href={PAGES.terms.href}>{common.terms}</a>
            </p>
        </form>
    );
});
