import { readFileSync } from 'node:fs'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useConsentStore } from '../store/useConsentStore'
import { useGameStore } from '../store/useGameStore'
import { TeleportMenu } from './TeleportMenu'

const screen = vi.hoisted(() => ({ touch: false, narrow: false }))
vi.mock('../config/device', () => ({
  isTouchDevice: () => screen.touch,
  useIsTouchDevice: () => screen.touch,
  useMenuCoversPanels: () => screen.narrow,
}))

let root: Root
let host: HTMLElement

const mount = (next: Partial<typeof screen>) => {
  Object.assign(screen, { touch: false, narrow: false }, next)
  act(() => root.render(createElement(TeleportMenu)))
}
const menu = () => host.querySelector('.teleport-menu__panel')
const tab = () => host.querySelector<HTMLButtonElement>('.teleport-menu__tab')!
const hint = () => host.querySelector('.touch-hint--teleport')
const phase = (next: 'playing' | 'paused') => act(() => useGameStore.setState({ phase: next }))

beforeEach(() => {
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  useGameStore.setState({ phase: 'playing' })
  useConsentStore.setState({ choice: null })
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  useGameStore.setState({ phase: 'playing', activeLandmark: null, teleporting: null })
  useConsentStore.setState({ choice: null })
})

/** Sur tablette, le menu déplié recouvrait le bord gauche des fiches. */
describe('le menu et les panneaux', () => {
  it('se replie sur un écran étroit, et revient comme il était', () => {
    mount({ narrow: true })
    expect(menu()).not.toBeNull()
    phase('paused')
    expect(menu()).toBeNull()
    expect(tab().getAttribute('aria-expanded')).toBe('false')
    phase('playing')
    expect(menu()).not.toBeNull()
  })

  it('reste replié au retour si le joueur l’avait replié', () => {
    mount({ narrow: true })
    act(() => tab().click())
    phase('paused')
    phase('playing')
    expect(menu()).toBeNull()
  })

  it('s’ouvre quand même par-dessus une fiche si on le demande, une seule fois', () => {
    mount({ narrow: true })
    phase('paused')
    act(() => tab().click())
    expect(menu()).not.toBeNull()
    phase('playing')
    phase('paused')
    expect(menu()).toBeNull()
  })

  it('se replie après avoir choisi une autre section', () => {
    mount({ narrow: true })
    phase('paused')
    act(() => tab().click())
    act(() => host.querySelector<HTMLButtonElement>('.teleport-menu__item')!.click())
    expect(menu()).toBeNull()
  })

  it('reste ouvert sur un grand écran, où il y a la place', () => {
    mount({ narrow: false })
    phase('paused')
    expect(menu()).not.toBeNull()
  })
})

/** Sur téléphone, la bulle se glissait entre le bandeau de cookies et le héros. */
describe('la bulle d’aide', () => {
  it('attend la réponse au bandeau de cookies', () => {
    mount({ touch: true, narrow: true })
    expect(hint()).toBeNull()
    act(() => useConsentStore.setState({ choice: 'denied' }))
    expect(hint()).not.toBeNull()
  })

  it('s’arrête avant le milieu de l’écran, où se tient le héros', () => {
    const css = readFileSync('src/index.css', 'utf8')
    const rule = /\n\.touch-hint--teleport \{([^}]*)\}/.exec(css)![1]
    expect(rule).toMatch(/max-width: min\(215px, calc\(50vw - \d+px\)\);/)
  })
})
