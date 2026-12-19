import type { TranslationKey } from './i18n';

export type DomainId = 'bridge' | 'crew' | 'recruit' | 'voyage' | 'modes' | 'comms' | 'cargo' | 'systems' | 'codex';

/**
 * A navigation node. Domains hold up to two levels of nodes, so the sidebar
 * has three levels at most: domain → node → child node.
 *  - With `href`: a page link; its `children` (optional) are sub-pages shown
 *    indented under it.
 *  - Without `href`: a heading that only groups its `children`.
 */
export type DomainLink = {
  href?: string;
  labelKey: TranslationKey;
  icon: string;
  children?: DomainLink[];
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
      { href: '/skills', labelKey: 'nav.skills', icon: 'sparkles' },
      {
        href: '/equipment',
        labelKey: 'nav.equipment',
        icon: 'sword',
        children: [{ href: '/equipment/system', labelKey: 'equipment.systemTitle', icon: 'gauge' }]
      },
      { href: '/planner', labelKey: 'nav.planner', icon: 'list-check' },
      { href: '/compare', labelKey: 'nav.compare', icon: 'table' }
    ]
  },
  {
    // Recruitment and the currencies that pay for it: banners, how much free
    // currency the game hands out, and paid top-up packs.
    id: 'recruit',
    href: '/gacha',
    icon: 'star',
    labelKey: 'nav.recruit',
    microKey: 'domain.recruit.micro',
    tone: 'crimson',
    links: [
      { href: '/gacha', labelKey: 'nav.gacha', icon: 'star' },
      { href: '/resource-totals', labelKey: 'nav.resourceTotals', icon: 'sparkles' },
      { href: '/shops', labelKey: 'nav.shops', icon: 'package' },
      { href: '/top-up', labelKey: 'nav.topUp', icon: 'gift' }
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
      { href: '/resource-dungeons', labelKey: 'nav.resDungeons', icon: 'gauge' },
      {
        // Both routes live here: the permanent Shallow Survey and the seasonal
        // (limited-time) Perilous Rift.
        href: '/abyss',
        labelKey: 'nav.abyss',
        icon: 'skull',
        children: [
          { href: '/abyss/shallow-survey', labelKey: 'nav.abyssPermanent', icon: 'layers' },
          { href: '/abyss/perilous-rift', labelKey: 'nav.abyssLimited', icon: 'skull' }
        ]
      },
      { href: '/enemies', labelKey: 'nav.enemies', icon: 'skull' }
    ]
  },
  {
    // In-game events ("活动"). The game labels each one either permanent
    // ("活动时间：常驻") or limited-time; a new event page only needs a link in
    // the right heading. The group has no overview page of its own.
    id: 'modes',
    href: '/expedition',
    icon: 'layers',
    labelKey: 'nav.modes',
    microKey: 'domain.modes.micro',
    tone: 'tide',
    links: [
      {
        labelKey: 'nav.eventsPermanent',
        icon: 'clock',
        children: [
          { href: '/expedition', labelKey: 'nav.expedition', icon: 'ship' },
          { href: '/deck-battle', labelKey: 'nav.deckBattle', icon: 'shield' },
          { href: '/laimont-kitchen', labelKey: 'nav.laimontKitchen', icon: 'flask' },
          { href: '/piece-blocks', labelKey: 'nav.blockGame', icon: 'layers' }
        ]
      }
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
      { href: '/cabin-live', labelKey: 'nav.cabinLive', icon: 'ship' },
      { href: '/phone', labelKey: 'nav.phone', icon: 'scroll' }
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
      { href: '/player-level', labelKey: 'nav.playerLevel', icon: 'gauge' },
      { href: '/tasks', labelKey: 'nav.tasks', icon: 'list-check' },
      { href: '/achievements', labelKey: 'nav.achievements', icon: 'trophy' },
      { href: '/customization', labelKey: 'nav.customization', icon: 'image' },
      { href: '/audio', labelKey: 'nav.audio', icon: 'music' },
      { href: '/gallery', labelKey: 'nav.gallery', icon: 'image' },
      { href: '/guide', labelKey: 'nav.guide', icon: 'info' }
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

/** Every page link of a domain, at any depth (headings are skipped). */
export function domainPageLinks(domain: Domain): (DomainLink & { href: string })[] {
  const out: (DomainLink & { href: string })[] = [];
  const walk = (links: DomainLink[]) => {
    for (const link of links) {
      if (link.href) out.push(link as DomainLink & { href: string });
      if (link.children) walk(link.children);
    }
  };
  walk(domain.links);
  return out;
}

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
    for (const href of [domain.href, ...domainPageLinks(domain).map((link) => link.href)]) {
      if (!matches(pathname, href)) continue;
      if (!best || href.length > best.length) best = { id: domain.id, length: href.length };
    }
  }
  return best?.id ?? 'bridge';
}

/** Longest matching child link of the active domain, if any. */
export function activeDomainLink(pathname: string): (DomainLink & { href: string }) | null {
  let best: { link: DomainLink & { href: string }; length: number } | null = null;
  for (const domain of domains) {
    for (const link of domainPageLinks(domain)) {
      if (!matches(pathname, link.href)) continue;
      if (!best || link.href.length > best.length) best = { link, length: link.href.length };
    }
  }
  return best?.link ?? null;
}

export function domainById(id: DomainId): Domain {
  return domains.find((domain) => domain.id === id) ?? domains[0];
}

