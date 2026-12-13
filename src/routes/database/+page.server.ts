import type { PageServerLoad } from './$types';
import { getTablesIndex } from '#lib/server/data';
import { TABLE_FAMILIES, tableFamily } from '#lib/domain';

export const load: PageServerLoad = ({ url }) => {
  const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
  const sort = url.searchParams.get('sort') ?? 'name';
  const rawFamily = url.searchParams.get('family') ?? 'all';
  const family = TABLE_FAMILIES.some((entry) => entry.id === rawFamily) ? rawFamily : 'all';
  const all = getTablesIndex();

  const familyCounts = Object.fromEntries(
    TABLE_FAMILIES.map((entry) => [entry.id, all.filter((table) => tableFamily(table.name) === entry.id).length])
  );

  let filtered = all.filter((table) => {
    if (family !== 'all' && tableFamily(table.name) !== family) return false;
    if (!q) return true;
    return [table.name, table.file, ...table.fieldNames].join(' ').toLowerCase().includes(q);
  });
  filtered = filtered.slice().sort((a, b) => {
    if (sort === 'records') return b.records - a.records || a.name.localeCompare(b.name);
    if (sort === 'fields') return b.fields - a.fields || a.name.localeCompare(b.name);
    if (sort === 'duplicates') return b.duplicateIds - a.duplicateIds || a.name.localeCompare(b.name);
    return a.name.localeCompare(b.name);
  });

  return {
    tables: filtered,
    filters: { q: url.searchParams.get('q') ?? '', sort, family },
    familyCounts,
    totalTables: all.length,
    totalRecords: all.reduce((sum, table) => sum + table.records, 0),
    totalFields: all.reduce((sum, table) => sum + table.fields, 0),
    emptyCount: all.filter((table) => table.empty).length,
    duplicateTables: all.filter((table) => table.duplicateIds > 0).length
  };
};
