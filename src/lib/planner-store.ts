/**
 * What the upgrade planner keeps in this browser: the plans and the materials in stock.
 * Read and written by /planner, the pages of characters and Tidemarks, and the transfer code.
 */
import type { PlanState } from './planner';

/** `key` is "hero:5001" or "tidemark:300101". */
export type StoredPlan = { key: string; plan: Partial<PlanState> };

const PLAN_KEY = 'planner.v1';
const OWNED_KEY = 'planner.owned.v1';
const FLOORS_KEY = 'planner.floors.v1';
export const OWNED_LIMIT = 999_999_999;

export function parsePlans(value: unknown): StoredPlan[] {
  if (!Array.isArray(value)) return [];
  const plans = value
    .filter((entry) => entry && typeof entry === 'object')
    // The first saves held only the id of a character.
    .map((entry) => ({ key: typeof entry.key === 'string' ? entry.key : `hero:${entry.id}`, plan: entry.plan && typeof entry.plan === 'object' ? entry.plan : {} }))
    .filter((entry) => /^(hero|tidemark):\d{1,9}$/.test(entry.key));
  return [...new Map(plans.map((entry) => [entry.key, entry])).values()];
}

/** Item key → amount in stock; nothing for zero. */
export function parseOwned(value: unknown): Map<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return new Map();
  return new Map(
    Object.entries(value)
      .map(([key, amount]) => [key, cleanAmount(amount)] as [string, number])
      .filter(([key, amount]) => /^(cree|\d{1,9})$/.test(key) && amount > 0)
  );
}

/** Dungeon id → the highest floor ("03") this player can clear. The page checks it against the tables. */
export function parseFloors(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([id, floor]) => /^\d{1,9}$/.test(id) && typeof floor === 'string' && /^\d{1,3}$/.test(floor)));
}

export function cleanAmount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(OWNED_LIMIT, Math.max(0, Math.floor(value))) : 0;
}

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: it just isn't kept */
  }
}

export const loadPlans = () => parsePlans(read(PLAN_KEY));
export const savePlans = (plans: StoredPlan[]) => write(PLAN_KEY, plans.map(({ key, plan }) => ({ key, plan })));
export const loadOwned = () => parseOwned(read(OWNED_KEY));
export const saveOwned = (owned: ReadonlyMap<string, number>) => write(OWNED_KEY, Object.fromEntries(owned));
export const loadFloors = () => parseFloors(read(FLOORS_KEY));
export const saveFloors = (floors: Record<string, string>) => write(FLOORS_KEY, floors);
