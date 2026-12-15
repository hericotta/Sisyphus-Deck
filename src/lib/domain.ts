import type { TranslationKey } from './i18n';

export type DomainId = 'bridge' | 'crew' | 'voyage' | 'modes' | 'comms' | 'cargo' | 'systems' | 'codex';

export type DomainLink = {
  href: string;
  labelKey: TranslationKey;
  icon: string;
};

export type Domain = {
  id: DomainId;
  href: string;
  icon: string;
  labelKey: TranslationKey;
  microKey: TranslationKey; // uppercase game-style micro-label, localized
  tone: 'crimson' | 'tide' | 'brass' | 'sonar' | 'neutral';
  links: DomainLink[];
};

export const domains: Domain[] = [
  { id: 'bridge', href: '/', icon: 'home', labelKey: 'nav.bridge', microKey: 'domain.bridge.micro', tone: 'crimson', links: [] },
  {
    id: 'crew',
    href: '/characters',
    icon: 'users',
    labelKey: 'nav.crew',
    microKey: 'domain.crew.micro',
    tone: 'crimson',
    links: [
      { href: '/characters', labelKey: 'nav.characters', icon: 'users' },
      { href: '/tidemarks', labelKey: 'nav.tidemarks', icon: 'layers' },
      { href: '/equipment', labelKey: 'nav.equipment', icon: 'sword' },
      // Recruitment is where characters and Tidemarks are obtained.
      { href: '/gacha', labelKey: 'nav.gacha', icon: 'star' }
    ]
  },
  {
    id: 'voyage',
    href: '/stages',
    icon: 'map',
    labelKey: 'nav.voyage',
    microKey: 'domain.voyage.micro',
    tone: 'tide',
    links: [
      { href: '/stages', labelKey: 'nav.stages', icon: 'map' },
      { href: '/enemies', labelKey: 'nav.enemies', icon: 'skull' }
    ]
  },
  {
    // Game modes. A new mode page only needs a link here. The group has no
    // overview page of its own: its entry point is the first mode.
    id: 'modes',
    href: '/abyss',
    icon: 'layers',
    labelKey: 'nav.modes',
    microKey: 'domain.modes.micro',
    tone: 'tide',
    links: [
      { href: '/abyss', labelKey: 'nav.abyss', icon: 'skull' },
      { href: '/resource-dungeons', labelKey: 'nav.resDungeons', icon: 'gauge' },
      { href: '/expedition', labelKey: 'nav.expedition', icon: 'ship' },
      { href: '/deck-battle', labelKey: 'nav.deckBattle', icon: 'shield' },
      { href: '/laimont-kitchen', labelKey: 'nav.laimontKitchen', icon: 'flask' },
      { href: '/piece-blocks', labelKey: 'nav.blockGame', icon: 'layers' }
    ]
  },
  {
    id: 'comms',
    href: '/story',
    icon: 'scroll',
    labelKey: 'nav.comms',
    microKey: 'domain.comms.micro',
    tone: 'brass',
    links: [
      { href: '/story', labelKey: 'nav.story', icon: 'scroll' },
      { href: '/life', labelKey: 'nav.life', icon: 'home' },
      { href: '/guide', labelKey: 'nav.guide', icon: 'info' }
    ]
  },
  {
    id: 'cargo',
    href: '/items',
    icon: 'package',
    labelKey: 'nav.cargo',
    microKey: 'domain.cargo.micro',
    tone: 'brass',
    links: [
      { href: '/items', labelKey: 'nav.items', icon: 'package' },
      { href: '/drops', labelKey: 'nav.drops', icon: 'gift' },
      { href: '/recipes', labelKey: 'nav.recipes', icon: 'flask' }
    ]
  },
  {
    id: 'systems',
    href: '/tasks',
    icon: 'trophy',
    labelKey: 'nav.systems',
    microKey: 'domain.systems.micro',
    tone: 'brass',
    links: [
      { href: '/tasks', labelKey: 'nav.tasks', icon: 'list-check' },
      { href: '/achievements', labelKey: 'nav.achievements', icon: 'trophy' },
      { href: '/resource-totals', labelKey: 'nav.resourceTotals', icon: 'sparkles' },
      { href: '/top-up', labelKey: 'nav.topUp', icon: 'gift' }
    ]
  },
  // Search is reached from the top bar; this entry only gives /search its
  // breadcrumb and icon and is not listed in the navigation.
  {
    id: 'codex',
    href: '/search',
    icon: 'search',
    labelKey: 'nav.search',
    microKey: 'domain.codex.micro',
    tone: 'sonar',
    links: [{ href: '/search', labelKey: 'nav.search', icon: 'search' }]
  }
];

/** Domains listed in the sidebar and on the home page. */
export const navDomains = domains.filter((domain) => domain.id !== 'codex');

function matches(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Longest matching href wins; '/' only matches exactly. */
export function activeDomain(pathname: string): DomainId {
  let best: { id: DomainId; length: number } | null = null;
  for (const domain of domains) {
    for (const href of [domain.href, ...domain.links.map((link) => link.href)]) {
      if (!matches(pathname, href)) continue;
      if (!best || href.length > best.length) best = { id: domain.id, length: href.length };
    }
  }
  return best?.id ?? 'bridge';
}

/** Longest matching child link of the active domain, if any. */
export function activeDomainLink(pathname: string): DomainLink | null {
  let best: { link: DomainLink; length: number } | null = null;
  for (const domain of domains) {
    for (const link of domain.links) {
      if (!matches(pathname, link.href)) continue;
      if (!best || link.href.length > best.length) best = { link, length: link.href.length };
    }
  }
  return best?.link ?? null;
}

export function domainById(id: DomainId): Domain {
  return domains.find((domain) => domain.id === id) ?? domains[0];
}

