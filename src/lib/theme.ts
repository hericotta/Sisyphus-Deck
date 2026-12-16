export type Theme = 'dark' | 'light';

/** Browser UI colour per theme (matches --color-hull-950 / the light page background). */
export const THEME_COLOR: Record<Theme, string> = { dark: '#0d0f14', light: '#f2f2f2' };

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

/** Apply a theme to <html> and remember it (app.html reads it back before first paint). */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
  try {
    localStorage.setItem('theme', theme);
  } catch {
    /* storage unavailable: the choice lasts for this page only */
  }
}
