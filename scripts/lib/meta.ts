/** Counts and coverage of the build (meta.json). */
import type { Needs } from './types.ts';
import type { verifySecondarySources, verifySources } from './sources.ts';
import { VI_CORRECTIONS, enSourceByKey, localeSources, viCorrectionCounts } from './textmap.ts';

export function buildMeta({
  verifiedSources, tableIndex, totalRecords, zhMap, zhRawKeyCount, languageRegistry,
  xliff, crowdinVi, crowdinViText, viMap, viSourceCounts, splashCount, tidemarks, items,
  characters, skills, equipment, enemies, buffs, recipeEntities, composeEntities, recipes,
  stages, storyEntries, searchDocs
}: Needs<
  'tableIndex' | 'totalRecords' | 'zhMap' | 'zhRawKeyCount' | 'languageRegistry' | 'xliff' | 'crowdinVi' | 'crowdinViText' | 'viMap' |
  'viSourceCounts' | 'splashCount' | 'tidemarks' | 'items' | 'characters' | 'skills' | 'equipment' | 'enemies' | 'buffs' |
  'recipeEntities' | 'composeEntities' | 'recipes' | 'stages' | 'storyEntries' | 'searchDocs'
> & { verifiedSources: ReturnType<typeof verifySources | typeof verifySecondarySources> }) {
  const emptyTables = tableIndex.filter((table) => table.empty).map((table) => table.name);
  const meta = {
    generatedAt: new Date().toISOString(),
    generator: 'scripts/build-data.ts',
    sourceVerification: verifiedSources,
    counts: {
      tables: tableIndex.length,
      tableRecords: totalRecords,
      characters: characters.length,
      tidemarks: tidemarks.length,
      skills: skills.length,
      equipment: equipment.length,
      items: items.length,
      enemies: enemies.length,
      buffs: buffs.length,
      recipes: recipes.length,
      recipesOnly: recipeEntities.length,
      compose: composeEntities.length,
      story: storyEntries.length,
      stages: stages.length,
      searchDocs: searchDocs.length,
      splashFiles: splashCount
    },
    localization: {
      zhRawKeys: zhRawKeyCount,
      zhUniqueTrimmedKeys: new Set([...zhMap.keys()].map((key) => key.trim())).size,
      zhWhitespaceKeys: [...zhMap.keys()].filter((key) => key !== key.trim()).length,
      languageRegistry: {
        source: languageRegistry?.source ?? null,
        generatedAt: languageRegistry?.generatedAt ?? null,
        configuredTargetLanguages:
          languageRegistry?.project?.counts?.configuredTargetLanguages ?? localeSources.size,
        selectableTargetLanguages:
          languageRegistry?.project?.counts?.selectableTargetLanguages ?? localeSources.size
      },
      downloaded: Object.fromEntries(
        [...localeSources].map(([locale, entry]) => [locale, entry.stats])
      ),
      vi: {
        ...xliff.stats,
        usableKeys: viMap.size,
        translatedKeys: viMap.size,
        missingKeys: Math.max(0, zhMap.size - viMap.size),
        unmatchedKeys: Math.max(0, zhMap.size - xliff.stats.matchedKeys),
        crowdinUsableKeys: crowdinVi.size,
        reuseCrowdinTexts: crowdinViText.byText.size,
        reuseCrowdinAmbiguousTexts: crowdinViText.ambiguous,
        sourceCounts: viSourceCounts,
        corrections: {
          total: [...viCorrectionCounts.values()].reduce((sum, count) => sum + count, 0),
          byPair: Object.fromEntries(viCorrectionCounts),
          rules: VI_CORRECTIONS
        },
        enSourceCounts: Object.fromEntries(
          [...enSourceByKey.values()].reduce((entries, source) => {
            entries.set(source, (entries.get(source) ?? 0) + 1);
            return entries;
          }, new Map<string, number>())
        )
      }
    },
    emptyTables,
    warnings: [
      `${viMap.size} of ${zhMap.size} TextMap keys have a Vietnamese value (Crowdin: ${viSourceCounts.crowdin ?? 0}, reused exact text: ${(viSourceCounts['reuse-crowdin'] ?? 0) + (viSourceCounts['reuse-legacy'] ?? 0)}, legacy VI TextMap: ${viSourceCounts['legacy-dist-v30'] ?? 0}). Missing VI text falls back to Chinese and is marked.`,
      `${xliff.stats.contextKeys} XLIFF context keys not present in TextMap were quarantined.`,
      `${xliff.stats.conflicts} conflicting TextMap keys were excluded from VI import.`,
      `${zhMap.size - new Set([...zhMap.keys()].map((key) => key.trim())).size} TextMap keys collide after whitespace trimming.`,
      `${splashCount} splash assets are public R2 URLs from data/assets/splash-registry.json (built by scripts/assets/r2-index.ts); missing slots fall back to a placeholder.`,
      `${emptyTables.length} source tables are empty: ${emptyTables.join(', ')}.`
    ]
  };

  return meta;
}
