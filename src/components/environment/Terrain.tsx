import { useMemo } from 'react'
import { CuboidCollider, HeightfieldCollider, RigidBody } from '@react-three/rapier'
import { BufferAttribute, BufferGeometry } from 'three'
import { CONTINENT_SHAPE } from '../../config/continentShape'
import type { WorldShape } from '../../config/worldShape'
import { groundOf } from '../../world-bake/scene'
import { toonGradient } from '../models/toonGradient'

/** Hauteur des murs invisibles qui ferment la carte. */
const WALL_HEIGHT = 30

/**
 * Le relief d'un monde — le continent par défaut, l'Outremonde sur demande.
 *
 * Une prop avec valeur par défaut, et non un second composant : les deux mondes
 * partagent la grille, le collider, le fondu des palettes et les murs de bord,
 * c'est-à-dire tout ce fichier. Ce qui les distingue tient entièrement dans la
 * `WorldShape` qu'on lui passe.
 */
export function Terrain({ shape = CONTINENT_SHAPE }: { shape?: WorldShape } = {}) {
  const ground = groundOf(shape)
  const geometry = useMemo(() => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(ground.position, 3))
    geometry.setAttribute('normal', new BufferAttribute(ground.normal, 3))
    geometry.setAttribute('color', new BufferAttribute(ground.color, 3))
    geometry.setIndex(new BufferAttribute(ground.index, 1))
    return geometry
  }, [ground])

  return (
    <RigidBody type="fixed" colliders={false} friction={1}>
      {/* Le collider épouse exactement le maillage visuel : mêmes hauteurs,
          même résolution, même origine. */}
      <HeightfieldCollider
        args={[
          shape.grid,
          shape.grid,
          // Rapier attend un Float32Array ; les typings de @react-three/rapier
          // annoncent number[]. On passe la bonne valeur et on corrige le type.
          ground.colliderHeights as unknown as number[],
          { x: shape.size, y: 1, z: shape.size },
        ]}
      />

      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} geometry={geometry}>
        <meshToonMaterial vertexColors gradientMap={toonGradient} />
      </mesh>

      {/* Murs invisibles au bord de carte. L'océan décourage déjà d'aller
          jusque-là, mais rien ne doit permettre de tomber hors du monde. */}
      <CuboidCollider
        args={[shape.half, WALL_HEIGHT, 0.5]}
        position={[0, WALL_HEIGHT, -shape.half]}
      />
      <CuboidCollider
        args={[shape.half, WALL_HEIGHT, 0.5]}
        position={[0, WALL_HEIGHT, shape.half]}
      />
      <CuboidCollider
        args={[0.5, WALL_HEIGHT, shape.half]}
        position={[-shape.half, WALL_HEIGHT, 0]}
      />
      <CuboidCollider
        args={[0.5, WALL_HEIGHT, shape.half]}
        position={[shape.half, WALL_HEIGHT, 0]}
      />
    </RigidBody>
  )
}
