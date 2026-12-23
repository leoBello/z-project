import { create } from 'zustand'

/**
 * Étapes du démarrage, dans l'ordre où elles arrivent.
 *
 *  - `loading` : la scène se construit et ses programmes graphiques compilent.
 *    La boucle de rendu est à l'arrêt : la première image les attendrait un par
 *    un, page figée ;
 *  - `warm` : tout est compilé, la boucle peut partir ;
 *  - `painted` : le monde est réellement à l'écran. C'est ce signal, et aucun
 *    autre, qui efface l'écran de chargement.
 */
export type BootStage = 'loading' | 'warm' | 'painted'

const ORDER: readonly BootStage[] = ['loading', 'warm', 'painted']

interface BootState {
  stage: BootStage
  /** Avance vers une étape. Un retour en arrière est ignoré. */
  advance: (stage: BootStage) => void
}

export const useBootStore = create<BootState>((set, get) => ({
  stage: 'loading',
  advance: (stage) => {
    if (ORDER.indexOf(stage) > ORDER.indexOf(get().stage)) set({ stage })
  },
}))
