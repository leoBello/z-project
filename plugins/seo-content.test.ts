import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  buildHomeContent,
  buildJsonLd,
  buildLlmsTxt,
  buildProjectJsonLd,
  buildProjectPage,
  buildSitemap,
  LOCALES,
  projectUrl,
  SITE_URL,
  type Dict,
  type Dicts,
} from './seo-content.ts'

/**
 * Le contenu de référencement.
 *
 * Rien de tout ça ne se voit en jouant : une réalisation oubliée du sitemap, un
 * profil retiré de `sameAs` ou une image de projet introuvable ne cassent aucun
 * écran. Ils font seulement disparaître le site des résultats, des semaines
 * plus tard, sans qu'on sache pourquoi. Ces tests les rattrapent au commit.
 */

const here = dirname(fileURLToPath(import.meta.url))
const read = (locale: string) =>
  JSON.parse(readFileSync(resolve(here, '../src/i18n', `${locale}.json`), 'utf8')) as Dict
const dicts: Dicts = { fr: read('fr'), en: read('en') }
const fr = dicts.fr

/** Les profils qu'un moteur doit rattacher à la même personne. */
const PROFILES = [
  'https://www.linkedin.com/in/leobellolinkedurl',
  'https://www.codeur.com/-leobu3br',
  'https://www.malt.fr/profile/leobwebdev',
  'https://github.com/leoBello',
]

type Node = Record<string, unknown>
const nodes = (jsonLd: string) => (JSON.parse(jsonLd) as { '@graph': Node[] })['@graph']
const ofType = (graph: Node[], type: string) => graph.find((node) => node['@type'] === type)

describe('les réalisations', () => {
  it('sont les mêmes, dans le même ordre, dans les deux langues', () => {
    expect(dicts.en.projects.map((project) => project.id)).toEqual(
      fr.projects.map((project) => project.id),
    )
  })

  it('ont toutes au moins une image, et chaque image existe dans public/', () => {
    // Un chemin faux ne casse rien au build : l'image est simplement absente du
    // panneau, de la page et du JSON-LD.
    for (const locale of LOCALES) {
      for (const project of dicts[locale].projects) {
        expect(project.screenshots.length, project.id).toBeGreaterThan(0)
        for (const shot of project.screenshots) {
          expect(existsSync(resolve(here, '../public', `.${shot.src}`)), shot.src).toBe(true)
          expect(shot.caption.trim(), shot.src).not.toBe('')
        }
      }
    }
  })

  it('ne racontent que des missions qui existent dans le parcours', () => {
    const missions = new Set(fr.experience.map((entry) => entry.id))
    for (const project of fr.projects) {
      if (project.mission) expect(missions.has(project.mission), project.id).toBe(true)
    }
  })
})

describe("le contenu de l'accueil", () => {
  const html = buildHomeContent(fr)

  it('porte un h1 avec le nom et le positionnement', () => {
    expect(html).toContain(`<h1>${fr.about.name} — ${fr.about.title}</h1>`)
  })

  it('mène à chaque réalisation', () => {
    for (const project of fr.projects) {
      expect(html).toContain(`href="/projets/${project.id}/"`)
    }
  })

  it('donne tous les profils et le contact', () => {
    for (const profile of PROFILES) expect(html).toContain(`href="${profile}"`)
    expect(html).toContain(`mailto:${fr.contact.email}`)
  })
})

describe('les données structurées', () => {
  const graph = nodes(buildJsonLd(fr, 'home'))
  const person = ofType(graph, 'Person')!

  it('rattachent les quatre profils à la même personne', () => {
    expect(person.sameAs).toEqual(expect.arrayContaining(PROFILES))
  })

  it('annoncent le positionnement et les trois langues parlées', () => {
    expect(person.jobTitle).toBe(fr.about.title)
    expect(person.knowsLanguage).toEqual(['fr', 'en', 'pt'])
    // L'IA ouvre la liste : c'est ce qu'un moteur lit en premier.
    expect((person.knowsAbout as string[])[0]).toBe('Automatisation IA')
    // Une liste courte : au-delà, plus rien n'y est mis en avant.
    expect((person.knowsAbout as string[]).length).toBeLessThanOrEqual(15)
  })

  it('ne donnent aucun client pour employeur', () => {
    expect(person.worksFor).toEqual({ '@id': `${SITE_URL}/#business` })
  })

  it("n'annoncent pas d'application notée ou vendue", () => {
    // Google réclame prix et avis à une `WebApplication`, et signale en erreur
    // chaque réalisation qui n'en a pas.
    expect(JSON.stringify(graph)).not.toContain('WebApplication')
  })

  it('décrivent une activité locale à Marseille', () => {
    const business = ofType(graph, 'ProfessionalService')!
    expect(JSON.stringify(business.areaServed)).toContain('Marseille')
    expect(JSON.stringify(business.areaServed)).toContain('Bouches-du-Rhône')
  })

  it('listent toutes les réalisations', () => {
    const list = ofType(graph, 'ItemList') as { itemListElement: unknown[] }
    expect(list.itemListElement).toHaveLength(fr.projects.length)
  })

  it("restent du JSON valide sur chaque page de réalisation", () => {
    for (const locale of LOCALES) {
      for (const project of dicts[locale].projects) {
        const page = nodes(buildProjectJsonLd(dicts[locale], locale, project))
        expect(ofType(page, 'BreadcrumbList'), project.id).toBeDefined()
      }
    }
  })
})

describe('les pages de réalisation', () => {
  it("ne décrivent pas l'image du site avec la légende d'une capture", () => {
    const project = fr.projects.find((candidate) => candidate.id === 'prospeo')!
    const html = buildProjectPage(fr, 'fr', project, '{}', '')
    expect(html).toContain(`og:image" content="${SITE_URL}/og-image.png"`)
    const alt = html.match(/og:image:alt" content="([^"]*)"/)![1]
    expect(alt).toContain(fr.about.name)
  })

  it("ponctuent l'anglais à l'anglaise", () => {
    for (const project of dicts.en.projects) {
      const body = buildProjectPage(dicts.en, 'en', project, '{}', '').split('<body>')[1]
      expect(body, project.id).not.toContain(' : ')
    }
  })

  it('se citent dans les deux langues et déclarent leur adresse canonique', () => {
    const project = fr.projects[0]
    const html = buildProjectPage(fr, 'fr', project, '{}', '')
    expect(html).toContain(`<link rel="canonical" href="${projectUrl('fr', project.id)}" />`)
    expect(html).toContain(`hreflang="en" href="${projectUrl('en', project.id)}"`)
    expect(html).toContain(`hreflang="x-default" href="${projectUrl('fr', project.id)}"`)
  })
})

describe('le sitemap', () => {
  const xml = buildSitemap(fr)

  it("contient l'accueil, les deux profils et chaque réalisation dans les deux langues", () => {
    expect(xml).toContain(`<loc>${SITE_URL}/</loc>`)
    expect(xml).toContain(`<loc>${SITE_URL}/profil/</loc>`)
    expect(xml).toContain(`<loc>${SITE_URL}/en/profile/</loc>`)
    for (const project of fr.projects) {
      for (const locale of LOCALES) {
        expect(xml).toContain(`<loc>${projectUrl(locale, project.id)}</loc>`)
      }
    }
  })

  it('apparie chaque page bilingue dans les deux sens', () => {
    // Deux citations par page de la paire : la sienne et celle de son double.
    const url = projectUrl('en', fr.projects[0].id)
    const count = xml.split(`hreflang="en" href="${url}"`).length - 1
    expect(count).toBe(2)
  })
})

describe('llms.txt', () => {
  const text = buildLlmsTxt(dicts)

  it('présente chaque réalisation avec le lien vers sa page', () => {
    for (const project of dicts.en.projects) {
      expect(text).toContain(`[${project.name}](${projectUrl('en', project.id)})`)
    }
  })

  it('donne les profils Codeur, Malt et LinkedIn', () => {
    for (const profile of PROFILES.slice(0, 3)) expect(text).toContain(profile)
  })
})
