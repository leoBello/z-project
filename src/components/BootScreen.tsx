import { useEffect, useRef } from 'react'
import { track } from '../analytics'
import { useBootStore } from '../store/useBootStore'
import { useConsentStore } from '../store/useConsentStore'

/**
 * Retrait de l'écran de chargement `#boot` (défini dans `index.html`).
 *
 * `#boot` est rendu dès le HTML initial, hors de `#root`, et recouvre le jeu
 * jusqu'à ce que le monde soit **réellement à l'écran** : `SceneWarmup` le
 * signale après les premières images rendues. Il s'effaçait auparavant dès que
 * plus rien ne se téléchargeait, donc avant la compilation des programmes
 * graphiques, et découvrait plusieurs secondes de vide.
 *
 * Deux garde-fous :
 *  - `MIN_VISIBLE_MS` : durée d'affichage minimale, pour que l'écran ne
 *    clignote pas sur un chargement instantané ;
 *  - `SAFETY_MS` : retrait forcé, pour ne jamais bloquer le visiteur si le
 *    chargement n'aboutit pas. Plus long que le délai de compilation de
 *    `SceneWarmup`, qui doit pouvoir expirer d'abord. Le CSS a son propre filet
 *    à 30 s.
 */

const MIN_VISIBLE_MS = 800
const SAFETY_MS = 20_000

export function BootScreen() {
  const painted = useBootStore((state) => state.stage === 'painted')
  const removedRef = useRef(false)
  const mountedAtRef = useRef(0)

  // `performance.now()` est impur : on le lit dans un effet, pas au rendu.
  useEffect(() => {
    mountedAtRef.current = performance.now()
  }, [])

  useEffect(() => {
    if (removedRef.current) return

    const dismiss = (outcome: 'ready' | 'timeout') => {
      if (removedRef.current) return
      removedRef.current = true
      /*
        Mesuré depuis le début de la navigation, pas depuis le montage du
        composant : c'est l'attente réelle du visiteur, téléchargement du bundle
        compris. `outcome` distingue une scène vraiment prête d'un filet de
        sécurité qui a expiré — deux issues que la seule durée confondrait.
      */
      track('boot_complete', { ms: Math.round(performance.now()), outcome })
      /*
        Le seul endroit du projet qui sache que la scène est visible, d'où ce
        signal posé ici plutôt qu'une seconde lecture du démarrage ailleurs.
        Il n'ouvre rien à lui seul : le bandeau de consentement s'en sert pour
        ne pas paraître devant l'écran de chargement, et ne paraît de toute
        façon que si le visiteur n'a jamais répondu.

        Émis aussi quand `outcome` vaut `timeout` : le filet de sécurité efface
        l'écran, donc le visiteur voit bien quelque chose, et un chargement qui
        n'a pas abouti n'est pas une raison de ne plus jamais demander.
      */
      useConsentStore.getState().markReady()
      const el = document.getElementById('boot')
      if (!el) return
      el.classList.add('boot--done')
      window.setTimeout(() => el.remove(), 600)
    }

    // Un onglet en arrière-plan ne rend aucune image : le filet ne compte que le
    // temps passé devant l'écran, sinon chaque lien ouvert « pour plus tard »
    // passerait pour un chargement raté.
    let safety: number | undefined
    const armSafety = () => {
      window.clearTimeout(safety)
      if (!document.hidden) safety = window.setTimeout(() => dismiss('timeout'), SAFETY_MS)
    }
    armSafety()
    document.addEventListener('visibilitychange', armSafety)

    let minTimer: number | undefined
    if (painted) {
      const remaining = MIN_VISIBLE_MS - (performance.now() - mountedAtRef.current)
      minTimer = window.setTimeout(() => dismiss('ready'), Math.max(0, remaining))
    }

    return () => {
      window.clearTimeout(safety)
      document.removeEventListener('visibilitychange', armSafety)
      if (minTimer !== undefined) window.clearTimeout(minTimer)
    }
  }, [painted])

  return null
}
