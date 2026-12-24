export type Theme = 'light' | 'dark'

const KEY = 'theme'

// Storage throws when the browser blocks it; the theme then lasts only until reload.
export function chosenTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'light' || saved === 'dark' ? saved : null
  } catch {
    return null
  }
}

/** Overrides the system's preference, which `theme.css` follows until then. */
export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
}

export function chooseTheme(theme: Theme) {
  applyTheme(theme)
  try {
    localStorage.setItem(KEY, theme)
  } catch {}
}
