import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CONTINENT_SHAPE } from '../config/continentShape'
import { MAP_RESOLUTION, SHORE_RESOLUTION, bakeWorld } from './bake'

describe('images cuites du monde', () => {
  beforeEach(() => vi.resetModules())
  afterEach(() => vi.unstubAllGlobals())

  it('distingue la terre du large, sur le rivage comme sur la carte', () => {
    const { shore, map } = bakeWorld(CONTINENT_SHAPE)
    const center = (SHORE_RESOLUTION / 2) * SHORE_RESOLUTION + SHORE_RESOLUTION / 2

    expect(shore).toHaveLength(SHORE_RESOLUTION ** 2)
    expect(shore[center]).toBe(0)
    expect(shore[0]).toBeGreaterThan(0)
    expect(map).toHaveLength(MAP_RESOLUTION ** 2 * 4)
    expect(map.filter((_, index) => index % 4 === 3).every((alpha) => alpha === 255)).toBe(true)
  })

  it('demande le bon monde au fil de calcul, une seule fois', async () => {
    const post = vi.fn()
    const answer = { shore: new Uint8Array(1), map: new Uint8ClampedArray(4) }
    vi.stubGlobal(
      'Worker',
      class {
        onmessage?: (event: { data: unknown }) => void
        terminate() {}
        postMessage(id: string) {
          post(id)
          queueMicrotask(() => this.onmessage?.({ data: answer }))
        }
      },
    )
    const { bakedWorld } = await import('./index')

    expect(await bakedWorld(CONTINENT_SHAPE)).toBe(answer)
    expect(await bakedWorld(CONTINENT_SHAPE)).toBe(answer)
    expect(post).toHaveBeenCalledExactlyOnceWith('continent')
  })

  it('cuit sur le fil principal quand le fil de calcul est refusé', async () => {
    vi.stubGlobal(
      'Worker',
      class {
        constructor() {
          throw new Error('refusé')
        }
      },
    )
    const { bakedWorld } = await import('./index')

    expect((await bakedWorld(CONTINENT_SHAPE)).shore).toEqual(bakeWorld(CONTINENT_SHAPE).shore)
  })
})
