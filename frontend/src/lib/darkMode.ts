const page = document.documentElement

export function isDark() {
  return page.dataset.theme === 'dark'
}

// The script in index.html reads the saved choice before the page first shows, so it has to use the same names.
export function setDark(on: boolean) {
  if (on) page.dataset.theme = 'dark'
  else delete page.dataset.theme
  localStorage.setItem('theme', on ? 'dark' : 'light')
}
