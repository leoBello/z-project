import { Buffer } from 'node:buffer'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'

/**
 * Sort le moteur physique du JavaScript.
 *
 * `@dimforge/rapier3d-compat` embarque son WebAssembly en base64 dans son
 * code : le navigateur télécharge un tiers d'octets en trop, analyse deux
 * mégaoctets de texte, les décode, puis seulement compile. Ici le binaire
 * devient un fichier à part, préchargé avec la page et compilé pendant qu'il
 * arrive. Le téléchargement passe par `src/loadWasm.ts`, qui réessaie en cas de
 * coupure.
 *
 * Le binaire est extrait du paquet lui-même, il est donc toujours de la même
 * version que le code qui l'appelle. Seulement au build : le serveur de
 * développement garde le paquet tel quel.
 */

const LOADER = JSON.stringify(
  fileURLToPath(new URL('../src/loadWasm.ts', import.meta.url)).replaceAll('\\', '/'),
)

const INLINED = /(\w+)\(\w+\.toByteArray\("(AGFzbQ[A-Za-z0-9+/]*={0,2})"\)\.buffer\)/

/** Sépare le code du binaire, ou `null` si le motif attendu est absent. */
export function extractWasm(code: string, urlExpression: string) {
  const match = INLINED.exec(code)
  if (!match) return null
  const [whole, init, base64] = match
  return {
    // Fonction et non chaîne : `$` a un sens particulier dans un remplacement.
    code:
      `import{loadWasm}from${LOADER};` +
      code.replace(whole, () => `${init}({module_or_path:loadWasm(${urlExpression})})`),
    wasm: Buffer.from(base64, 'base64'),
  }
}

export function rapierWasm(): Plugin {
  return {
    name: 'rapier-wasm',
    apply: 'build',

    transform(code, id) {
      if (!/@dimforge[/\\]rapier3d-compat[/\\]rapier\.mjs$/.test(id.split('?')[0])) return null

      const probe = extractWasm(code, '')
      // Une mise à jour du paquet peut changer sa forme. Mieux vaut un build
      // rouge qu'un retour silencieux aux deux mégaoctets de base64.
      if (!probe) this.error('Rapier : WebAssembly embarqué introuvable, voir plugins/rapier-wasm.ts')

      const ref = this.emitFile({ type: 'asset', name: 'rapier.wasm', source: probe.wasm })
      return {
        code: extractWasm(code, `import.meta.ROLLUP_FILE_URL_${ref}`)!.code,
        map: null,
      }
    },

    transformIndexHtml: {
      order: 'post',
      handler(_html, context) {
        const file = Object.keys(context.bundle ?? {}).find((name) => name.endsWith('.wasm'))
        if (!file) return []
        return [
          {
            tag: 'link',
            injectTo: 'head',
            attrs: {
              rel: 'preload',
              href: `/${file}`,
              as: 'fetch',
              type: 'application/wasm',
              crossorigin: true,
            },
          },
        ]
      },
    },
  }
}
