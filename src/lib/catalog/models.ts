import type { AiModel } from '@/lib/types/model.ts';
import { es } from '@/lib/i18n/es.ts';

export function getModels(texts = es): AiModel[] {
    return [
        { id: 'openrouter/auto', label: texts.models.auto, provider: texts.brands.openrouter },
        { id: 'openrouter/free', label: texts.models.free, provider: texts.brands.openrouter },
        { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', label: texts.models.freeModel('NVIDIA: Nemotron 3 Ultra'), provider: 'NVIDIA' },
        { id: 'google/gemma-4-26b-a4b-it:free', label: texts.models.freeModel('Google: Gemma 4 26B A4B'), provider: 'Google AI Studio' },
        { id: 'liquid/lfm-3-1.7b:free', label: texts.models.freeModel('LiquidAI: LFM3-1.7B'), provider: 'Liquid' },
    ];
}

export const AVAILABLE_MODELS = getModels();

export const DEFAULT_MODEL = 'openrouter/auto';
const MODEL_IDS = new Set(AVAILABLE_MODELS.map((model) => model.id));

export function isAllowedModel(model: string): boolean {
    return MODEL_IDS.has(model);
}
