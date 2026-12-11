import { describe, expect, it } from 'vitest'
import { nonBreaking } from './typography'

/** Espace insécable, écrite en clair : invisible, elle se confondrait avec l'autre. */
const NB = ' '

describe('les espaces insécables', () => {
  it('collent la ponctuation haute au mot qui la précède', () => {
    expect(nonBreaking('pilotage multi-entreprises : un écran')).toBe(`pilotage multi-entreprises${NB}: un écran`)
    expect(nonBreaking('un acompte de 30 % ; prêt ?')).toBe(`un acompte de 30${NB}%${NB}; prêt${NB}?`)
  })

  it('collent les guillemets à leur contenu', () => {
    expect(nonBreaking('« Passez au domaine ! »')).toBe(`«${NB}Passez au domaine${NB}!${NB}»`)
  })

  it('ne coupent ni un nombre ni une durée', () => {
    expect(nonBreaking('29 000 points, sous 24 h')).toBe(`29${NB}000 points, sous 24${NB}h`)
  })

  it("laissent l'anglais et les dates intacts", () => {
    for (const text of ['within 24 hours: done', 'Mai 2022 — Mai 2023', '29,000 points of sale']) {
      expect(nonBreaking(text)).toBe(text)
    }
  })
})
