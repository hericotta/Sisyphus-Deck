import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getEnemy } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

const LEVEL_FIELDS = ['Level', 'AttrTypeHp', 'AttrTypeAtt', 'AttrTypeDef', 'DropCoin'] as const;

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getEnemy(params.id);
  if (!full) throw error(404, 'Enemy not found');
  // The level table shows five columns; the raw MonsterLevel rows carry ~30.
  const enemy = {
    ...full,
    levels: (full.levels ?? []).map((row: any) => Object.fromEntries(LEVEL_FIELDS.map((field) => [field, row[field] ?? null])))
  };
  return { enemy };
});
