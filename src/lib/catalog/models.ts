import type { AiModel } from '@/lib/types/model.ts';
import { TEXTS_GENERAL } from '@/lib/texts.ts';

export const AVAILABLE_MODELS: AiModel[] = [
    { id: 'openrouter/auto', label: TEXTS_GENERAL.models.auto, provider: TEXTS_GENERAL.brands.openrouter },
    { id: 'openrouter/free', label: TEXTS_GENERAL.models.free, provider: TEXTS_GENERAL.brands.openrouter },
    { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', label: TEXTS_GENERAL.models.freeModel('NVIDIA: Nemotron 3 Ultra'), provider: 'NVIDIA' },
    { id: 'google/gemma-4-26b-a4b-it:free', label: TEXTS_GENERAL.models.freeModel('Google: Gemma 4 26B A4B'), provider: 'Google AI Studio' },
    { id: 'liquid/lfm-3-1.7b:free', label: TEXTS_GENERAL.models.freeModel('LiquidAI: LFM3-1.7B'), provider: 'Liquid' },
];

export const DEFAULT_MODEL = 'openrouter/auto';
const MODEL_IDS = new Set(AVAILABLE_MODELS.map((model) => model.id));

export function isAllowedModel(model: string): boolean {
    return MODEL_IDS.has(model);
}
