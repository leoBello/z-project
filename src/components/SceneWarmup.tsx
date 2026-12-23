import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { WebGLRenderTarget } from 'three'
import { useBootStore } from '../store/useBootStore'
import { useQualityStore } from '../store/useQualityStore'

/** Au-delà, on lance le jeu quand même : mieux vaut un à-coup qu'une attente sans fin. */
const COMPILE_TIMEOUT_MS = 12_000

/** Images à rendre avant de considérer le monde affiché. */
const FRAMES_BEFORE_PAINTED = 3

/**
 * Compile les programmes graphiques de la scène **avant** la première image.
 *
 * Sans cela, three les compile au premier usage, l'un après l'autre et page
 * figée : 5,6 s mesurées sur un PC portable, une quinzaine sur un téléphone
 * simulé. L'écran de chargement s'étant déjà effacé, le visiteur attendait
 * devant un monde vide. `compileAsync` les lance tous d'un coup, le pilote les
 * traite en parallèle et la page reste vivante.
 *
 * À poser **en dernier dans le `<Suspense>` de la scène** : son effet ne part
 * alors qu'une fois la physique chargée et tout le décor monté.
 */
export function SceneWarmup() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  const frames = useRef(0)

  useEffect(() => {
    let done = false
    // Une image à blanc avant de lancer la boucle : elle envoie géométries,
    // textures et ombres au GPU, ce qui prend plus d'une seconde sur un
    // téléphone. Rendue par la boucle, elle compterait comme du temps de jeu,
    // et la physique le rattraperait d'un coup, trente pas à la suite.
    const start = () => {
      if (done) return
      done = true
      try {
        render(() => gl.render(scene, camera))
      } catch (error) {
        // Un échauffement raté ne doit pas empêcher le jeu de partir.
        console.warn(error)
      }
      offscreen?.dispose()
      useBootStore.getState().advance('warm')
    }
    const timeout = window.setTimeout(start, COMPILE_TIMEOUT_MS)

    // Un programme dépend de la cible du rendu : vers l'écran, il convertit les
    // couleurs ; vers le tampon du post-traitement, non. Compiler pour la
    // mauvaise cible reviendrait à tout recompiler à la première image.
    const offscreen = useQualityStore.getState().settings.postProcessing
      ? new WebGLRenderTarget(1, 1)
      : null
    const render = (draw: () => void) => {
      const previous = gl.getRenderTarget()
      gl.setRenderTarget(offscreen)
      try {
        draw()
      } finally {
        gl.setRenderTarget(previous)
      }
    }
    try {
      render(() => void gl.compileAsync(scene, camera).then(start, start))
    } catch {
      start()
    }

    return () => {
      done = true
      offscreen?.dispose()
      window.clearTimeout(timeout)
    }
  }, [gl, scene, camera])

  useFrame(() => {
    if (frames.current > FRAMES_BEFORE_PAINTED) return
    frames.current += 1
    if (frames.current > FRAMES_BEFORE_PAINTED) useBootStore.getState().advance('painted')
  })

  return null
}
