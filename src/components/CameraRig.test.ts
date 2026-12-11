import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { PerspectiveCamera, Vector3 } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import { CAMERA } from '../config/gameplay'
import { playerTransform } from '../state/playerTransform'
import { CameraRig } from './CameraRig'

const rig = vi.hoisted(() => ({
  frame: null as null | ((state: unknown, delta: number) => void),
  camera: null as unknown,
}))
vi.mock('@react-three/fiber', () => ({
  useFrame: (callback: typeof rig.frame) => {
    rig.frame = callback
  },
  useThree: (pick: (state: unknown) => unknown) => pick({ camera: rig.camera }),
}))

afterEach(() => playerTransform.position.set(0, 0, 0))

/**
 * La caméra partait en visant le sol au centre de la carte, puis glissait vers
 * le héros : sur téléphone, il passait d'abord sous la bulle d'aide. Le premier
 * cadrage doit être le bon.
 */
it('vise le héros dès la première image', () => {
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
  const camera = new PerspectiveCamera(CAMERA.fov, 390 / 664)
  camera.position.set(...CAMERA.offset)
  rig.camera = camera
  playerTransform.position.set(4, 1, -3)

  const root = createRoot(document.createElement('div'))
  act(() => root.render(createElement(CameraRig)))
  rig.frame!(null, 1 / 60)

  const aim = new Vector3(4, 1 + CAMERA.lookAtHeight, -3).sub(camera.position).normalize()
  expect(camera.getWorldDirection(new Vector3()).angleTo(aim)).toBeLessThan(1e-3)
  act(() => root.unmount())
})
