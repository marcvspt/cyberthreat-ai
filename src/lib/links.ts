import { es } from '@/lib/i18n/es.ts';
import { getLocaleDict, type LocaleCode } from '@/lib/i18n/locale.ts';
import type { LinkItem, SocialLinkItem } from '@/lib/types/site.ts';

export const SUPPORT_LINKS: LinkItem[] = [
    { id: 'buy-me-a-coffee', label: es.header.buyMeACoffee, href: 'https://buymeacoffee.com/marcvspt' },
    { id: 'github-sponsors', label: es.header.githubSponsors, href: 'https://github.com/sponsors/marcvspt' },
];

export const EXTERNAL_RESOURCES = {
    openrouter: { id: 'openrouter', label: es.brands.openrouter, href: 'https://openrouter.ai' },
    virustotal: { id: 'virustotal', label: es.brands.virustotal, href: 'https://www.virustotal.com' },
    abuseipdb: { id: 'abuseipdb', label: es.brands.abuseipdb, href: 'https://www.abuseipdb.com' },
    polyswarm: { id: 'polyswarm', label: es.brands.polyswarm, href: 'https://polyswarm.io' },
    robtex: { id: 'robtex', label: es.brands.robtex, href: 'https://www.robtex.com' },
} satisfies Record<'openrouter' | 'virustotal' | 'abuseipdb' | 'polyswarm' | 'robtex', LinkItem>;

export const LICENSE_LINK: LinkItem = {
    id: 'license',
    label: es.footer.licenseName,
    href: 'https://github.com/marcvspt/cyberthreat-ai/blob/master/LICENSE',
};

export const OPERATOR = { name: 'marcvspt', email: 'marcvspt@gmail.com' };

export const LEGAL_IDS = ['terms', 'privacy', 'cookies'] as const;
export const LEGAL_REVIEW = '2026-12-31';

export function getLinks(locale: LocaleCode) {
    const texts = getLocaleDict(locale);
    const HEADER_LINKS = {
        repository: { id: 'repository', label: texts.header.repositoryLink, href: 'https://github.com/marcvspt/cyberthreat-ai' },
        aboutMe: { id: 'about-me', label: texts.header.aboutMeLink, href: 'https://marcvspt.tech/about' },
    } satisfies Record<'repository' | 'aboutMe', LinkItem>;

    const SOCIAL_DATA: SocialLinkItem[] = [
        { id: 'linkedin', label: texts.social.linkedin, href: 'https://www.linkedin.com/in/marcopat01/' },
        { id: 'github', label: texts.social.github, href: 'https://github.com/marcvspt' },
        { id: 'hackthebox', label: texts.social.hackthebox, href: 'https://app.hackthebox.com/profile/935643' },
        { id: 'x', label: texts.social.x, href: 'https://x.com/marcvspt' },
        { id: 'email', label: texts.social.email, href: `mailto:${OPERATOR.email}` },
    ];

    const authorities: LinkItem = {
        id: 'authorities', label: texts.legal.authorities,
        href: `https://www.edpb.europa.eu/about-edpb/our-members_${locale}`,
    };

    const PAGES = {
        home: { id: 'home', label: texts.common.start, href: `/${locale}` },
        guide: { id: 'guide', label: texts.common.guide, href: `/${locale}/guide` },
        legal: { id: 'legal', label: texts.legal.title, href: `/${locale}/legal` },
    } satisfies Record<string, LinkItem>;

    const LEGAL_LINKS = LEGAL_IDS.map(id => ({
        id, label: texts.legal[id].label, href: `${PAGES.legal.href}#${id}`,
    }));

    return { LEGAL_LINKS, HEADER_LINKS, SOCIAL_DATA, PAGES, authorities };
}

export type PageId = keyof ReturnType<typeof getLinks>['PAGES'];
