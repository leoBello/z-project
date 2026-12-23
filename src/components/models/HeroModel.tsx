import { lazy } from 'react'
import { outfitOf, traitsOf, weaponOf } from '../../config/items'
import { PLAYER } from '../../config/gameplay'
import { useGameStore } from '../../store/useGameStore'
import { HeroPlaceholder } from './HeroPlaceholder'
import { SafeModel } from './SafeModel'

/**
 * Adresse du modèle importé, ou `null` tant qu'il n'existe pas.
 *
 * Pour remplacer le personnage procédural : déposer le fichier dans
 * `public/models/` **et** écrire ici `'/models/hero.glb'`. L'adresse était
 * demandée dans tous les cas : chaque visite téléchargeait une erreur 404.
 */
const HERO_MODEL_URL: string | null = null

const HeroGltf = lazy(() => import('./HeroGltf'))

/**
 * Modèle du joueur.
 *
 * Tant que `HERO_MODEL_URL` est nul, on affiche le personnage procédural
 * de HeroPlaceholder — animé, cel-shadé, et donc parfaitement présentable. Il
 * est le seul des deux à savoir porter les tenues et les armes de l'inventaire :
 * un `.glb` déposé ici ignorera l'équipement, faute d'une convention de nommage
 * de matériaux à laquelle se raccrocher — et il perdra donc aussi le second
 * skin, qui n'est rien d'autre qu'un habillage du rig procédural.
 *
 * Convention du projet : **l'avant du modèle est +Z**. C'est ce qu'attend le
 * calcul de rotation de Player.tsx (`atan2(dir.x, dir.z)`). Si le .glb que tu
 * déposes regarde dans l'autre sens, ajoute `rotation-y={Math.PI}` sur le
 * `<primitive>` ci-dessus plutôt que de toucher à Player.tsx.
 */
export function HeroModel() {
  // Abonnements au store, et c'est sans danger : l'équipement ne change qu'à un
  // clic dans l'inventaire, jamais par frame. Le composant ne se re-rend donc
  // qu'à ces rares moments, et le rig d'animation, qui vit dans
  // `HeroPlaceholder`, n'est pas remonté pour autant — seules ses props
  // changent. Deux sélecteurs plutôt qu'un objet composé : un sélecteur qui
  // renvoie un objet frais à chaque appel re-rendrait à chaque notification du
  // store, quelle que soit la valeur.
  const outfit = useGameStore((state) => outfitOf(state.equipped))
  const weapon = useGameStore((state) => weaponOf(state.equipped, outfitOf(state.equipped)))
  // Un **nombre** et non l'objet d'aptitudes : `traitsOf` en construit un neuf à
  // chaque appel, et un sélecteur qui le renverrait tel quel re-rendrait à
  // chaque notification du store. Le rig n'a de toute façon besoin que de la
  // vitesse, qui lui sert de référence pour l'intensité du cycle de marche —
  // sans elle, les jambes battent la mesure d'un personnage qui ne court plus à
  // cette allure dès qu'une babiole modifie sa vitesse.
  const topSpeed = useGameStore(
    (state) => PLAYER.speed * traitsOf(state.equipped, outfitOf(state.equipped)).speed,
  )

  const placeholder = <HeroPlaceholder outfit={outfit} weapon={weapon} topSpeed={topSpeed} />
  if (!HERO_MODEL_URL) return placeholder

  return (
    <SafeModel fallback={placeholder}>
      <HeroGltf url={HERO_MODEL_URL} />
    </SafeModel>
  )
}
