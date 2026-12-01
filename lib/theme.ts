export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "fof-theme";

/**
 * Picks the theme for first paint: a stored choice wins, then the OS
 * light preference, then dark. Must stay self-contained (no outer
 * references) because it is serialised into the inline <head> script.
 */
export function resolveTheme(stored: string | null, prefersLight: boolean): Theme {
  if (stored === "dark" || stored === "light") return stored;
  return prefersLight ? "light" : "dark";
}

/** Inline script that sets data-theme on <html> before paint. */
export const themeInitScript = `(function(){try{var r=(${resolveTheme.toString()})(localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)}),window.matchMedia("(prefers-color-scheme: light)").matches);document.documentElement.setAttribute("data-theme",r)}catch(e){document.documentElement.setAttribute("data-theme","dark")}})();`;
