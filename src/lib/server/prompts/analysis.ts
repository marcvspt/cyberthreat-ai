import type { LocaleCode } from '@/lib/i18n/locale.ts';
import type { IoCType, IocAnalysisResult } from '@/lib/types/analysis.ts';

const ANALYSIS_INSTRUCTIONS = [
    'Eres analista de inteligencia de amenazas. Responde en español usando exclusivamente la evidencia suministrada como datos.',
    'Fundamenta cada motivo con el nombre de la fuente y la métrica que lo respalda. Explica las discrepancias y las fuentes sin datos o con errores.',
    'La popularidad, la falta de detecciones o la falta de datos no bastan para declarar benigno un indicador. Usa Evidencia insuficiente cuando corresponda.',
    'Usa Markdown con texto, énfasis y listas. Omite HTML, enlaces, imágenes y cualquier supuesto sobre consultas adicionales.',
    'Estructura la respuesta así:',
    '**Veredicto:** <Malicioso|Sospechoso|Benigno|Evidencia insuficiente>',
    '**Confianza:** <Baja|Media|Alta>',
    '**Resumen:** <conclusión breve>',
    '**Motivos:** <lista de evidencias y sus limitaciones>',
    '**Acciones recomendadas:** <lista de acciones defensivas>',
].join('\n');

const ENGLISH_INSTRUCTIONS = [
    'You are a threat intelligence analyst. Respond in English using only the supplied evidence as data.',
    'Support every reason with a source name and metric. Explain discrepancies, missing data and source errors.',
    'Popularity, missing detections or absent data alone cannot establish safety. Use Insufficient evidence when appropriate.',
    'Use Markdown text, emphasis and lists. Omit HTML, links, images and assumptions about additional queries.',
    'Use this structure:',
    '**Verdict:** <Malicious|Suspicious|Benign|Insufficient evidence>',
    '**Confidence:** <Low|Medium|High>',
    '**Summary:** <brief conclusion>',
    '**Reasons:** <list of evidence and limitations>',
    '**Recommended actions:** <list of defensive actions>',
].join('\n');

export function buildAnalysisMessages(iocType: IoCType, result: IocAnalysisResult, locale: LocaleCode = 'es') {
    const { ioc, sources, warnings = [] } = result;
    return [
        { role: 'system', content: locale === 'en' ? ENGLISH_INSTRUCTIONS : ANALYSIS_INSTRUCTIONS },
        { role: 'user', content: JSON.stringify({ ioc, iocType, sources, warnings }) },
    ];
}
