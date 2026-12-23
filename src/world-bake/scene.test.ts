import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CONTINENT_SHAPE } from '../config/continentShape'

/** Un fil de calcul factice, qui répond ou tombe en panne. */
function stubWorker(answer: unknown) {
  const post = vi.fn()
  const terminate = vi.fn()
  vi.stubGlobal(
    'Worker',
    class {
      onmessage?: (event: { data: unknown }) => void
      onerror?: () => void
      terminate = terminate
      postMessage(request: unknown) {
        post(request)
        queueMicrotask(() => (answer ? this.onmessage?.({ data: answer }) : this.onerror?.()))
      }
    },
  )
  return { post, terminate }
}

describe('sol et semis du démarrage', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
  })
  afterEach(() => vi.unstubAllGlobals())

  it('viennent du fil de calcul, demandés à la densité du visiteur', async () => {
    const answer = { ground: { fil: 1 }, scatter: { fil: 2 } }
    const { post, terminate } = stubWorker(answer)
    const { continentBaked, groundOf, scatterOf } = await import('./scene')
    await continentBaked

    expect(post).toHaveBeenCalledExactlyOnceWith({ scene: 'continent', density: 0.55 })
    expect(terminate).toHaveBeenCalledOnce()
    expect(groundOf(CONTINENT_SHAPE)).toBe(answer.ground)
    expect(scatterOf(CONTINENT_SHAPE, 0.55)).toBe(answer.scatter)
  })

  it('se construisent sur place si le fil tombe en panne, une seule fois', async () => {
    stubWorker(null)
    const { continentBaked, groundOf, scatterOf } = await import('./scene')
    await continentBaked

    const ground = groundOf(CONTINENT_SHAPE)
    expect(ground.colliderHeights).toHaveLength((CONTINENT_SHAPE.grid + 1) ** 2)
    expect(groundOf(CONTINENT_SHAPE)).toBe(ground)
    expect(scatterOf(CONTINENT_SHAPE, 0.55).cylinders.length).toBeGreaterThan(0)
  })

  it('n’attendent pas sans fin un fil muet', async () => {
    vi.useFakeTimers()
    const terminate = vi.fn()
    vi.stubGlobal(
      'Worker',
      class {
        terminate = terminate
        postMessage() {}
      },
    )
    const { continentBaked } = await import('./scene')
    await vi.advanceTimersByTimeAsync(8_000)
    vi.useRealTimers()

    await expect(continentBaked).resolves.toBeUndefined()
    expect(terminate).toHaveBeenCalledOnce()
  })

  it('n’empêchent jamais le démarrage quand le fil est refusé', async () => {
    vi.stubGlobal(
      'Worker',
      class {
        constructor() {
          throw new Error('refusé')
        }
      },
    )
    const { continentBaked } = await import('./scene')
    await expect(continentBaked).resolves.toBeUndefined()
  })

  it('sème davantage à pleine densité, sans déplacer ce qui y était', async () => {
    stubWorker(null)
    const { scatterOf } = await import('./scene')
    const low = scatterOf(CONTINENT_SHAPE, 0.55).batches.canopy
    const high = scatterOf(CONTINENT_SHAPE, 1).batches.canopy

    expect(high.count).toBeGreaterThan(low.count)
    expect(high.matrices.subarray(0, low.matrices.length)).toEqual(low.matrices)
  })
})
