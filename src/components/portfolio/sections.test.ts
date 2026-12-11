import { describe, expect, it } from 'vitest'
import { dictionaries, LOCALES } from '../../i18n'
import { buildSlides } from './sections'

/**
 * La section des projets.
 *
 * Deux missions du parcours — Saisoneo et Bleu Tomate — sont aussi racontées
 * comme réalisations. Sans le filtre, le panneau les montrerait deux fois, à
 * quelques diapositives d'écart, sous deux titres différents.
 */
describe('la section des projets', () => {
  for (const locale of LOCALES) {
    const dict = dictionaries[locale]
    const slides = buildSlides('projects', dict)

    it(`${locale} : ouvre sur les réalisations, dans l'ordre du dictionnaire`, () => {
      expect(slides.slice(0, dict.projects.length).map((slide) => slide.id)).toEqual(
        dict.projects.map((project) => project.id),
      )
    })

    it(`${locale} : ne montre pas une mission déjà racontée comme réalisation`, () => {
      const ids = slides.map((slide) => slide.id)
      expect(ids).not.toContain('bleu-tomate')
      expect(ids.filter((id) => id === 'saisoneo')).toHaveLength(1)
    })

    it(`${locale} : garde les missions mises en avant, avec leur visuel entier`, () => {
      for (const id of ['sopra-steria', 'yooz']) {
        const slide = slides.find((candidate) => candidate.id === id)
        expect(slide?.photos?.[0]?.fit, id).toBe('contain')
      }
    })

    it(`${locale} : donne le lien du site quand la réalisation est en ligne`, () => {
      const slide = slides.find((candidate) => candidate.id === 'beyondparis-escape')
      expect(slide?.links?.[0]?.href).toBe('https://beyondparisescape.com')
    })
  }
})

/**
 * Le parcours.
 *
 * Il ne montrait que les diplômes : un recruteur qui ouvre « Parcours » cherche
 * d'abord les postes et les missions.
 */
describe('le parcours', () => {
  for (const locale of LOCALES) {
    const dict = dictionaries[locale]
    const [experience, education] = buildSlides('background', dict)

    it(`${locale} : ouvre sur toutes les missions, dans l'ordre du dictionnaire`, () => {
      expect(experience.title).toBe(dict.ui.background.experience)
      expect(experience.timeline?.map((entry) => entry.title)).toEqual(
        dict.experience.map((entry) => entry.company),
      )
    })

    it(`${locale} : continue sur les diplômes`, () => {
      expect(education.title).toBe(dict.ui.background.education)
      expect(education.timeline?.map((entry) => entry.detail)).toEqual(
        dict.education.map((entry) => entry.degree),
      )
    })
  }
})
