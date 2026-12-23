import { BIOMES, MINIMAP_WATER } from '../config/biomes'
import type { WorldShape } from '../config/worldShape'
import type { BiomeId } from '../types/game'

/**
 * Les deux images cuites depuis le relief : la profondeur du rivage et le fond
 * de la minimap.
 *
 * Des fonctions pures, sans canvas ni three : elles tournent dans un fil de
 * calcul à part (`worker.ts`), et sur le fil principal quand il est refusé.
 */

/** Résolution du fond de carte, en pixels. Indépendante de la taille affichée. */
export const MAP_RESOLUTION = 220

/** Côté de la texture de rivage. 256 sur 200 unités : ~0,8 unité par texel. */
export const SHORE_RESOLUTION = 256

/**
 * Profondeur, en unités monde, au-delà de laquelle il n'y a plus d'écume.
 *
 * C'est elle qui fixe la largeur de la frange : le haut-fond guéable qui mène à
 * l'île descend lentement, une valeur trop grande y noierait tout le passage
 * sous la mousse.
 */
const FOAM_DEPTH = 1.5

export interface WorldBake {
  /** Un octet par texel : 0 au ras du sable, 255 au large. */
  shore: Uint8Array<ArrayBuffer>
  /** RVBA, prêt pour `putImageData`. */
  map: Uint8ClampedArray<ArrayBuffer>
}

function bakeShore(shape: WorldShape) {
  const data = new Uint8Array(SHORE_RESOLUTION * SHORE_RESOLUTION)
  for (let row = 0; row < SHORE_RESOLUTION; row++) {
    // Le texel est indexé par la **position monde**, pas par l'UV du plan : le
    // shader retrouve donc sa coordonnée sans avoir à raisonner sur la rotation
    // de -90° qui couche le plan d'eau.
    const z = ((row + 0.5) / SHORE_RESOLUTION - 0.5) * shape.size
    for (let column = 0; column < SHORE_RESOLUTION; column++) {
      const x = ((column + 0.5) / SHORE_RESOLUTION - 0.5) * shape.size
      const depth = shape.waterLevel - shape.height(x, z)
      const normalized = Math.min(Math.max(depth / FOAM_DEPTH, 0), 1)
      data[row * SHORE_RESOLUTION + column] = Math.round(normalized * 255)
    }
  }
  return data
}

function bakeMap(shape: WorldShape) {
  const pixels = new Uint8ClampedArray(MAP_RESOLUTION * MAP_RESOLUTION * 4)
  const step = shape.size / MAP_RESOLUTION

  // Palette pré-résolue en RGB : parser une couleur CSS par pixel serait le
  // poste de coût dominant.
  const palette = new Map<BiomeId | 'water', [number, number, number]>()
  const toRgb = (hex: string): [number, number, number] => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]
  for (const biome of Object.values(BIOMES)) palette.set(biome.id, toRgb(biome.minimap))
  palette.set('water', toRgb(MINIMAP_WATER))

  // Le relief est échantillonné une fois par point, avec une rangée et une
  // colonne de plus : l'ombrage compare chaque pixel à ses voisins de droite et
  // du bas, qui sont déjà dans la grille. Les redemander triplait le travail.
  const points = MAP_RESOLUTION + 1
  const heights = new Float64Array(points * points)
  for (let iz = 0; iz < points; iz++) {
    for (let ix = 0; ix < points; ix++) {
      heights[iz * points + ix] = shape.height(-shape.half + ix * step, -shape.half + iz * step)
    }
  }

  for (let py = 0; py < MAP_RESOLUTION; py++) {
    // Le nord de la carte est le -Z du monde : py croît donc avec z.
    const z = -shape.half + py * step
    for (let px = 0; px < MAP_RESOLUTION; px++) {
      const x = -shape.half + px * step
      const height = heights[py * points + px]

      let rgb: [number, number, number]
      let shade = 1

      if (height < shape.waterLevel) {
        rgb = palette.get('water')!
        // L'eau s'éclaircit fortement en faible profondeur : c'est ce qui rend
        // le haut-fond vers l'île lisible d'un coup d'œil, donc franchissable.
        const depth = Math.min(1, height / shape.maxDepth)
        shade = 0.62 + 0.85 * (1 - depth) ** 1.4
      } else {
        rgb = palette.get(shape.biome(x, z, height))!
        // Ombrage de relief : lumière venue du nord-ouest, comme sur une carte
        // topographique. C'est ce qui fait apparaître la montagne.
        const dx = heights[py * points + px + 1] - height
        const dz = heights[(py + 1) * points + px] - height
        shade = Math.max(0.55, Math.min(1.35, 1 + (dx + dz) * 0.5))
      }

      const index = (py * MAP_RESOLUTION + px) * 4
      pixels[index] = Math.min(255, rgb[0] * shade)
      pixels[index + 1] = Math.min(255, rgb[1] * shade)
      pixels[index + 2] = Math.min(255, rgb[2] * shade)
      pixels[index + 3] = 255
    }
  }
  return pixels
}

export function bakeWorld(shape: WorldShape): WorldBake {
  return { shore: bakeShore(shape), map: bakeMap(shape) }
}
