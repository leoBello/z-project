import { beforeEach, describe, expect, it } from 'vitest'
import { useBootStore } from './useBootStore'

describe('étapes du démarrage', () => {
  beforeEach(() => useBootStore.setState({ stage: 'loading' }))

  it('avance dans l’ordre', () => {
    useBootStore.getState().advance('warm')
    expect(useBootStore.getState().stage).toBe('warm')
    useBootStore.getState().advance('painted')
    expect(useBootStore.getState().stage).toBe('painted')
  })

  it('ne revient jamais en arrière, ce qui arrêterait le jeu', () => {
    useBootStore.getState().advance('painted')
    useBootStore.getState().advance('warm')
    expect(useBootStore.getState().stage).toBe('painted')
  })
})
