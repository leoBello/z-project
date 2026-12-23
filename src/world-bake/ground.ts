import { Color, PlaneGeometry } from 'three'
import { BIOMES, SNOW_COLOR, WET_SAND } from '../config/biomes'
import { smoothstep } from '../config/world'
import type { WorldShape } from '../config/worldShape'

/**
 * Grille de hauteurs, calculée une seule fois et partagée par le mesh visuel
 * et le collider physique. C'est le point clé : les deux lisent exactement le
 * même tableau, ils ne peuvent donc pas diverger.
 *
 * Indexation : `heights[ix + iz * points]`, avec
 * `x = -half + ix * cell` et `z = -half + iz * cell`.
 *
 * Les cotes viennent de la `WorldShape` et non plus d'un module : deux mondes du
 * jeu sont des champs de hauteurs, le continent et l'Outremonde, et ils n'ont
 * pas la même origine ni forcément la même maille.
 */
function buildHeights(shape: WorldShape, points: number, cell: number) {
  const heights = new Float32Array(points * points)
  for (let iz = 0; iz < points; iz++) {
    const z = -shape.half + iz * cell
    for (let ix = 0; ix < points; ix++) {
      const x = -shape.half + ix * cell
      heights[ix + iz * points] = shape.height(x, z)
    }
  }
  return heights
}

/**
 * Teintes du sol, converties une fois pour toutes.
 *
 * `Color.set('#…')` analyse la chaîne et la convertit en linéaire à chaque
 * appel. Dans la boucle des sommets, cela faisait neuf analyses pour 26 000
 * points, soit la moitié du temps de construction du terrain.
 */
const GROUND = {
  jungle: new Color(BIOMES.jungle.ground),
  meadow: new Color(BIOMES.meadow.ground),
  badlands: new Color(BIOMES.badlands.ground),
  island: new Color(BIOMES.island.ground),
  rock: new Color(BIOMES.mountain.rock),
  mountain: new Color(BIOMES.mountain.ground),
  snow: new Color(SNOW_COLOR),
  beach: new Color(BIOMES.beach.ground),
  wetSand: new Color(WET_SAND),
  shallows: new Color(BIOMES.shallows.ground),
}

/**
 * Couleur du sol en un point.
 *
 * Volontairement construite par fondus successifs plutôt qu'en lisant le biome
 * classé : une couleur par biome donnerait des frontières nettes et un aspect
 * de carte politique. Ici chaque critère (altitude, pente, région, île) apporte
 * un fondu, et les transitions sont continues.
 */
function terrainColor(
  shape: WorldShape,
  target: Color,
  x: number,
  z: number,
  height: number,
  slope: number,
) {
  // 1. Terres intermédiaires : jungle → prairie → arides, mélangées en douceur.
  const region = shape.region(x, z)
  target.copy(GROUND.jungle)
  target.lerp(GROUND.meadow, smoothstep(0.34, 0.5, region))
  target.lerp(GROUND.badlands, smoothstep(0.58, 0.74, region))

  // 2. Île : sable tropical, indépendant de la région.
  const island = shape.islandMask(x, z)
  if (island > 0) target.lerp(GROUND.island, smoothstep(0.2, 0.6, island))

  // 3. Roche sur les pentes fortes : c'est ce qui fait lire les falaises.
  target.lerp(GROUND.rock, smoothstep(0.45, 0.95, slope) * 0.85)

  // 4. Altitude : montagne puis neige.
  target.lerp(
    GROUND.mountain,
    smoothstep(shape.mountainLevel - 2.5, shape.mountainLevel + 1.5, height),
  )
  target.lerp(
    GROUND.snow,
    smoothstep(shape.snowLevel - 1.5, shape.snowLevel + 1.5, height),
  )

  // 5. Plage, puis sable mouillé juste avant la ligne d'eau, puis fond marin.
  target.lerp(GROUND.beach, 1 - smoothstep(0.4, 2.4, height))
  target.lerp(GROUND.wetSand, 1 - smoothstep(-0.1, 0.55, height))
  target.lerp(GROUND.shallows, 1 - smoothstep(-0.9, -0.05, height))
}

export interface Ground {
  /** Attributs du maillage visuel, dans le repère du plan couché. */
  position: Float32Array<ArrayBuffer>
  normal: Float32Array<ArrayBuffer>
  color: Float32Array<ArrayBuffer>
  index: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>
  /** Les mêmes hauteurs, rangées comme Rapier les attend. */
  colliderHeights: Float32Array<ArrayBuffer>
}

export function bakeGround(shape: WorldShape): Ground {
  const points = shape.grid + 1
  const cell = shape.size / shape.grid
  const heights = buildHeights(shape, points, cell)

  // Le plan est tourné de -90° sur X : le z local devient le y monde, et le
  // sommet d'indice (ix, iy) tombe exactement sur la case (ix, iy) de la grille.
  const geometry = new PlaneGeometry(shape.size, shape.size, shape.grid, shape.grid)
  const position = geometry.attributes.position
  const colors = new Float32Array(position.count * 3)

  const color = new Color()

  for (let iz = 0; iz < points; iz++) {
    for (let ix = 0; ix < points; ix++) {
      const index = ix + iz * points
      const height = heights[index]
      position.setZ(index, height)

      // Pente par différences finies sur la grille déjà calculée : bien moins
      // cher que de ré-échantillonner le bruit quatre fois par sommet.
      const left = heights[Math.max(ix - 1, 0) + iz * points]
      const right = heights[Math.min(ix + 1, points - 1) + iz * points]
      const up = heights[ix + Math.max(iz - 1, 0) * points]
      const down = heights[ix + Math.min(iz + 1, points - 1) * points]
      const slope = Math.hypot(right - left, down - up) / (2 * cell)

      terrainColor(
        shape,
        color,
        -shape.half + ix * cell,
        -shape.half + iz * cell,
        height,
        slope,
      )
      colors[index * 3] = color.r
      colors[index * 3 + 1] = color.g
      colors[index * 3 + 2] = color.b
    }
  }

  geometry.computeVertexNormals()

  /**
   * Rapier range le heightfield en **colonnes** : l'indice est
   * `ligne + colonne * (nrows + 1)`, la ligne parcourt Z et la colonne X.
   * Notre grille est rangée par lignes — d'où la transposition.
   */
  const colliderHeights = new Float32Array(points * points)
  for (let iz = 0; iz < points; iz++) {
    for (let ix = 0; ix < points; ix++) {
      colliderHeights[iz + ix * points] = heights[ix + iz * points]
    }
  }

  return {
    position: position.array as Float32Array<ArrayBuffer>,
    normal: geometry.attributes.normal.array as Float32Array<ArrayBuffer>,
    color: colors,
    index: geometry.index!.array as Uint16Array<ArrayBuffer>,
    colliderHeights,
  }
}
