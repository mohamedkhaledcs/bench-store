// Dark mode is a preview pass for now: the palette lives in index.css behind
// [data-theme='dark'], and nothing turns it on except a stored preference.
export function applyStoredTheme() {
  try {
    const theme = localStorage.getItem('bench-theme')
    if (theme === 'dark') document.documentElement.dataset.theme = 'dark'
    else document.documentElement.removeAttribute('data-theme')
  } catch { /* ignore */ }
}
