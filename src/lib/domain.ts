import type { TranslationKey } from './i18n';

export type DomainId = 'bridge' | 'crew' | 'recruit' | 'voyage' | 'modes' | 'comms' | 'cargo' | 'systems' | 'news' | 'profile' | 'codex';

/**
 * A navigation node. Domains hold up to two levels of nodes, so the sidebar
 * has three levels at most: domain → node → child node.
 *  - With `href`: a page link; its `children` (optional) are sub-pages shown
 *    indented under it.
 *  - Without `href`: a heading that only groups its `children`.
 *  - `tabs` are pages reached from a tab of this one. The sidebar does not list them
 *    (owner decision for the equipment system, 2026-12-29); search and sitemap do.
 */
export type DomainLink = {
  href?: string;
  labelKey: TranslationKey;
  icon: string;
  children?: DomainLink[];
  tabs?: (DomainLink & { href: string })[];
};

export type Domain = {
  id: DomainId;
  href: string;
  icon: string;
  labelKey: TranslationKey;
  microKey: TranslationKey; // uppercase game-style micro-label, localized
  links: DomainLink[];
};

export const domains: Domain[] = [
  { id: 'bridge', href: '/', icon: 'home', labelKey: 'nav.bridge', microKey: 'domain.bridge.micro', links: [] },
  {
    id: 'crew',
    href: '/characters',
    icon: 'users',
    labelKey: 'nav.crew',
    microKey: 'domain.crew.micro',
    links: [
      { href: '/characters', labelKey: 'nav.characters', icon: 'users' },
      { href: '/tidemarks', labelKey: 'nav.tidemarks', icon: 'cards' },
      {
        href: '/equipment',
        labelKey: 'nav.equipment',
        icon: 'shield',
        tabs: [{ href: '/equipment/system', labelKey: 'equipment.systemTitle', icon: 'shield' }]
      },
      { href: '/planner', labelKey: 'nav.planner', icon: 'clipboard-check' },
      { href: '/compare', labelKey: 'nav.compare', icon: 'swap' }
    ]
  },
  {
    // Recruitment and the currencies that pay for it: banners, how much free
    // currency the game hands out, and paid top-up packs.
    id: 'recruit',
    href: '/gacha',
    icon: 'ticket',
    labelKey: 'nav.recruit',
    microKey: 'domain.recruit.micro',
    links: [
      { href: '/gacha', labelKey: 'nav.gacha', icon: 'ticket' },
      { href: '/resource-totals', labelKey: 'nav.resourceTotals', icon: 'sparkles' },
      { href: '/shops', labelKey: 'nav.shops', icon: 'cart' },
      { href: '/top-up', labelKey: 'nav.topUp', icon: 'gift' }
    ]
  },
  {
    id: 'voyage',
    href: '/stages',
    icon: 'swords',
    labelKey: 'nav.voyage',
    microKey: 'domain.voyage.micro',
    links: [
      { href: '/stages', labelKey: 'nav.stages', icon: 'pin' },
      { href: '/resource-dungeons', labelKey: 'nav.resDungeons', icon: 'calendar' },
      {
        // Both routes live here: the permanent Shallow Survey and the seasonal
        // (limited-time) Perilous Abyss, 极危裂脉 until 2026-12-31: its address keeps the old name.
        href: '/abyss',
        labelKey: 'nav.abyss',
        icon: 'abyss',
        children: [
          { href: '/abyss/shallow-survey', labelKey: 'nav.abyssPermanent', icon: 'abyss' },
          { href: '/abyss/perilous-rift', labelKey: 'nav.abyssLimited', icon: 'monster' }
        ]
      },
      { href: '/enemies', labelKey: 'nav.enemies', icon: 'monster' }
    ]
  },
  {
    // In-game events ("活动"). The game labels each one either permanent
    // ("活动时间：常驻") or limited-time; a new event page only needs a link in
    // the right heading. The group has no overview page of its own.
    id: 'modes',
    href: '/expedition',
    icon: 'event',
    labelKey: 'nav.modes',
    microKey: 'domain.modes.micro',
    links: [
      {
        labelKey: 'nav.eventsPermanent',
        icon: 'clock',
        children: [
          { href: '/expedition', labelKey: 'nav.expedition', icon: 'helm' },
          { href: '/deck-battle', labelKey: 'nav.deckBattle', icon: 'shield' },
          { href: '/laimont-kitchen', labelKey: 'nav.laimontKitchen', icon: 'flask' },
          { href: '/piece-blocks', labelKey: 'nav.blockGame', icon: 'cube' },
          { href: '/mini-games', labelKey: 'nav.miniGames', icon: 'sparkles' }
        ]
      },
      {
        labelKey: 'nav.eventsClosed',
        icon: 'clock',
        children: [{ href: '/scratch-cards', labelKey: 'nav.scratchCards', icon: 'gift' }]
      }
    ]
  },
  {
    id: 'comms',
    href: '/story',
    icon: 'notebook',
    labelKey: 'nav.comms',
    microKey: 'domain.comms.micro',
    links: [
      { href: '/story', labelKey: 'nav.story', icon: 'notebook' },
      { href: '/life', labelKey: 'nav.life', icon: 'home' },
      { href: '/cabin-live', labelKey: 'nav.cabinLive', icon: 'boat' },
      { href: '/phone', labelKey: 'nav.phone', icon: 'phone' }
    ]
  },
  {
    id: 'cargo',
    href: '/items',
    icon: 'backpack',
    labelKey: 'nav.cargo',
    microKey: 'domain.cargo.micro',
    links: [
      { href: '/items', labelKey: 'nav.items', icon: 'backpack' },
      { href: '/drops', labelKey: 'nav.drops', icon: 'package' },
      { href: '/recipes', labelKey: 'nav.recipes', icon: 'flask' }
    ]
  },
  {
    id: 'systems',
    href: '/tasks',
    icon: 'trophy',
    labelKey: 'nav.systems',
    microKey: 'domain.systems.micro',
    links: [
      { href: '/player-level', labelKey: 'nav.playerLevel', icon: 'level' },
      { href: '/tasks', labelKey: 'nav.tasks', icon: 'clipboard' },
      { href: '/achievements', labelKey: 'nav.achievements', icon: 'trophy' },
      { href: '/customization', labelKey: 'nav.customization', icon: 'gallery' },
      { href: '/guide', labelKey: 'nav.guide', icon: 'info' }
    ]
  },
  {
    // About the site itself, not the game.
    id: 'news',
    href: '/announcements',
    icon: 'notice',
    labelKey: 'nav.news',
    microKey: 'domain.news.micro',
    links: [
      { href: '/announcements', labelKey: 'nav.announcements', icon: 'notice' },
      { href: '/devlog', labelKey: 'nav.devlog', icon: 'tools' }
    ]
  },
  // The profile and the search are reached from the top bar; these entries only give
  // them a breadcrumb and an icon and are not listed in the navigation.
  {
    id: 'profile',
    href: '/profile',
    icon: 'user',
    labelKey: 'nav.profile',
    microKey: 'nav.profile',
    links: [{ href: '/profile', labelKey: 'nav.profile', icon: 'user' }]
  },
  {
    id: 'codex',
    href: '/search',
    icon: 'search',
    labelKey: 'nav.search',
    microKey: 'domain.codex.micro',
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

/** The pages of a domain with those behind the tabs of a page, which the sidebar leaves out. */
export const domainPages = (domain: Domain) => domainPageLinks(domain).flatMap((link) => [link, ...(link.tabs ?? [])]);

/** The words of a page's address: people type "gacha" for a page the menu calls by the game's name. */
export const addressWords = (href: string) => href.slice(1).replace(/[/-]/g, ' ');

/** Domains listed in the sidebar and on the home page. */
export const navDomains = domains.filter((domain) => domain.id !== 'codex' && domain.id !== 'profile');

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

