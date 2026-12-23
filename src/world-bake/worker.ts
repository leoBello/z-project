import { BEYOND_SHAPE } from '../config/beyond'
import { CONTINENT_SHAPE } from '../config/continentShape'
import { bakeWorld, type WorldBake } from './bake'

/**
 * Le fil de calcul. Une forme contient des fonctions, qu'un message ne sait pas
 * transporter : on reçoit donc son nom, et on la retrouve ici.
 */
const SHAPES = { continent: CONTINENT_SHAPE, beyond: BEYOND_SHAPE }

export type BakeRequest = keyof typeof SHAPES

const scope = self as unknown as {
  onmessage: (event: MessageEvent<BakeRequest>) => void
  postMessage: (message: WorldBake, transfer: Transferable[]) => void
}

scope.onmessage = ({ data }) => {
  const baked = bakeWorld(SHAPES[data])
  scope.postMessage(baked, [baked.shore.buffer, baked.map.buffer])
}
