import { TEXTS_GENERAL } from '@/lib/texts.ts';

export const IOC_EXAMPLES = [
    ['IPv4', '192.0.2.1'],
    ['IPv6', '2001:db8::1'],
    [TEXTS_GENERAL.search.domain, 'example.org'],
    ['MD5', 'd41d8cd98f00b204e9800998ecf8427e'],
    ['SHA-1', 'da39a3ee5e6b4b0d3255bfef95601890afd80709'],
    ['SHA-256', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
] as const;
