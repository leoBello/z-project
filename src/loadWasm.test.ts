// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadWasm } from './loadWasm'

/** Le plus petit WebAssembly valide : son en-tête seul. */
const EMPTY = new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0])
const good = () => new Response(EMPTY, { headers: { 'Content-Type': 'application/wasm' } })
const truncated = () =>
  new Response(EMPTY.slice(0, 5), { headers: { 'Content-Type': 'application/wasm' } })

describe('chargement du moteur physique', () => {
  const fetch = vi.fn()

  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('fetch', fetch.mockReset())
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  /** Laisse passer les attentes, et rend le résultat ou l'erreur. */
  async function settle() {
    const result = loadWasm('/x.wasm').catch((error: unknown) => error)
    await vi.advanceTimersByTimeAsync(2_000)
    vi.useRealTimers()
    return result
  }

  it('ne demande le fichier qu’une fois quand tout va bien, cache compris', async () => {
    fetch.mockResolvedValue(good())
    expect(await settle()).toBeInstanceOf(WebAssembly.Module)
    expect(fetch).toHaveBeenCalledExactlyOnceWith('/x.wasm', undefined)
  })

  it('accepte un serveur qui annonce un autre type', async () => {
    fetch.mockResolvedValue(new Response(EMPTY))
    expect(await settle()).toBeInstanceOf(WebAssembly.Module)
  })

  it.each([
    ['une coupure', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['une erreur du serveur', () => Promise.resolve(new Response('', { status: 404 }))],
    ['un fichier tronqué', () => Promise.resolve(truncated())],
  ])('réessaie sans le cache après %s', async (_name, failure) => {
    fetch.mockImplementationOnce(failure).mockResolvedValue(good())
    expect(await settle()).toBeInstanceOf(WebAssembly.Module)
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch).toHaveBeenLastCalledWith('/x.wasm', { cache: 'reload' })
  })

  it('abandonne au troisième échec, avec l’erreur d’origine', async () => {
    const error = new TypeError('Failed to fetch')
    fetch.mockRejectedValue(error)
    expect(await settle()).toBe(error)
    expect(fetch).toHaveBeenCalledTimes(3)
  })
})
