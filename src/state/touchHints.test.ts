import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

/**
 * Le bandeau de cookies est le premier élément qu'un visiteur touche sur son
 * téléphone. Répondre au bandeau n'apprend pas à jouer : si ce toucher
 * effaçait les bulles, celle du joystick disparaîtrait avant d'avoir été lue.
 */

let root: Root
let host: HTMLElement

beforeEach(async () => {
  // Le drapeau vit dans le module : chaque test repart d'un module neuf.
  vi.resetModules()
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
  const { useTouchHintsVisible } = await import('./touchHints')
  const Probe = () => createElement('p', null, useTouchHintsVisible() ? 'visible' : 'effacée')
  document.body.innerHTML = '<section class="consent"><button>Refuser</button></section><main></main>'
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root.render(createElement(Probe)))
})

afterEach(() => {
  act(() => root.unmount())
  document.body.innerHTML = ''
})

const touch = (selector: string) =>
  act(() => {
    document
      .querySelector(selector)!
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
  })

it('garde les bulles quand on répond au bandeau de cookies', () => {
  touch('.consent button')
  expect(host.textContent).toBe('visible')
})

it('efface les bulles au premier toucher du jeu', () => {
  touch('main')
  expect(host.textContent).toBe('effacée')
})
