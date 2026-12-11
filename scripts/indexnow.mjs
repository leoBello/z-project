/**
 * Signale toutes les pages du site à IndexNow : Bing (donc Copilot et la
 * recherche de ChatGPT, qui s'appuie sur lui), Yandex, Seznam, Naver. Google ne
 * suit pas ce protocole : pour lui, c'est la Search Console.
 *
 * À lancer après une mise en production : `node scripts/indexnow.mjs`.
 * Les adresses viennent du plan du site en ligne : rien à tenir à jour ici.
 *
 * La clé n'est pas un secret : le protocole demande de la publier à la racine
 * du site, pour prouver que celui qui signale les pages en est le propriétaire.
 */
const SITE = 'https://leobello.dev'
const KEY = 'bacf23d0ac97afeed7a3683e26794ca4'

const keyLocation = `${SITE}/${KEY}.txt`
const published = (await (await fetch(keyLocation)).text()).trim()
if (published !== KEY) throw new Error(`Clé absente de ${keyLocation} : le site est-il à jour ?`)

const sitemap = await (await fetch(`${SITE}/sitemap.xml`)).text()
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url)
if (urlList.length === 0) throw new Error('Plan du site vide ou illisible.')

const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation, urlList }),
})
// 202 : reçu, clé en cours de vérification. C'est un succès, comme 200.
if (!response.ok) throw new Error(`IndexNow a répondu ${response.status} : ${await response.text()}`)
console.log(`${urlList.length} pages signalées (${response.status}).`)
