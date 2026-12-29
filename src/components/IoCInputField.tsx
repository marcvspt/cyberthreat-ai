import { useLocaleDict } from '@/lib/i18n/LocaleProvider.tsx';
import type { Ref } from 'react';

type Props = {
    inputRef: Ref<HTMLInputElement>;
    value: string;
    invalid: boolean;
    onChange: (value: string) => void;
    onClear: () => void;
};

export default function IoCInputField({ inputRef, value, invalid, onChange, onClear }: Props) {
    const { texts } = useLocaleDict();
    return (
        <div className="relative min-w-0 flex-1">
            <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-secondary/80">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-2">
                    <path d="M10.5 18a7.5 7.5 0 1 1 5.303-2.197L21 21" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </div>
            <input
                ref={inputRef}
                value={value}
                onChange={event => onChange(event.currentTarget.value)}
                aria-invalid={invalid}
                aria-describedby="ioc-feedback ioc-examples ioc-notice"
                className="h-14 w-full rounded-xl border border-control bg-background-dark px-12 font-mono text-base placeholder:font-sans placeholder:text-slate-400 aria-invalid:border-danger"
                type="text"
                placeholder={texts.search.iocPlaceholder}
                id="ioc-input"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                required
            />
            {value && (
                <button type="button" className="absolute top-1.5 right-1 size-11 rounded-lg text-2xl text-slate-300 hover:bg-white/10"
                    aria-label={texts.search.clear} onClick={onClear}>×</button>
            )}
        </div>
    );
}
