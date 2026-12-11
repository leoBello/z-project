import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { seo } from './seo.ts'

/**
 * La place du contenu texte dans l'accueil.
 *
 * Il a longtemps été écrit **dans** `#root`, que React 19 vide à son premier
 * rendu : la page lue par Google — qui exécute le JavaScript — ne gardait
 * qu'un `<canvas>` et deux liens. Rien ne le montrait à l'écran, puisque le jeu
 * recouvre tout. Ce test échoue si le contenu y retourne.
 */

const here = dirname(fileURLToPath(import.meta.url))
const indexHtml = readFileSync(resolve(here, '../index.html'), 'utf8')

function transform(html: string): string {
  const hook = seo().transformIndexHtml as { handler: (html: string) => string }
  return hook.handler(html)
}

describe("l'accueil transformé", () => {
  const html = transform(indexHtml)

  it('laisse #root vide, pour React', () => {
    expect(html).toContain('<div id="root"></div>')
  })

  it('pose le contenu texte hors de #root, avant le script du jeu', () => {
    const content = html.indexOf('<div id="seo-content">')
    expect(content).toBeGreaterThan(html.indexOf('<div id="root"></div>'))
    expect(content).toBeLessThan(html.indexOf('<script type="module" src="/src/main.tsx">'))
  })

  it('porte un seul h1', () => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
  })

  it('refuse de construire un accueil sans son point d’insertion', () => {
    expect(() => transform('<html><head></head><body><div id="root"></div></body></html>')).toThrow()
  })
})
