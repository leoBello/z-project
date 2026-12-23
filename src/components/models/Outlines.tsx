import { useLayoutEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { BackSide, Color, Mesh, ShaderMaterial, Vector2, type BufferGeometry, type Group } from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Le contour cel-shading : une coque un peu plus grande que la pièce, dont on ne
 * voit que l'envers.
 *
 * Même rendu que `<Outlines>` de drei (licence MIT), dont viennent les deux
 * programmes. La différence est ce qui se partage : drei recalcule la coque et
 * crée un matériau pour chaque pièce. Le héros et vingt-six ennemis en posent
 * près de deux cents, presque tous identiques, et c'était une seconde de
 * chargement sur un téléphone.
 *
 * `thickness` se compte en pixels, sauf avec `screenspace`, où il se compte en
 * unités du modèle. Les deux noms sont ceux de drei.
 */
interface OutlinesProps {
  thickness: number
  color: string
  screenspace?: boolean
}

const vertexShader = /* glsl */ `
  uniform float thickness;
  uniform bool screenspace;
  uniform vec2 size;
  void main() {
    if (screenspace) {
      vec3 grown = position + normal * thickness;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(grown, 1.0);
    } else {
      vec4 clipPosition = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      vec4 clipNormal = projectionMatrix * modelViewMatrix * vec4(normal, 0.0);
      vec2 offset = normalize(clipNormal.xy) * thickness / size * clipPosition.w * 2.0;
      clipPosition.xy += offset;
      gl_Position = clipPosition;
    }
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 color;
  void main() {
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

/** Taille du rendu en pixels, lue par tous les contours. */
const size = { value: new Vector2() }

const materials = new Map<string, ShaderMaterial>()

export function outlineMaterial(thickness: number, color: string, screenspace: boolean) {
  const key = `${thickness}|${color}|${screenspace}`
  let material = materials.get(key)
  if (!material) {
    material = new ShaderMaterial({ side: BackSide, vertexShader, fragmentShader })
    material.uniforms = {
      thickness: { value: thickness },
      color: { value: new Color(color) },
      screenspace: { value: screenspace },
      size,
    }
    materials.set(key, material)
  }
  return material
}

const same = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

const shellOf = new WeakMap<BufferGeometry, BufferGeometry>()
const known = new Map<string, BufferGeometry[]>()

/**
 * La coque d'une pièce, partagée avec toutes celles qui ont les mêmes sommets.
 *
 * On compare les sommets et non les paramètres : une pièce tournée après coup
 * garde les siens et recevrait la coque d'une autre.
 *
 * Une géométrie sans index n'est jamais partagée : `toCreasedNormals` la modifie
 * sur place, et la pièce visible est éclairée avec ces normales-là. Prendre la
 * coque d'une jumelle la laisserait avec ses anciennes normales.
 */
export function creasedShell(source: BufferGeometry): BufferGeometry {
  let shell = shellOf.get(source)
  if (shell) return shell

  if (!source.index) {
    shell = toCreasedNormals(source, Math.PI)
  } else {
    const key = `${source.type}:${source.attributes.position.count}`
    let twins = known.get(key)
    if (!twins) known.set(key, (twins = []))
    const twin = twins.find(
      (other) =>
        same(other.attributes.position.array, source.attributes.position.array) &&
        same(other.index!.array, source.index!.array),
    )
    if (twin) {
      shell = shellOf.get(twin)!
    } else {
      shell = toCreasedNormals(source, Math.PI)
      twins.push(source)
    }
  }

  shellOf.set(source, shell)
  return shell
}

export function Outlines({ thickness, color, screenspace = false }: OutlinesProps) {
  const ref = useRef<Group>(null)
  const gl = useThree((state) => state.gl)
  const canvas = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)

  useLayoutEffect(() => {
    gl.getDrawingBufferSize(size.value)
  }, [gl, canvas, dpr])

  // Sans dépendances, comme chez drei : la pièce peut changer de géométrie sans
  // que nos props changent.
  useLayoutEffect(() => {
    const group = ref.current
    const geometry = (group?.parent as Mesh | null | undefined)?.geometry
    if (!group || !geometry) return

    let mesh = group.children[0] as Mesh | undefined
    if (!mesh) {
      mesh = new Mesh()
      group.add(mesh)
    }
    mesh.geometry = creasedShell(geometry)
    mesh.material = outlineMaterial(thickness, color, screenspace)
  })

  return <group ref={ref} />
}
