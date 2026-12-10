/**
 * Shared types for the generated read model (`data/normalized/*.json`).
 *
 * This is deliberately incremental: the fields documented here are the ones
 * the whole application relies on, while `[field: string]: any` keeps every
 * not-yet-typed field accessible without pretending it is validated. New code
 * should narrow fields instead of relying on the index signature.
 */

/** A value carrying the original Chinese text plus every resolved translation. */
export type LocalizedValue = {
  zh: string | null;
  vi: string | null;
  en: string | null;
  key: string | null;
  viSource?: string | null;
  enSource?: string | null;
  translations?: Record<string, string>;
  translationSources?: Record<string, string>;
};

/** Where a normalized record came from in the immutable inputs. */
export type Provenance = {
  sourceFile: string;
  sourceTable: string;
  originalId: string | number;
  row?: number;
};

/**
 * Shared shape of a normalized read-model record.
 *
 * @template Id identifier type: numeric for most tables, a string slug for items.
 */
export type NormalizedRecord<Id = number> = {
  id: Id;
  path: string;
  provenance: Provenance;
  [field: string]: any;
};

export type Character = NormalizedRecord<number>;
export type Tidemark = NormalizedRecord<number>;
export type Skill = NormalizedRecord<number>;
export type Equipment = NormalizedRecord<number>;
export type Enemy = NormalizedRecord<number>;
export type Buff = NormalizedRecord<number>;
export type Drop = NormalizedRecord<number>;
export type Recipe = NormalizedRecord<number>;
export type Stage = NormalizedRecord<number>;
export type StoryEntry = NormalizedRecord<number>;
/** Item identities are slugs; the numeric game id lives in `id`-adjacent fields. */
export type Item = NormalizedRecord<string>;

/** Source-table item records are addressed by slug and carry no `id`. */
export type SourceItem = {
  slug: string;
  path: string;
  provenance: Provenance;
  [field: string]: any;
};

/** One entry of `search-index.json`. */
export type SearchDocument = {
  path: string;
  type: string;
  key?: string;
  title?: string;
  titleVi?: string;
  titleEn?: string;
  subtitle?: string;
  text?: string;
  aliases?: string[];
  [field: string]: any;
};
