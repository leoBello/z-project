/**
 * Échap rend la main au jeu quand le texte de l'accueil est déployé.
 *
 * `#seo-content` couvre l'écran dès que la tabulation entre dans un de ses
 * liens (voir `index.html`), et la partie continue derrière. Sans cette touche,
 * il fallait traverser tous ses liens pour revoir le jeu. Retirer le focus
 * suffit : c'est lui, et lui seul, qui tient le panneau ouvert.
 */
export function leaveTextPanelOnEscape(): () => void {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    const focused = document.activeElement
    if (focused instanceof HTMLElement && focused.closest('#seo-content')) focused.blur()
  }

  window.addEventListener('keydown', onKeyDown)
  return () => window.removeEventListener('keydown', onKeyDown)
}
