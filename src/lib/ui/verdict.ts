import type { StreamStatus } from '@/lib/types/analysis.ts';

// Solo separar las líneas completas previstas por el prompt. El informe original
// se conserva para copiarlo y descargarlo, incluso si el modelo cambia el formato.
export function readVerdict(data: string, status: StreamStatus) {
    if (status !== 'done') return null;
    const match = /^\s*\*\*(?:Veredicto|Verdict):\*\*[ \t]*(Malicioso|Sospechoso|Benigno|Evidencia insuficiente|Malicious|Suspicious|Benign|Insufficient evidence)[ \t]*(?:\r?\n|$)/i.exec(data);
    if (!match) return null;

    const rest = data.slice(match[0].length).trimStart();
    const confidence = /^\*\*(?:Confianza|Confidence):\*\*[ \t]*(Baja|Media|Alta|Low|Medium|High)[ \t]*(?:\r?\n|$)/i.exec(rest);
    return {
        label: match[1],
        confidence: confidence?.[1],
        body: confidence ? rest.slice(confidence[0].length).trimStart() : rest,
    };
}
