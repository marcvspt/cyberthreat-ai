import { es } from '@/lib/i18n/es.ts';
import { analyzeIP } from '@/lib/server/analysis/ip.ts';
import { analyzeDomain } from '@/lib/server/analysis/domain.ts';
import { analyzeHash } from '@/lib/server/analysis/hash.ts';
import type { IoCType } from '@/lib/types/analysis.ts';
import type { ResolvedApiKeys } from '@/lib/types/api-keys.ts';

export async function analyzeIocByType(iocType: IoCType, ioc: string, keys: ResolvedApiKeys, signal: AbortSignal, texts = es) {
    switch (iocType) {
        case 'ip':
            return analyzeIP(ioc, signal, keys.userVTKey, keys.userAbuseKey, texts)
        case 'domain':
            return analyzeDomain(ioc, signal, keys.userVTKey, texts)
        case 'hash':
            return analyzeHash(ioc, signal, keys.userVTKey, keys.userPolyKey, texts)
        default:
            throw new Error(texts.errors.unsupportedIoc)
    }
}
