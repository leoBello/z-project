import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  buildHomeContent,
  buildJsonLd,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildProjectJsonLd,
  buildProjectPage,
  buildSitemap,
  LOCALES,
  type Dict,
  type Dicts,
} from './seo-content.ts'

/**
 * Un visiteur arrive sur le jeu, jamais sur la page texte.
 *
 * Le 11/12/2026, Google s'est mis à proposer `/profil/` dans ses résultats :
 * les visiteurs tombaient sur la version texte, écrite pour les robots, et
 * croyaient le jeu supprimé. Ces adresses renvoient donc à l'accueil, et plus
 * rien de publié ne pointe vers elles.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')
const dicts = {
  fr: JSON.parse(read('src/i18n/fr.json')) as Dict,
  en: JSON.parse(read('src/i18n/en.json')) as Dict,
} as Dicts

const PROFILE = /(?:leobello\.dev|href=")\/(?:profil|en\/profile)\b/

describe('les anciennes pages profil', () => {
  it.each(['/profil', '/profil/', '/en/profile', '/en/profile/'])('%s renvoie au jeu', (source) => {
    const config = existsSync(resolve(root, 'vercel.json')) ? JSON.parse(read('vercel.json')) : {}
    expect(config.redirects ?? []).toContainEqual({ source, destination: '/', permanent: true })
  })

  it.each([
    ['index.html', () => read('index.html')],
    ["le texte de l'accueil", () => buildHomeContent(dicts.fr)],
    ["le JSON-LD de l'accueil", () => buildJsonLd(dicts.fr, 'home')],
    ['le sitemap', () => buildSitemap(dicts.fr)],
    ['llms.txt', () => buildLlmsTxt(dicts)],
    ['llms-full.txt', () => buildLlmsFullTxt(dicts)],
  ])('%s ne pointe plus vers elles', (_, build) => {
    expect(build()).not.toMatch(PROFILE)
  })

  it('aucune réalisation ne pointe vers elles', () => {
    for (const locale of LOCALES) {
      for (const project of dicts[locale].projects) {
        const jsonLd = buildProjectJsonLd(dicts[locale], locale, project)
        expect(buildProjectPage(dicts[locale], locale, project, jsonLd, '')).not.toMatch(PROFILE)
      }
    }
  })
})
