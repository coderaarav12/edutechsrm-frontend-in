"use client"

let latestSwitch = 0

export function performThemeTransition(applyTheme: () => void) {
  const sequence = ++latestSwitch
  if (document.querySelector("dialog:modal") || !document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    delete document.documentElement.dataset.themeSwitch
    applyTheme()
    return
  }

  const root = document.documentElement
  root.dataset.themeSwitch = ""
  const transition = document.startViewTransition(() => {
    if (sequence === latestSwitch) applyTheme()
  })
  void transition.finished.finally(() => {
    if (sequence === latestSwitch) delete root.dataset.themeSwitch
  })
}
