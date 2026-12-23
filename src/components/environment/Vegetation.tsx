import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useRapier } from '@react-three/rapier'
import {
  CylinderGeometry,
  DodecahedronGeometry,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  MeshToonMaterial,
  type BufferGeometry,
  type InstancedMesh,
  type Material,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CONTINENT_SHAPE } from '../../config/continentShape'
import type { WorldShape } from '../../config/worldShape'
import { useQualityStore } from '../../store/useQualityStore'
import { scatterOf } from '../../world-bake/scene'
import type { PropKind, Scatter, ScatterBatch } from '../../world-bake/scatter'
import { toonGradient } from '../models/toonGradient'
import { faceted } from './faceted'
import { tickOcclusionFade, withOcclusionFade } from './occlusionFade'
import { createWindMaterial, tickWind } from './windMaterial'

// --- Géométries partagées ---------------------------------------------------

/**
 * Touffe d'herbe : trois brins inclinés, fusionnés en **une seule géométrie**.
 * Un brin isolé est invisible à la distance de la caméra ; fusionner en amont
 * plutôt qu'instancier trois fois divise par trois le nombre d'instances.
 */
function grassTuft() {
  const blades = [0, 2.1, 4.2].map((angle, index) => {
    const blade = faceted(new CylinderGeometry(0, 0.07, 0.85, 4))
    blade.translate(0, 0.42, 0)
    blade.rotateZ(0.28 + index * 0.06)
    blade.rotateY(angle)
    blade.translate(Math.cos(angle) * 0.07, 0, Math.sin(angle) * 0.07)
    return blade
  })
  return mergeGeometries(blades)!
}

/** Petite fleur : une tige et une corolle. */
function flowerGeometry() {
  const stem = faceted(new CylinderGeometry(0.012, 0.02, 0.26, 4))
  stem.translate(0, 0.13, 0)
  const head = new IcosahedronGeometry(0.075, 0)
  head.translate(0, 0.29, 0)
  return mergeGeometries([stem, head])!
}

/** Arbre mort : un tronc trapu et deux branches en fourche. */
function deadTree() {
  const trunk = faceted(new CylinderGeometry(0.11, 0.24, 1.9, 6))
  trunk.translate(0, 0.95, 0)
  const branches = [-1, 1].map((side, index) => {
    const branch = faceted(new CylinderGeometry(0.05, 0.1, 1.05, 5))
    branch.translate(0, 0.5, 0)
    branch.rotateZ(side * (0.7 + index * 0.15))
    branch.translate(side * 0.12, 1.15 + index * 0.25, side * 0.08)
    return branch
  })
  return mergeGeometries([trunk, ...branches])!
}

/** Couronne de palmier : sept palmes aplaties qui rayonnent et retombent. */
function palmCrown() {
  const fronds: BufferGeometry[] = []
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2
    const frond = faceted(new CylinderGeometry(0.02, 0.2, 1.6, 4))
    frond.scale(1, 1, 0.35)
    frond.translate(0, 0.8, 0)
    frond.rotateZ(1.15 + (i % 2) * 0.18)
    frond.rotateY(angle)
    fronds.push(frond)
  }
  return mergeGeometries(fronds)!
}

const geometries: Record<PropKind, BufferGeometry> = {
  trunk: faceted(new CylinderGeometry(0.16, 0.26, 1.8, 6)).translate(0, 0.9, 0),
  canopy: new IcosahedronGeometry(1, 0),
  palmTrunk: faceted(new CylinderGeometry(0.12, 0.2, 3, 6)).translate(0, 1.5, 0),
  palmCrown: palmCrown(),
  bush: new IcosahedronGeometry(0.5, 0).translate(0, 0.42, 0),
  rock: new DodecahedronGeometry(0.6, 0).translate(0, 0.28, 0),
  grass: grassTuft(),
  flower: flowerGeometry(),
  deadTrunk: deadTree(),
}

/** Matériau toon simple, pour tout ce qui ne bouge pas au vent. */
function staticMaterial() {
  return new MeshToonMaterial({ gradientMap: toonGradient })
}

/**
 * Les matériaux sont créés une fois pour toutes, hors du rendu React : ils
 * portent les uniforms du vent, et les recréer invaliderait le programme GPU.
 * La couleur vient de `instanceColor`, d'où le blanc en couleur de base.
 *
 * Seules les familles **hautes** reçoivent le fondu par tramage : la caméra
 * plonge de 35°, une touffe d'herbe ou une fleur ne se glisse jamais entre elle
 * et le joueur. Les en doter coûterait un test par pixel sur les deux familles
 * les plus nombreuses de la carte, pour un cas qui n'arrive pas.
 */
const materials: Record<PropKind, Material> = {
  trunk: withOcclusionFade(staticMaterial()),
  canopy: withOcclusionFade(
    createWindMaterial({ color: '#ffffff', strength: 0.14, height: 0.8 }),
  ),
  palmTrunk: withOcclusionFade(staticMaterial()),
  palmCrown: withOcclusionFade(
    createWindMaterial({ color: '#ffffff', strength: 0.2, height: 0.7 }),
  ),
  bush: createWindMaterial({ color: '#ffffff', strength: 0.06, height: 0.6 }),
  rock: staticMaterial(),
  grass: createWindMaterial({ color: '#ffffff', strength: 0.12, height: 0.85 }),
  flower: createWindMaterial({ color: '#ffffff', strength: 0.09, height: 0.3 }),
  deadTrunk: withOcclusionFade(staticMaterial()),
}

interface ScatterMeshProps {
  kind: PropKind
  batch: ScatterBatch
  castShadow?: boolean
}

/**
 * Rend une famille de props en un seul `InstancedMesh`.
 *
 * Les matrices sont composées une fois par `bakeScatter`, pas à chaque frame :
 * la végétation est statique, seul le vent la déforme, et le vent vit dans le
 * vertex shader. Coût par frame : un draw call, zéro travail CPU.
 */
function ScatterMesh({ kind, batch, castShadow = false }: ScatterMeshProps) {
  const ref = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return

    mesh.instanceMatrix = new InstancedBufferAttribute(batch.matrices, 16)
    mesh.instanceColor = new InstancedBufferAttribute(batch.colors, 3)
    // À recalculer après coup : le volume englobant par défaut ignore les
    // matrices d'instance, et le frustum culling supprimerait des objets.
    mesh.computeBoundingSphere()
  }, [batch, kind])

  if (batch.count === 0) return null

  return (
    <instancedMesh
      ref={ref}
      args={[geometries[kind], materials[kind], batch.count]}
      castShadow={castShadow}
      receiveShadow={castShadow}
    />
  )
}

/**
 * Avance les uniforms partagés par tous les matériaux instanciés : l'horloge du
 * vent et le cône d'effacement œil / joueur. Un seul `useFrame` pour toute la
 * végétation, quel que soit le nombre de familles rendues.
 */
function WindClock() {
  useFrame((state) => {
    tickWind(state.clock.elapsedTime)
    tickOcclusionFade()
  })
  return null
}

/**
 * Colliders des obstacles.
 *
 * Un unique rigid body statique porte tous les colliders : troncs et gros
 * rochers. L'herbe, les fleurs, les buissons et les petits cailloux sont
 * traversables — les doter de colliders coûterait cher pour un gain nul.
 *
 * Créés directement dans le monde physique, et non par un composant chacun :
 * ils sont des centaines, ne bougent jamais et n'écoutent rien. En composants,
 * ils pesaient sur le chargement et se re-rendaient tous à chaque ennemi tué
 * (voir `PhysicsGate`).
 */
function Obstacles({ scatter }: { scatter: Scatter }) {
  const { world, rapier } = useRapier()

  useEffect(() => {
    const body = world.createRigidBody(rapier.RigidBodyDesc.fixed())
    const { cylinders, balls } = scatter

    for (let i = 0; i < cylinders.length; i += 5) {
      const [halfHeight, radius, x, y, z] = cylinders.subarray(i, i + 5)
      world.createCollider(
        rapier.ColliderDesc.cylinder(halfHeight, radius).setTranslation(x, y, z),
        body,
      )
    }
    for (let i = 0; i < balls.length; i += 4) {
      const [radius, x, y, z] = balls.subarray(i, i + 4)
      world.createCollider(rapier.ColliderDesc.ball(radius).setTranslation(x, y, z), body)
    }

    return () => {
      // En développement, React démonte et remonte tout une première fois, et
      // `<Physics>` a déjà vidé son monde quand on arrive ici : y retirer un
      // corps disparu fait paniquer le wasm. Le retirer emporte ses colliders.
      if (world.getRigidBody(body.handle)) world.removeRigidBody(body)
    }
  }, [world, rapier, scatter])

  return null
}

/**
 * Le semis d'un monde — le continent par défaut, l'Outremonde sur demande.
 *
 * Même raisonnement que `Terrain` : les règles de semis (ce qui pousse dans
 * quel biome, à quelle densité, avec quels colliders) n'ont aucune raison de
 * changer d'un monde à l'autre. Ce qui change, c'est le sol, et il arrive en
 * prop.
 */
export function Vegetation({ shape = CONTINENT_SHAPE }: { shape?: WorldShape } = {}) {
  const density = useQualityStore((state) => state.settings.vegetationDensity)
  // Le semis n'est refait qu'au premier passage à une densité donnée : un
  // changement de réglage coûte alors une seconde de génération, le prix normal
  // d'un changement de qualité graphique.
  const scatter = scatterOf(shape, density)
  const { batches } = scatter

  if (import.meta.env.DEV) {
    // Compteur d'instances : le poste de coût dominant du décor, et le premier
    // chiffre à regarder si le framerate décroche.
    ;(window as unknown as Record<string, unknown>).vegetationCounts =
      Object.fromEntries(Object.entries(batches).map(([k, v]) => [k, v.count]))
  }

  return (
    <>
      <WindClock />
      <ScatterMesh kind="trunk" batch={batches.trunk} castShadow />
      <ScatterMesh kind="canopy" batch={batches.canopy} castShadow />
      <ScatterMesh kind="palmTrunk" batch={batches.palmTrunk} castShadow />
      <ScatterMesh kind="palmCrown" batch={batches.palmCrown} castShadow />
      <ScatterMesh kind="deadTrunk" batch={batches.deadTrunk} castShadow />
      <ScatterMesh kind="bush" batch={batches.bush} castShadow />
      <ScatterMesh kind="rock" batch={batches.rock} castShadow />
      {/* L'herbe et les fleurs ne projettent pas d'ombre : des milliers de
          brins dans la shadow map coûteraient cher pour un résultat illisible. */}
      <ScatterMesh kind="grass" batch={batches.grass} />
      <ScatterMesh kind="flower" batch={batches.flower} />
      <Obstacles scatter={scatter} />
    </>
  )
}
