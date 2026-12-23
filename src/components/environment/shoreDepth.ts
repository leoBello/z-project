import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  RedFormat,
  UnsignedByteType,
} from 'three'
import type { WorldShape } from '../../config/worldShape'
import { bakedWorld } from '../../world-bake'
import { SHORE_RESOLUTION } from '../../world-bake/bake'

/**
 * Carte de profondeur d'eau, échantillonnée depuis `sampleHeight`.
 *
 * L'écume du rivage doit savoir, pour chaque pixel de la mer, à quelle distance
 * du bord il se trouve. Le shader n'a pas accès au bruit qui génère le relief —
 * c'est une fonction JavaScript. La solution qui **ne crée pas de seconde
 * source de vérité** est de cuire le relief une fois au démarrage, depuis
 * `sampleHeight` lui-même : la ligne de rivage de l'écume est alors, par
 * construction, celle du mesh, du collider et de la minimap.
 *
 * L'alternative aurait été de lire le tampon de profondeur pour comparer la
 * surface au fond, comme le font les moteurs. Elle coûte une passe de rendu
 * supplémentaire et un `depthTexture` — cher pour une frange de deux unités de
 * large sur une scène qui tient déjà son budget.
 *
 * La cuisson se fait hors du fil principal, voir `world-bake/`.
 */

/**
 * Une texture par monde, et non une seule.
 *
 * Deux cartes du jeu ont une mer — le continent et l'Outremonde — et leurs
 * lignes de rivage n'ont évidemment rien à voir. Une variable unique aurait
 * servi la carte d'écume du premier monde visité au second, c'est-à-dire de la
 * mousse au large et pas une goutte contre la côte.
 */
const textures = new Map<string, DataTexture>()

/**
 * Donne la texture de ce monde, la même à chaque appel.
 *
 * Elle est d'abord « large partout », donc sans écume, et se remplit quand la
 * cuisson aboutit : en pratique, avant la fin de l'écran de chargement.
 */
export function shoreDepthTexture(shape: WorldShape) {
  const cached = textures.get(shape.id)
  if (cached) return cached

  const data = new Uint8Array(SHORE_RESOLUTION * SHORE_RESOLUTION).fill(255)
  const texture = new DataTexture(
    data,
    SHORE_RESOLUTION,
    SHORE_RESOLUTION,
    RedFormat,
    UnsignedByteType,
  )
  void bakedWorld(shape).then(({ shore }) => {
    data.set(shore)
    texture.needsUpdate = true
  })
  // Filtrage linéaire : sans lui, la frange d'écume prendrait l'escalier des
  // texels, très visible sur une ligne de rivage presque parallèle aux axes.
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.wrapS = ClampToEdgeWrapping
  texture.wrapT = ClampToEdgeWrapping
  texture.needsUpdate = true
  textures.set(shape.id, texture)
  return texture
}
