import type { WorldShape } from '../config/worldShape'
import { useQualityStore } from '../store/useQualityStore'
import { bakeGround, type Ground } from './ground'
import { bakeScatter, type Scatter } from './scatter'

/**
 * Le sol et le semis de chaque monde, gardés une fois construits.
 *
 * Ceux du continent sont demandés au fil de calcul dès l'arrivée du code, et se
 * construisent pendant que la page monte le reste. La scène les attend une
 * seule fois, au démarrage (voir `ContinentGate`). Ensuite, tout se lit sans
 * attendre : suspendre une scène déjà montée détacherait le joueur.
 */

export interface SceneRequest {
  scene: WorldShape['id']
  density: number
}

export interface SceneBake {
  ground: Ground
  scatter: Scatter
}

const grounds = new Map<string, Ground>()
const scatters = new Map<string, Scatter>()

const scatterKey = (id: string, density: number) => `${id}:${density}`

function cached<T>(cache: Map<string, T>, key: string, bake: () => T): T {
  let value = cache.get(key)
  if (!value) {
    value = bake()
    cache.set(key, value)
  }
  return value
}

export const groundOf = (shape: WorldShape) =>
  cached(grounds, shape.id, () => bakeGround(shape))

export const scatterOf = (shape: WorldShape, density: number) =>
  cached(scatters, scatterKey(shape.id, density), () => bakeScatter(shape, density))

/** Au-delà, on n'attend plus le fil de calcul : son code a pu se perdre en route. */
const BAKE_TIMEOUT_MS = 8_000

/**
 * Aboutit toujours. Fil de calcul refusé, en panne ou muet : rien n'est rangé, et
 * `groundOf` comme `scatterOf` construiront sur le fil principal.
 */
function bakeContinent(): Promise<void> {
  const request: SceneRequest = {
    scene: 'continent',
    density: useQualityStore.getState().settings.vegetationDensity,
  }
  return new Promise((resolve) => {
    try {
      const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
      const finish = () => {
        clearTimeout(timeout)
        worker.terminate()
        resolve()
      }
      const timeout = setTimeout(finish, BAKE_TIMEOUT_MS)
      worker.onmessage = ({ data }: MessageEvent<SceneBake>) => {
        grounds.set(request.scene, data.ground)
        scatters.set(scatterKey(request.scene, request.density), data.scatter)
        finish()
      }
      worker.onerror = finish
      worker.postMessage(request)
    } catch {
      resolve()
    }
  })
}

export const continentBaked = bakeContinent()
