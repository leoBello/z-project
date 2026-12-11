import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { CAMERA } from '../config/gameplay'
import { useIsTouchDevice } from '../config/device'
import { cameraView } from '../state/cameraView'
import { playerTransform } from '../state/playerTransform'
import { sampleShake } from '../state/cameraShake'
import { useGameStore } from '../store/useGameStore'

/** Les deux cadrages : celui du jeu, et celui du combat de boss. */
const FREE_OFFSET = new Vector3(...CAMERA.offset)
const ARENA_OFFSET = new Vector3(...CAMERA.arena.offset)
/**
 * Décalage courant, interpolé entre les deux.
 *
 * C'est le **décalage** qu'on lisse, et pas la position finale, parce que la
 * position finale suit déjà le joueur : y mélanger un second lissage ferait
 * dépendre la vitesse du changement de cadrage de la vitesse de course. On veut
 * l'inverse — l'arène se referme au même rythme qu'on marche ou qu'on soit à
 * l'arrêt.
 */
const offset = new Vector3().copy(FREE_OFFSET)
const desiredPosition = new Vector3()
const desiredTarget = new Vector3()
const shakeOffset = new Vector3()

/**
 * Caméra troisième personne.
 *
 * Elle garde une orientation monde fixe (vue 3/4 façon Zelda) et se contente de
 * suivre le joueur avec un lissage exponentiel. Le lissage utilise
 * `1 - exp(-lambda * dt)` plutôt qu'un lerp à coefficient constant : le
 * résultat est identique quel que soit le framerate.
 */
export function CameraRig() {
  const camera = useThree((state) => state.camera)
  const isTouch = useIsTouchDevice()
  /** Point visé, lissé lui aussi pour éviter les à-coups de rotation. */
  const lookAt = useRef(new Vector3())
  /** Position lissée, **sans** la secousse. Voir plus bas. */
  const smoothed = useRef(new Vector3())
  const started = useRef(false)

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const t = 1 - Math.exp(-CAMERA.damping * delta)

    /*
      Le passage d'un cadrage à l'autre, et pourquoi il n'y a pas de transition
      à écrire.

      Le rig lisse déjà la position et le point visé à chaque frame, en
      `1 - exp(-lambda * dt)`. Il suffit donc de déplacer la *cible* : le lissage
      existant fait le mouvement, et l'entrée dans l'arène ne se distingue pas
      d'un pas de côté un peu ample.
    */
    /*
      `arenaFight` et non `bossState`, et la nuance a été forcée par Malenia :
      la caméra d'arène vaut pour **tous** les boss, alors que `bossState`
      ne décrit que le gardien de la rotonde — et il vaut déjà `defeated` quand
      on arrive dans le Marais, puisqu'il a fallu le tuer pour y accéder.
    */
    const arena = useGameStore.getState().arenaFight !== null
    offset.lerp(arena ? ARENA_OFFSET : FREE_OFFSET, t)

    desiredPosition.copy(playerTransform.position).add(offset)

    desiredTarget.copy(playerTransform.position)
    // Sur mobile, on vise plus bas : le joueur remonte au centre, au-dessus des
    // contrôles tactiles. Le rig lerpe déjà `desiredTarget` chaque frame, donc
    // le changement de valeur s'applique en douceur, sans transition à coder.
    desiredTarget.y += arena
      ? isTouch
        ? CAMERA.arena.lookAtHeightMobile
        : CAMERA.arena.lookAtHeight
      : isTouch
        ? CAMERA.lookAtHeightMobile
        : CAMERA.lookAtHeight
    // Le lissage travaille sur une position **non secouée**, et la secousse
    // n'est ajoutée qu'ensuite. Lerper depuis la position secouée reviendrait à
    // poursuivre le tremblement : le lissage l'absorberait en partie et en
    // laisserait le reste comme une dérive résiduelle.
    //
    // Premier passage : on se pose directement sur le bon cadrage. Partie d'un
    // point visé nul, la caméra glissait vers le héros pendant les premières
    // images, et sur téléphone il passait d'abord sous la bulle d'aide.
    const first = !started.current
    started.current = true
    smoothed.current.lerp(desiredPosition, first ? 1 : t)
    lookAt.current.lerp(desiredTarget, first ? 1 : t)
    camera.position.copy(smoothed.current)
    // Visée calculée depuis la position non secouée : la caméra tremble en
    // translation sans se réorienter, et c'est le monde qui bouge à l'écran.
    camera.lookAt(lookAt.current)

    sampleShake(shakeOffset)
    camera.position.add(shakeOffset)

    // Publication de la caméra pour le calque de combat 2D.
    //
    // `lookAt` ne met à jour que le quaternion : sans `updateMatrixWorld`, la
    // matrice monde reste celle de la frame précédente et les barres de vie
    // traînent visiblement derrière les ennemis pendant les déplacements.
    //
    // La secousse est ajoutée **avant** cet appel, et ce n'est pas indifférent :
    // publiée sans elle, `cameraView` garderait la position non secouée et les
    // barres de vie se décrocheraient des ennemis pendant toute la secousse.
    camera.updateMatrixWorld()
    cameraView.viewProjection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    )
    cameraView.position.copy(camera.position)
    cameraView.ready = true
  })

  return null
}
