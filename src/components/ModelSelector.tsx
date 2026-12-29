import { useLocaleDict } from '@/lib/i18n/LocaleProvider.tsx';
import type { AiModel } from '@/lib/types/model.ts';

type ModelSelectorProps = {
    loading: boolean;
    selectedModel: string;
    onModelChange: (model: string) => void;
    models: readonly AiModel[];
};

export default function ModelSelector({ loading, selectedModel, onModelChange, models }: ModelSelectorProps) {
    const { texts } = useLocaleDict();
    return (
        <div className="flex w-full min-w-0 flex-col gap-2 min-[420px]:flex-row min-[420px]:items-center sm:w-80">
            <label htmlFor="analysis-model" className="shrink-0 text-sm text-slate-300">
                {texts.search.modelLabel}
            </label>
            <select
                id="analysis-model"
                value={selectedModel}
                onChange={(event) => onModelChange(event.currentTarget.value)}
                disabled={loading}
                className="min-h-11 min-w-0 flex-1 truncate rounded-xl border border-control bg-background-dark px-3 py-2 text-sm text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary disabled:cursor-not-allowed disabled:opacity-70"
            >
                {models.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
        </div>
    );
}
