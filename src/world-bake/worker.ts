import { BEYOND_SHAPE } from '../config/beyond'
import { CONTINENT_SHAPE } from '../config/continentShape'
import { bakeWorld, type WorldBake } from './bake'
import { bakeGround } from './ground'
import { bakeScatter } from './scatter'
import type { SceneBake, SceneRequest } from './scene'

/**
 * Le fil de calcul. Une forme contient des fonctions, qu'un message ne sait pas
 * transporter : on reçoit donc son nom, et on la retrouve ici.
 *
 * Deux demandes : les images d'un monde (son nom seul), ou son sol et son semis.
 */
const SHAPES = { continent: CONTINENT_SHAPE, beyond: BEYOND_SHAPE }

type ShapeId = keyof typeof SHAPES

const scope = self as unknown as {
  onmessage: (event: MessageEvent<ShapeId | SceneRequest>) => void
  postMessage: (message: WorldBake | SceneBake, transfer: Transferable[]) => void
}

scope.onmessage = ({ data }) => {
  if (typeof data === 'string') {
    const baked = bakeWorld(SHAPES[data])
    scope.postMessage(baked, [baked.shore.buffer, baked.map.buffer])
    return
  }

  const shape = SHAPES[data.scene as ShapeId]
  const ground = bakeGround(shape)
  const scatter = bakeScatter(shape, data.density)
  scope.postMessage({ ground, scatter }, [
    ...Object.values(ground).map((array) => array.buffer),
    ...Object.values(scatter.batches).flatMap(({ matrices, colors }) => [
      matrices.buffer,
      colors.buffer,
    ]),
    scatter.cylinders.buffer,
    scatter.balls.buffer,
  ])
}
