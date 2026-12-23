import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Mesh, type Group } from 'three'

/**
 * Le personnage importé, dans son propre module : `useGLTF` amène avec lui les
 * décodeurs glTF, que l'accueil n'a aucune raison de télécharger tant qu'aucun
 * modèle n'est déposé. Voir `HeroModel.tsx`.
 */
export default function HeroGltf({ url }: { url: string }) {
  const { scene } = useGLTF(url)

  // On clone : la scène renvoyée par useGLTF est mise en cache et partagée,
  // la monter telle quelle empêcherait toute réutilisation du modèle.
  const model = useMemo(() => {
    const clone = scene.clone(true) as Group
    clone.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = true
        child.receiveShadow = false
      }
    })
    return clone
  }, [scene])

  return <primitive object={model} />
}
