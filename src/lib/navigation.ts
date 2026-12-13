export {
  domains,
  activeDomain,
  activeDomainLink,
  domainById,
  type Domain,
  type DomainId,
  type DomainLink
} from './domain';

export function isActiveRoute(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}
