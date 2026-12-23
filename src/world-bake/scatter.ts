import { Color, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { BIOMES } from '../config/biomes'
import { seededRandom } from '../config/world'
import type { WorldShape } from '../config/worldShape'

/**
 * Le semis d'un monde, prêt à être donné au GPU et à la physique.
 *
 * Fonctions pures : elles tournent dans le fil de calcul au démarrage, et sur
 * le fil principal pour les autres mondes et les changements de densité.
 */

/** Une instance posée sur la carte. */
interface ScatterItem {
  position: [number, number, number]
  rotation: [number, number, number]
  scale: [number, number, number]
  color: string
}

/** Familles de props semées sur la carte. */
export type PropKind =
  | 'trunk'
  | 'canopy'
  | 'palmTrunk'
  | 'palmCrown'
  | 'bush'
  | 'rock'
  | 'grass'
  | 'flower'
  | 'deadTrunk'

/** Points candidats tirés sur la carte. Beaucoup sont rejetés (mer, falaises). */
const SAMPLE_COUNT = 14000
/** Pente au-delà de laquelle plus rien ne pousse : c'est une falaise. */
const MAX_SLOPE = 0.85
/** Au-delà de cette échelle, un rocher devient un obstacle physique. */
const ROCK_COLLIDER_SCALE = 1.25

/** Teintes des fleurs de prairie. */
const FLOWER_COLORS = ['#fbf6e6', '#f4c6d9', '#f7e17c', '#dfe9ff', '#f6b28a']

type Buckets = Record<PropKind, ScatterItem[]>

/**
 * Sème la végétation sur toute la carte.
 *
 * Un seul tirage uniforme, filtré ensuite : rien sous l'eau, rien sur une
 * falaise, pas de gros props près du point d'apparition. Le biome du point
 * décide de ce qui pousse. Le générateur est initialisé par une graine fixe —
 * sans ça la carte se redessinerait à chaque rechargement.
 */
function generateScatter(shape: WorldShape, density: number): Buckets {
  const buckets: Buckets = {
    trunk: [],
    canopy: [],
    palmTrunk: [],
    palmCrown: [],
    bush: [],
    rock: [],
    grass: [],
    flower: [],
    deadTrunk: [],
  }

  const random = seededRandom(shape.scatterSeed)
  const pick = (list: string[]) => list[Math.floor(random() * list.length)]
  const margin = shape.half - 3

  // La densité rogne le **nombre de tirages**, pas le résultat d'un tirage
  // complet : la graine étant fixe, les points conservés en qualité réduite
  // sont exactement les premiers de ceux de la qualité haute. Un massif ne se
  // redessine donc pas ailleurs quand on change de réglage, il s'éclaircit.
  const samples = Math.round(SAMPLE_COUNT * density)
  for (let i = 0; i < samples; i++) {
    const x = (random() * 2 - 1) * margin
    const z = (random() * 2 - 1) * margin
    const roll = random()
    const spin = random() * Math.PI * 2
    const size = 0.75 + random() * 0.6

    const height = shape.height(x, z)
    // Rien ne pousse dans l'eau ni sur une paroi.
    if (height < shape.waterLevel + 0.05) continue
    if (shape.slope(x, z) > MAX_SLOPE) continue
    /*
      Les zones dallées du monde : parvis de monuments et dessous de pont sur le
      continent, sanctuaire et arène sur l'Outremonde.

      Le test de pente ne les aurait jamais rejetées — une terrasse est plate par
      construction — et des buissons auraient poussé jusque sous les colonnes. Le
      semis, lui, n'a pas à savoir ce qu'il évite : il demande « puis-je planter
      ici ? », et le monde répond.
    */
    if (shape.blocked(x, z)) continue

    const biome = shape.biome(x, z, height)
    const style = BIOMES[biome]
    const tilt = (random() - 0.5) * 0.12
    const allowLarge =
      Math.hypot(x - shape.clearing.x, z - shape.clearing.z) > shape.clearing.radius

    const at = (lift = 0): [number, number, number] => [x, height + lift, z]

    const addTree = (trunkScale: number, canopyScale: number, canopyLift: number) => {
      buckets.trunk.push({
        position: at(),
        rotation: [tilt, spin, 0],
        scale: [trunkScale, trunkScale, trunkScale],
        color: style.trunk,
      })
      buckets.canopy.push({
        position: at(canopyLift * trunkScale),
        rotation: [tilt, spin, random() * 0.4],
        scale: [canopyScale, canopyScale * 0.9, canopyScale],
        color: pick(style.foliage),
      })
    }

    const addPalm = () => {
      const scale = size * (1 + random() * 0.35)
      const lean = (random() - 0.5) * 0.28
      buckets.palmTrunk.push({
        position: at(),
        rotation: [lean, spin, lean * 0.6],
        scale: [scale, scale, scale],
        color: style.trunk,
      })
      buckets.palmCrown.push({
        position: at(2.85 * scale),
        rotation: [lean, spin, lean * 0.6],
        scale: [scale, scale, scale],
        color: pick(style.foliage),
      })
    }

    const addRock = (factor: number) =>
      buckets.rock.push({
        position: at(),
        rotation: [tilt, spin, tilt],
        scale: [size * factor, size * factor * 0.85, size * factor],
        color: style.rock,
      })

    const addGrass = (factor: number) =>
      buckets.grass.push({
        position: at(),
        rotation: [0, spin, 0],
        scale: [size * factor, size * factor * (0.9 + random() * 0.6), size * factor],
        color: pick(style.grass),
      })

    const addBush = (factor: number) =>
      buckets.bush.push({
        position: at(),
        rotation: [0, spin, 0],
        scale: [size * factor, size * factor * 0.8, size * factor],
        color: pick(style.foliage),
      })

    switch (biome) {
      case 'beach':
        // Plage : très clairsemée, c'est ce qui la fait lire comme une plage.
        if (roll < 0.05 && allowLarge) addPalm()
        else if (roll < 0.13) addRock(0.8)
        else if (roll < 0.38) addGrass(0.9)
        break

      case 'island':
        if (roll < 0.16 && allowLarge) addPalm()
        else if (roll < 0.28) addBush(0.9)
        else if (roll < 0.34) addRock(0.9)
        else if (roll < 0.7) addGrass(1.1)
        break

      case 'jungle':
        // Jungle : dense, hauts fûts, feuillage large et sombre.
        if (roll < 0.24 && allowLarge) addTree(size * 1.7, size * 1.5, 1.9)
        else if (roll < 0.55) addBush(1.25)
        else addGrass(1.35)
        break

      case 'meadow':
        if (roll < 0.12 && allowLarge) addTree(size * 1.25, size * 1.35, 1.75)
        else if (roll < 0.28 && allowLarge) addBush(1)
        else if (roll < 0.36 && allowLarge) addRock(1)
        else if (roll < 0.52)
          buckets.flower.push({
            position: at(),
            rotation: [0, spin, 0],
            scale: [size, size * (0.9 + random() * 0.5), size],
            color: FLOWER_COLORS[Math.floor(random() * FLOWER_COLORS.length)],
          })
        else addGrass(1.3)
        break

      case 'badlands':
        if (roll < 0.05 && allowLarge)
          buckets.deadTrunk.push({
            position: at(),
            rotation: [tilt * 2, spin, tilt * 2],
            scale: [size * 1.1, size * 1.1, size * 1.1],
            color: style.trunk,
          })
        else if (roll < 0.16 && allowLarge) addBush(0.8)
        else if (roll < 0.52 && allowLarge) addRock(1 + random() * 0.8)
        else addGrass(1)
        break

      case 'mountain':
        // Montagne : de la roche, et plus rien qui pousse au-dessus de la neige.
        if (roll < 0.4) addRock(1.1 + random() * 1.1)
        else if (roll < 0.48 && height < shape.snowLevel - 2)
          buckets.deadTrunk.push({
            position: at(),
            rotation: [tilt * 2, spin, tilt * 2],
            scale: [size, size, size],
            color: style.trunk,
          })
        else if (roll < 0.6 && height < shape.snowLevel - 2) addGrass(0.8)
        break

      default:
        break
    }
  }

  return buckets
}

/** Une famille de props : une matrice et une teinte par instance. */
export interface ScatterBatch {
  count: number
  matrices: Float32Array<ArrayBuffer>
  colors: Float32Array<ArrayBuffer>
}

export interface Scatter {
  batches: Record<PropKind, ScatterBatch>
  /** Troncs, cinq nombres chacun : demi-hauteur, rayon, puis le centre. */
  cylinders: Float32Array<ArrayBuffer>
  /** Gros rochers, quatre nombres chacun : rayon, puis le centre. */
  balls: Float32Array<ArrayBuffer>
}

function pack(items: ScatterItem[]): ScatterBatch {
  const matrices = new Float32Array(items.length * 16)
  const colors = new Float32Array(items.length * 3)

  const matrix = new Matrix4()
  const quaternion = new Quaternion()
  const euler = new Euler()
  const position = new Vector3()
  const scale = new Vector3()
  const color = new Color()

  items.forEach((item, index) => {
    quaternion.setFromEuler(euler.set(...item.rotation))
    matrix.compose(position.set(...item.position), quaternion, scale.set(...item.scale))
    matrix.toArray(matrices, index * 16)
    color.set(item.color).toArray(colors, index * 3)
  })

  return { count: items.length, matrices, colors }
}

export function bakeScatter(shape: WorldShape, density: number): Scatter {
  const buckets = generateScatter(shape, density)

  const cylinders = [...buckets.trunk, ...buckets.palmTrunk, ...buckets.deadTrunk].flatMap(
    ({ position, scale }) => {
      const halfHeight = scale[1] * 0.9
      return [halfHeight, 0.3 * scale[0], position[0], position[1] + halfHeight, position[2]]
    },
  )
  const balls = buckets.rock
    .filter(({ scale }) => scale[0] >= ROCK_COLLIDER_SCALE)
    .flatMap(({ position, scale }) => [
      0.55 * scale[0],
      position[0],
      position[1] + 0.3 * scale[1],
      position[2],
    ])

  const batches = Object.fromEntries(
    Object.entries(buckets).map(([kind, items]) => [kind, pack(items)]),
  ) as Record<PropKind, ScatterBatch>

  return {
    batches,
    cylinders: new Float32Array(cylinders),
    balls: new Float32Array(balls),
  }
}
