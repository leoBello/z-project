import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { useGameStore } from '../../store/useGameStore'
import { PortfolioDialog } from './PortfolioDialog'

/**
 * Sur un téléphone, la navigation est au bas d'un panneau qui défile. Sans
 * remise à zéro, le projet suivant s'ouvrait sur sa dernière ligne : son image,
 * celle qui donne envie de lire, restait hors de l'écran.
 */

let root: Root
let host: HTMLElement

beforeEach(() => {
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  useGameStore.setState({ activeLandmark: 'temple' })
  act(() => root.render(createElement(PortfolioDialog)))
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  useGameStore.setState({ activeLandmark: null })
})

it('remonte en haut du panneau quand on change de projet', () => {
  const panel = host.querySelector<HTMLElement>('.portfolio__panel')!
  const arrows = host.querySelectorAll<HTMLButtonElement>('.portfolio__arrow')
  panel.scrollTop = 400
  act(() => arrows[arrows.length - 1].click())
  expect(panel.scrollTop).toBe(0)
})
