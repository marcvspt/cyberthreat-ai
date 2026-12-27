import { TEXTS_GENERAL } from '@/lib/texts.ts';
import { useEffect, useRef, useState } from 'react';
import { EMPTY_KEYS } from '@/lib/ui/useApiKeys.ts';
import type { ApiKeys } from '@/lib/types/api-keys.ts';

type ApiKeysModalProps = {
    keys: ApiKeys;
    remember: boolean;
    onSave: (keys: ApiKeys, remember: boolean) => void;
    onClose: () => void;
};

const KEY_CONFIG = [
    {
        id: 'openrouter' as const,
        label: TEXTS_GENERAL.brands.openrouter,
        placeholder: TEXTS_GENERAL.settings.openRouterKeyPlaceholder,
        hint: TEXTS_GENERAL.settings.openRouterKeyHint,
    },
    {
        id: 'virustotal' as const,
        label: TEXTS_GENERAL.brands.virustotal,
        placeholder: TEXTS_GENERAL.settings.virusTotalKeyPlaceholder,
        hint: TEXTS_GENERAL.settings.virusTotalKeyHint,
    },
    {
        id: 'abuseipdb' as const,
        label: TEXTS_GENERAL.brands.abuseipdb,
        placeholder: TEXTS_GENERAL.settings.abuseIpDbKeyPlaceholder,
        hint: TEXTS_GENERAL.settings.abuseIpDbKeyHint,
    },
    {
        id: 'polyswarm' as const,
        label: TEXTS_GENERAL.brands.polyswarm,
        placeholder: TEXTS_GENERAL.settings.polySwarmKeyPlaceholder,
        hint: TEXTS_GENERAL.settings.polySwarmKeyHint,
    },
] as const;

export default function ApiKeysModal({ keys, remember, onSave, onClose }: ApiKeysModalProps) {
    const [persist, setPersist] = useState(remember);
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [draft, setDraft] = useState<ApiKeys>(keys);
    const [visible, setVisible] = useState<Partial<Record<keyof ApiKeys, boolean>>>({});

    useEffect(() => {
        const dialog = dialogRef.current;
        dialog?.showModal();
        return () => dialog?.close();
    }, []);

    const close = () => {
        dialogRef.current?.close();
        onClose();
    };

    const handleChange = (id: keyof ApiKeys, value: string) => {
        setDraft((prev) => ({ ...prev, [id]: value }));
    };

    const toggleVisible = (id: keyof ApiKeys) => {
        setVisible((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const handleSave = () => {
        onSave(draft, persist);
        close();
    };

    const handleClear = () => {
        if (!window.confirm(TEXTS_GENERAL.settings.confirm)) return;
        onSave(EMPTY_KEYS, false);
        close();
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="api-keys-title"
            aria-describedby="api-keys-description"
            onCancel={(event) => {
                event.preventDefault();
                close();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) close();
            }}
            className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-3xl border border-primary/30 bg-slate-950 text-white shadow-2xl backdrop:bg-slate-950/80 backdrop:backdrop-blur-sm"
        >
            <div>
                <header className="flex items-center justify-between border-b border-primary/20 bg-primary/10 px-4 py-4 sm:px-6">
                    <div>
                        <p className="text-sm text-secondary/90">{TEXTS_GENERAL.settings.title}</p>
                        <h2 id="api-keys-title" className="text-lg font-semibold text-white">{TEXTS_GENERAL.settings.apiKeysTitle}</h2>
                    </div>
                    <button
                        type="button"
                        onClick={close}
                        className="rounded-full border border-white/10 bg-white/5 p-3.5 text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
                        aria-label={TEXTS_GENERAL.common.close}
                    >
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2">
                            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                </header>

                <div className="space-y-4 p-4 sm:p-6">
                    <p id="api-keys-description" className="rounded-2xl border border-primary/20 bg-primary/8 px-4 py-3 text-sm leading-5 text-slate-300">
                        {TEXTS_GENERAL.settings.keysStorageNotice}
                    </p>

                    {KEY_CONFIG.map(({ id, label, placeholder, hint }) => (
                        <div key={id} className="space-y-1.5">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 px-1">
                                <label
                                    htmlFor={`key-${id}`}
                                    className="text-base font-semibold text-secondary"
                                >
                                    {label} · {draft[id].trim() ? TEXTS_GENERAL.settings.custom : TEXTS_GENERAL.settings.server}
                                </label>
                                <span id={`key-${id}-hint`} className="text-xs text-slate-300">{hint}</span>
                            </div>
                            <div className="relative">
                                <input
                                    id={`key-${id}`}
                                    type={visible[id] ? 'text' : 'password'}
                                    value={draft[id]}
                                    onChange={(event) => handleChange(id, event.currentTarget.value)}
                                    aria-describedby={`key-${id}-hint`}
                                    placeholder={placeholder}
                                    className="h-11 w-full rounded-2xl border border-control bg-background-dark px-4 pr-12 text-base text-white transition placeholder:text-slate-400 focus:border-secondary focus:bg-white/10 focus:shadow-[0_0_0_3px_rgba(196,187,240,0.12)]"
                                    autoComplete="off"
                                    spellCheck={false}
                                />
                                <button
                                    type="button"
                                    onClick={() => toggleVisible(id)}
                                    className="absolute right-0 top-1/2 -translate-y-1/2 rounded-lg p-3.5 text-slate-400 transition hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-secondary"
                                    aria-label={TEXTS_GENERAL.settings.keyVisibility(label, Boolean(visible[id]))}
                                >
                                    {visible[id] ? (
                                        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2">
                                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" strokeLinecap="round" strokeLinejoin="round" />
                                            <line x1="1" y1="1" x2="23" y2="23" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    ) : (
                                        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2">
                                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" strokeLinecap="round" strokeLinejoin="round" />
                                            <circle cx="12" cy="12" r="3" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        </div>
                    ))}
                    <label className="flex min-h-11 items-center gap-3 text-sm">
                        <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={persist}
                            onChange={event => setPersist(event.currentTarget.checked)} />
                        {TEXTS_GENERAL.settings.remember}
                    </label>
                    <p className="text-sm text-slate-300">{persist ? TEXTS_GENERAL.settings.warning : TEXTS_GENERAL.settings.temporary}</p>
                </div>

                <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-primary/20 bg-primary/5 px-4 py-4 sm:px-6">
                    <button
                        type="button"
                        onClick={handleClear}
                        className="min-h-11 text-sm text-danger-title underline-offset-2 transition hover:text-slate-200 hover:underline"
                    >
                        {TEXTS_GENERAL.settings.clearKeys}
                    </button>
                    <div className="flex flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={close}
                            className="action"
                        >
                            {TEXTS_GENERAL.common.cancel}
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            className="min-h-11 rounded-xl bg-primary px-5 font-semibold text-slate-950 hover:bg-secondary"
                        >
                            {TEXTS_GENERAL.common.save}
                        </button>
                    </div>
                </footer>
            </div>
        </dialog>
    );
}
