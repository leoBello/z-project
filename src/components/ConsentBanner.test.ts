import { readFileSync } from 'node:fs'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useConsentStore } from '../store/useConsentStore'
import { useGameStore } from '../store/useGameStore'
import type { GamePhase } from '../types/game'
import { ConsentBanner } from './ConsentBanner'

/**
 * Le bandeau de cookies se posait par-dessus les panneaux du jeu, à demi
 * transparent : sur téléphone, son texte se mélangeait à celui du parcours et
 * une mission devenait illisible. Vu en ligne le 11/12/2026.
 */

let root: Root
let host: HTMLElement

beforeEach(() => {
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  useGameStore.setState({ phase: 'playing' })
  useConsentStore.setState({ choice: null, ready: true, reopened: false })
  act(() => root.render(createElement(ConsentBanner)))
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  useGameStore.setState({ phase: 'playing' })
  useConsentStore.setState({ choice: null, ready: false, reopened: false })
})

const banner = () => host.querySelector('.consent')
const recall = () => host.querySelector('.consent-recall')
const enter = (phase: GamePhase) => act(() => useGameStore.setState({ phase }))

describe('le bandeau et les panneaux du jeu', () => {
  it('paraît pendant la partie', () => {
    expect(banner()).not.toBeNull()
  })

  it.each(['paused', 'gameover'] as const)("s'efface en phase %s, puis revient", (phase) => {
    enter(phase)
    expect(banner()).toBeNull()
    enter('playing')
    expect(banner()).not.toBeNull()
  })

  it('ne prend pas cette disparition pour une réponse', () => {
    enter('paused')
    expect(useConsentStore.getState().choice).toBeNull()
  })

  it('efface aussi la pastille de réouverture', () => {
    act(() => useConsentStore.setState({ choice: 'denied' }))
    expect(recall()).not.toBeNull()
    enter('paused')
    expect(recall()).toBeNull()
    enter('playing')
    expect(recall()).not.toBeNull()
  })

  it('ramène le bandeau rouvert quand le panneau se ferme', () => {
    act(() => useConsentStore.setState({ choice: 'denied', reopened: true }))
    enter('paused')
    expect(banner()).toBeNull()
    enter('playing')
    expect(banner()).not.toBeNull()
  })
})

it('a un fond opaque', () => {
  const css = readFileSync('src/index.css', 'utf8')
  const rule = /\n\.consent \{([^}]*)\}/.exec(css)![1]
  expect(rule).toMatch(/background: #[0-9a-f]{6};/)
})
