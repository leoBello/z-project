import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { trackingTags } from './analytics.ts'
import {
  buildHomeContent,
  buildJsonLd,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildProfilePage,
  buildProjectJsonLd,
  buildProjectPage,
  buildSitemap,
  LOCALES,
  profilePath,
  projectPath,
  type Dict,
  type Dicts,
  type Locale,
} from './seo-content.ts'

/**
 * Référencement d'une application 100 % rendue côté client.
 *
 * Le portfolio est une scène WebGL : sans JavaScript, un robot d'indexation ne
 * voit qu'un `<div id="root">` vide — et *avec* JavaScript, il voit un
 * `<canvas>`, ce qui n'est pas mieux. Ce plugin comble les deux trous au build
 * (et en dev) à partir d'une seule source de vérité — `src/i18n/*.json`, les
 * mêmes fichiers que le jeu affiche :
 *
 *   1. il pose le contenu texte de l'accueil **à côté de `#root`**, où React ne
 *      le vide pas : il reste dans la page rendue, pour les robots qui
 *      exécutent le JavaScript comme pour ceux qui ne le font pas ;
 *   2. il génère **`/profil/` et `/en/profile/`**, et **une page par
 *      réalisation et par langue**, appariées par `hreflang` ;
 *      En production, les deux pages profil renvoient au jeu (`vercel.json`) :
 *      un visiteur venu de Google tombait sur la version texte ;
 *   3. il publie **`/sitemap.xml`**, **`/llms.txt`** et **`/llms-full.txt`** ;
 *   4. il injecte le JSON-LD adapté à chaque page.
 *
 * Tout ce qui est statique (title, meta, Open Graph…) reste écrit à la main dans
 * `index.html` : seul le contenu dérivé des données passe par ici, pour ne
 * jamais désynchroniser la page et le portfolio. La construction du contenu
 * vit dans `seo-content.ts` ; ce fichier ne fait que la brancher sur Vite.
 */

const here = dirname(fileURLToPath(import.meta.url))

/** La langue de l'accueil, donc celle du contenu posé à côté de `#root`. */
const DEFAULT_LOCALE: Locale = 'fr'

function readDict(locale: Locale): Dict {
  const path = resolve(here, '../src/i18n', `${locale}.json`)
  return JSON.parse(readFileSync(path, 'utf8')) as Dict
}

/**
 * Les dictionnaires sont relus à chaque appel, jamais mis en cache : en dev,
 * corriger une phrase dans `fr.json` doit se voir au rechargement suivant.
 */
function readDicts(): Dicts {
  return { fr: readDict('fr'), en: readDict('en') }
}

/**
 * Un `<` littéral fermerait la balise `<script>` qui porte le JSON-LD. Aucune
 * donnée actuelle n'en contient, mais la première bio qui écrira « <3 » ne
 * devra pas casser silencieusement la page.
 */
function inlineJson(json: string): string {
  return json.replace(/</g, '\\u003c')
}

/**
 * Toutes les pages texte, par chemin (sans barre de tête, avec barre finale).
 *
 * Une seule liste pour le build et pour le serveur de développement : une page
 * ajoutée ici existe aux deux endroits, sans seconde table à tenir.
 *
 * `tracking` est passé au build et jamais par le middleware de développement :
 * les dizaines de rechargements d'une session de travail n'ont rien à faire
 * dans les statistiques. C'est le pendant de `apply: 'build'` sur le plugin
 * `analytics`, que ces pages-ci ne traversent pas — elles sont écrites à la
 * main, pas transformées par Vite.
 */
function pages(tracking: string): Map<string, () => string> {
  const all = new Map<string, () => string>()

  for (const locale of LOCALES) {
    all.set(profilePath(locale), () => {
      const dict = readDict(locale)
      return buildProfilePage(dict, locale, inlineJson(buildJsonLd(dict, locale)), tracking)
    })

    for (const { id } of readDict(locale).projects) {
      all.set(projectPath(locale, id), () => {
        const dict = readDict(locale)
        const project = dict.projects.find((candidate) => candidate.id === id)
        if (!project) throw new Error(`Réalisation disparue du dictionnaire : ${id}`)
        return buildProjectPage(
          dict,
          locale,
          project,
          inlineJson(buildProjectJsonLd(dict, locale, project)),
          tracking,
        )
      })
    }
  }

  return all
}

/** Fichiers texte servis à la racine. */
const TEXT_FILES: Record<string, { type: string; build: () => string }> = {
  'llms.txt': { type: 'text/plain', build: () => buildLlmsTxt(readDicts()) },
  'llms-full.txt': { type: 'text/plain', build: () => buildLlmsFullTxt(readDicts()) },
  'sitemap.xml': { type: 'application/xml', build: () => buildSitemap(readDict(DEFAULT_LOCALE)) },
}

/** `projets/x/` pour `/projets/x/`, `/projets/x` ou `/projets/x/index.html`. */
function pageKey(path: string): string {
  return path.replace(/^\//, '').replace(/index\.html$/, '').replace(/\/?$/, '/')
}

export function seo(): Plugin {
  let tracking = ''

  return {
    name: 'seo-fallback',

    configResolved(config) {
      tracking = trackingTags(config.env)
    },

    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const dict = readDict(DEFAULT_LOCALE)
        const jsonLd = inlineJson(buildJsonLd(dict, 'home'))
        const entry = '<script type="module" src="/src/main.tsx"></script>'

        // Garde-fou : sans ce point d'ancrage, l'accueil partirait sans son
        // texte et sans un mot d'erreur — exactement la régression silencieuse
        // que ce plugin existe pour empêcher.
        if (!html.includes(entry)) {
          throw new Error('seo : point d’insertion du contenu de l’accueil introuvable dans index.html')
        }

        // Des fonctions et non des chaînes : `replace` donne un sens à `$&` dans
        // une chaîne de remplacement, et ces textes sont du contenu rédigé.
        return html
          .replace(entry, () => `${buildHomeContent(dict)}\n    ${entry}`)
          .replace(
            '</head>',
            () => `    <script type="application/ld+json">${jsonLd}</script>\n  </head>`,
          )
      },
    },

    /**
     * En dev, ces fichiers n'existent sur aucun disque : on les sert à la volée
     * pour pouvoir les relire et les valider sans lancer un build complet.
     */
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0]

        const file = TEXT_FILES[path.replace(/^\//, '')]
        if (file) {
          res.setHeader('Content-Type', `${file.type}; charset=utf-8`)
          res.end(file.build())
          return
        }

        const page = path === '/' ? undefined : pages('').get(pageKey(path))
        if (!page) {
          next()
          return
        }

        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(page())
      })
    },

    generateBundle() {
      for (const [path, page] of pages(tracking)) {
        this.emitFile({ type: 'asset', fileName: `${path}index.html`, source: page() })
      }

      for (const [fileName, file] of Object.entries(TEXT_FILES)) {
        this.emitFile({ type: 'asset', fileName, source: file.build() })
      }
    },
  }
}
