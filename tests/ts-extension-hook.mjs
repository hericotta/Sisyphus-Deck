// Node ESM resolve hook for tests: repo TS sources import each other without an
// extension, relatively or through the "#lib/*" alias of package.json (bundler
// resolution), which Node cannot resolve unaided. They import JSON without the
// attribute that Node asks for, too.
export async function resolve(specifier, context, nextResolve) {
  if (specifier.endsWith('.json')) return { ...(await nextResolve(specifier, context)), importAttributes: { type: 'json' } };
  if (/^(?:\.{1,2}|#lib)\//.test(specifier) && !/\.(?!svelte$)[a-z0-9]+$/i.test(specifier)) {
    try {
      return await nextResolve(`${specifier}.ts`, context);
    } catch {
      // Fall through to the default resolver for a clearer error.
    }
  }
  return nextResolve(specifier, context);
}
