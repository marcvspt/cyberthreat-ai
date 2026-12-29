import { useLocaleDict } from '@/lib/i18n/LocaleProvider.tsx';

import { getExamples } from '@/lib/catalog/ioc-examples.ts';

export default function IocTypeChips({ onSelect }: { onSelect: (value: string) => void }) {
    const { texts } = useLocaleDict();
    return (
        <div id="ioc-examples" className="flex flex-wrap items-center gap-x-1 text-sm">
            <span className="mr-1 text-slate-300">{texts.search.examples}</span>
            {getExamples(texts).map(([label, value]) => (
                <button key={label} type="button" onClick={() => onSelect(value)}
                    className="min-h-11 rounded-lg px-2 text-secondary underline decoration-secondary/50 underline-offset-4 hover:bg-white/10">
                    {label}
                </button>
            ))}
        </div>
    );
}
