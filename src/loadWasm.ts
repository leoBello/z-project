/** Attente avant chaque nouvelle tentative. */
const RETRY_DELAYS_MS = [500, 1500]

/**
 * Télécharge et compile un WebAssembly, en réessayant deux fois.
 *
 * Sans lui le jeu ne peut pas démarrer, et une seule coupure réseau suffit à le
 * perdre : c'est le plus gros fichier de la page. Branché sur Rapier par
 * `plugins/rapier-wasm.ts`, au build seulement.
 *
 * Tout échec est réessayé, compilation comprise : un fichier coupé en route se
 * signale comme un binaire invalide autant que comme une erreur réseau.
 */
export async function loadWasm(url: string): Promise<WebAssembly.Module> {
  for (let attempt = 0; ; attempt++) {
    try {
      // `reload` ignore le cache : il a pu retenir la réponse en erreur, que
      // `vercel.json` met en cache un an comme tout ce qui est sous `/assets/`.
      const response = await fetch(url, attempt > 0 ? { cache: 'reload' } : undefined)
      if (!response.ok) throw new Error(`${url} : ${response.status}`)

      const typed = response.headers.get('Content-Type') === 'application/wasm'
      return typed && 'compileStreaming' in WebAssembly
        ? await WebAssembly.compileStreaming(response)
        : await WebAssembly.compile(await response.arrayBuffer())
    } catch (error) {
      if (attempt >= RETRY_DELAYS_MS.length) throw error
      console.warn('Moteur physique : nouvelle tentative.', error)
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]))
    }
  }
}
