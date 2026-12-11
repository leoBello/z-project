import { expect, it } from 'vitest'
import { PLAYER } from '../config/gameplay'
import { playerTransform } from './playerTransform'

/**
 * La caméra se règle sur cette position avant que le joueur n'existe. Partie
 * d'une hauteur arbitraire, sous le sol de l'apparition, elle remontait ensuite
 * vers lui, et le héros passait derrière le bandeau de cookies.
 */
it('part de l’endroit où le joueur apparaît', () => {
  expect(playerTransform.position.toArray()).toEqual(PLAYER.spawn)
})
