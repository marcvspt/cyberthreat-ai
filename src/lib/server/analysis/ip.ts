import { es } from '@/lib/i18n/es.ts';
import { VIRUSTOTAL_API_KEY, ABUSEIPDB_API_KEY } from 'astro:env/server';
import { fetchAllSources } from '@/lib/server/providers/fetcher.ts';
import { fetchAbuseIPDBIP } from '@/lib/server/providers/abuseipdb.ts'
import { fetchVirusTotalIP } from '@/lib/server/providers/virustotal.ts'

export async function analyzeIP(ip: string, signal: AbortSignal, vtKey?: string, abuseKey?: string, texts = es) {
    const ioc = ip.trim().toLowerCase()
    const displayType = ioc.includes(':') ? 'IPv6' : 'IPv4'
    const resolvedVTKey = vtKey || VIRUSTOTAL_API_KEY
    const resolvedAbuseKey = abuseKey || ABUSEIPDB_API_KEY

    const sources = [
        {
            name: 'VirusTotal',
            fetch: () => fetchVirusTotalIP(ioc, resolvedVTKey, signal, texts)
        },
        {
            name: 'AbuseIPDB',
            fetch: () => fetchAbuseIPDBIP(ioc, resolvedAbuseKey, signal, texts)
        }
    ]

    const { results, warnings, error } = await fetchAllSources(sources, signal, texts)

    return {
        ioc,
        type: displayType,
        sources: results,
        error,
        ...(warnings.length ? { warnings } : {})
    }
}
