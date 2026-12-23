import type { WorldShape } from '../config/worldShape'
import { bakeWorld, type WorldBake } from './bake'

/**
 * Cuit les images d'un monde sans bloquer la page.
 *
 * Elles demandent plus de cent mille évaluations du relief, et aucune n'est
 * nécessaire à la première image : l'écume et la minimap les reçoivent quand
 * elles sont prêtes. Sur un téléphone, c'étaient quatre secondes d'attente.
 */

const cache = new Map<string, Promise<WorldBake>>()

function bakeInWorker(shape: WorldShape): Promise<WorldBake> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<WorldBake>) => {
      resolve(data)
      worker.terminate()
    }
    worker.onerror = (event) => {
      reject(new Error(event.message))
      worker.terminate()
    }
    worker.postMessage(shape.id)
  })
}

export function bakedWorld(shape: WorldShape): Promise<WorldBake> {
  let baked = cache.get(shape.id)
  if (!baked) {
    // Fil de calcul absent ou refusé : même résultat, sur le fil principal.
    baked = bakeInWorker(shape).catch(() => bakeWorld(shape))
    cache.set(shape.id, baked)
  }
  return baked
}
