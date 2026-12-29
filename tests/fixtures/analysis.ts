import { es } from '@/lib/i18n/es.ts';
import type { IocAnalysisResult } from '@/lib/types/analysis.ts';

export const analysis: IocAnalysisResult = {
    ioc: '192.0.2.1',
    type: 'IPv4',
    sources: [{ name: 'VirusTotal', metrics: [{ label: es.results.metrics.malicious, value: 2 }] }],
};
