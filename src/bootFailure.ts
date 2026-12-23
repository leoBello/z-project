import { track } from './analytics'
import { useBootStore } from './store/useBootStore'

/**
 * À demander avant de monter le jeu : `<Canvas>` crée son contexte dans une
 * promesse que personne n'attend, son échec n'atteint donc jamais React.
 */
export function hasWebGL() {
  const context = document.createElement('canvas').getContext('webgl2')
  // Rendu aussitôt : un téléphone n'en accorde que quelques-uns par page.
  context?.getExtension('WEBGL_lose_context')?.loseContext()
  return context !== null
}

/**
 * Le jeu ne peut pas tourner : pas de WebGL, ou une erreur que rien n'a
 * rattrapée, moteur physique jamais arrivé par exemple. Dans ce cas React démonte alors tout, `BootScreen` et son
 * filet compris, et le visiteur resterait devant l'écran de chargement.
 *
 * On lui montre ce que verrait un navigateur sans JavaScript : le contenu texte
 * de l'accueil, déjà dans la page (voir `#seo-content` dans `index.html`).
 */
export function showTextInstead() {
  const page = document.documentElement
  if (page.classList.contains('no-js')) return
  page.classList.replace('js', 'no-js')
  // Son JavaScript fonctionne : la consigne de l'activer serait fausse.
  document.querySelector('.seo-content__noscript')?.remove()

  if (useBootStore.getState().stage !== 'painted') {
    track('boot_complete', { ms: Math.round(performance.now()), outcome: 'timeout' })
  }
}
