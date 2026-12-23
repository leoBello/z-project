import { beforeEach, describe, expect, it, vi } from 'vitest'
import { track } from './analytics'
import { hasWebGL, showTextInstead } from './bootFailure'
import { useBootStore } from './store/useBootStore'

vi.mock('./analytics', () => ({ track: vi.fn() }))

describe('détection de WebGL', () => {
  it('rend le contexte d’essai, et dit non quand il est refusé', () => {
    const loseContext = vi.fn()
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')

    getContext.mockReturnValueOnce({ getExtension: () => ({ loseContext }) } as never)
    expect(hasWebGL()).toBe(true)
    expect(loseContext).toHaveBeenCalledOnce()

    getContext.mockReturnValueOnce(null)
    expect(hasWebGL()).toBe(false)
    getContext.mockRestore()
  })
})

describe('jeu arrêté par une erreur', () => {
  beforeEach(() => {
    vi.mocked(track).mockClear()
    useBootStore.setState({ stage: 'loading' })
    document.documentElement.className = 'js'
    document.body.innerHTML = '<p class="seo-content__noscript">Activez JavaScript</p>'
  })

  it('découvre le texte et compte un chargement non abouti, une seule fois', () => {
    showTextInstead()
    showTextInstead()

    expect(document.documentElement.className).toBe('no-js')
    expect(document.querySelector('.seo-content__noscript')).toBeNull()
    expect(track).toHaveBeenCalledExactlyOnceWith('boot_complete', {
      ms: expect.any(Number),
      outcome: 'timeout',
    })
  })

  it('ne recompte pas un chargement déjà abouti', () => {
    useBootStore.setState({ stage: 'painted' })
    showTextInstead()

    expect(document.documentElement.className).toBe('no-js')
    expect(track).not.toHaveBeenCalled()
  })
})
