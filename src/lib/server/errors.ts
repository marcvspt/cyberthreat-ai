import { es } from '@/lib/i18n/es.ts';
import type { ErrorType } from '@/lib/types/analysis.ts';

export type AnalysisStage = 'ioc' | 'ai' | 'unknown';

export class ProviderError extends Error {
    stage: AnalysisStage;
    provider?: string;
    errorType: ErrorType;

    constructor(stage: AnalysisStage, provider?: string, errorType: ErrorType = 'unknown') {
        super(`Error in ${stage} analysis`);
        this.name = 'ProviderError';
        this.stage = stage;
        this.provider = provider;
        this.errorType = errorType;
    }
}

export function toClientError(error: unknown, texts = es) {
    if (error instanceof ProviderError) {
        if (error.stage === 'ioc') {
            let baseError = texts.errors.iocAnalysisError;

            if (error.errorType === 'not_found') {
                baseError = texts.errors.iocNotFound(error.provider);
            } else if (error.errorType === 'invalid_api_key') {
                baseError = texts.errors.invalidProviderKey(error.provider);
            } else if (error.errorType === 'api_unavailable') {
                baseError = texts.errors.providerUnavailable(error.provider);
            }

            return {
                error: baseError,
                stage: 'ioc',
                errorType: error.errorType
            };
        }

        if (error.stage === 'ai') {
            let baseError = texts.errors.aiAnalysisError;

            if (error.errorType === 'invalid_api_key') {
                baseError = texts.errors.invalidAiKey(error.provider);
            } else if (error.errorType === 'model_error') {
                baseError = texts.errors.modelError;
            } else if (error.errorType === 'empty_response') {
                baseError = texts.errors.emptyResponse;
            } else if (error.errorType === 'token_limit') {
                baseError = texts.errors.tokenLimit;
            } else if (error.errorType === 'content_filter') {
                baseError = texts.errors.contentFilter;
            } else if (error.errorType === 'api_unavailable') {
                baseError = texts.errors.aiUnavailable(error.provider);
            }

            return {
                error: baseError,
                stage: 'ai',
                errorType: error.errorType
            };
        }
    }

    return {
        error: texts.errors.analysisError,
        stage: 'unknown'
    };
}
