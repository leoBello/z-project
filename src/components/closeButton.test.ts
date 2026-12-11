import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

/**
 * La croix des panneaux partait avec le texte : au milieu d'une longue fiche
 * sur téléphone, il fallait remonter pour la retrouver. Vu en ligne le
 * 11/12/2026.
 */

const css = readFileSync('src/index.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/** Tout ce qui est écrit pour un sélecteur, règles groupées comprises. */
const declarations = (selector: string) =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors]) => selectors.split(',').some((one) => one.trim() === selector))
    .map(([, , body]) => body)
    .join('\n')

it.each(['.portfolio__close', '.inventory__close', '.item-card__close'])(
  '%s reste visible quand le panneau défile',
  (selector) => {
    const rules = declarations(selector)
    expect(rules).toMatch(/position: sticky;/)
    expect(rules).not.toMatch(/position: absolute;/)
    // Le texte passe dessous : un fond translucide les mélangerait.
    expect(rules).toMatch(/background: #[0-9a-f]{6};/)
  },
)

// Au-dessus du texte de son panneau, pas de la page : sans cette frontière, la
// croix de l'inventaire passait par-dessus la carte d'objet ouverte devant elle.
it.each(['.portfolio__panel', '.inventory__panel', '.quests__panel', '.item-card__panel'])(
  '%s garde sa croix pour lui',
  (selector) => {
    expect(declarations(selector)).toMatch(/isolation: isolate;/)
  },
)
