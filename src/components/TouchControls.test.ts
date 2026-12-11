import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useConsentStore } from '../store/useConsentStore'
import { useGameStore } from '../store/useGameStore'
import { TouchControls } from './TouchControls'

vi.mock('../config/device', () => ({ useIsTouchDevice: () => true }))

/**
 * Sur tablette, le bandeau de cookies et la bulle du joystick se posent au même
 * endroit : le bandeau recouvrait la moitié du texte de la bulle.
 */

let root: Root
let host: HTMLElement

beforeEach(() => {
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  useGameStore.setState({ phase: 'playing' })
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  useConsentStore.setState({ choice: null, reopened: false })
})

const hint = () => host.querySelector('.touch-hint--joystick')

it('attend la réponse au bandeau de cookies pour montrer la bulle du joystick', () => {
  useConsentStore.setState({ choice: null })
  act(() => root.render(createElement(TouchControls)))
  expect(hint()).toBeNull()

  act(() => useConsentStore.setState({ choice: 'denied' }))
  expect(hint()).not.toBeNull()
})
