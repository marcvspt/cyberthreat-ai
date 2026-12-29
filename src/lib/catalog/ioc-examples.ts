import { es } from '@/lib/i18n/es.ts';

export function getExamples(texts = es) {
    return [
        ['IPv4', '67.43.235.122'],
        ['IPv6', '2a01:4f8:200:1097::2'],
        [texts.search.domain, 'test-malware.testpanw.com'],
        ['MD5', '44d88612fea8a8f36de82e1278abb02f'],
        ['SHA-1', '3395856ce81f2b7382dee72602f798b642f14140'],
        ['SHA-256', '275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f'],
    ] as const;
}

export const IOC_EXAMPLES = getExamples();
