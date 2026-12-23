import { use, type ReactNode } from 'react'
import { continentBaked } from '../world-bake/scene'

/**
 * Attend le sol et le semis du continent, une seule fois, au démarrage.
 *
 * À poser **dans** `<Physics>` : le moteur physique se charge ainsi en même
 * temps, et non après. Une fois la promesse tenue, `use` ne suspend plus jamais,
 * donc aucun voyage ni changement de qualité ne détache la scène.
 */
export function ContinentGate({ children }: { children: ReactNode }) {
  use(continentBaked)
  return children
}
