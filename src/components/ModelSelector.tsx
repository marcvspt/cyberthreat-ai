import { useLocaleDict } from '@/lib/i18n/LocaleProvider.tsx';
import type { AiModel, ModelSettings } from '@/lib/types/model.ts';

type ModelSelectorProps = ModelSettings & {
    loading: boolean;
    models: readonly AiModel[];
};

export default function ModelSelector({ loading, selectedModel, rememberModel, modelStorageError, onModelChange, models }: ModelSelectorProps) {
    const { texts } = useLocaleDict();
    return (
        <div className="grid w-full min-w-0 grid-cols-1 items-center gap-x-2 gap-y-1 text-sm text-slate-300 min-[420px]:grid-cols-[auto_minmax(0,1fr)] sm:w-80">
            <label htmlFor="analysis-model" className="shrink-0 text-sm text-slate-300">
                {texts.search.modelLabel}
            </label>
            <select
                id="analysis-model"
                value={selectedModel}
                onChange={(event) => onModelChange(event.currentTarget.value, rememberModel)}
                disabled={loading}
                className="min-h-11 min-w-0 flex-1 truncate rounded-xl border border-control bg-background-dark px-3 py-2 text-sm text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary disabled:cursor-not-allowed disabled:opacity-70"
            >
                {models.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
            <label className="col-span-full flex min-h-9 cursor-pointer items-center gap-2">
                <input type="checkbox" className="size-4 shrink-0 accent-primary" checked={rememberModel}
                    onChange={event => onModelChange(selectedModel, event.currentTarget.checked)} />
                {texts.search.rememberModel}
            </label>
            <p role="status" className="col-span-full text-danger-title empty:hidden">
                {modelStorageError ? texts.search.modelStorageError : ''}
            </p>
        </div>
    );
}
