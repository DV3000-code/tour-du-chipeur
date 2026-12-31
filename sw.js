// Garde le jeu dans le téléphone pour qu'il marche sans internet.
// Change ce nom si tu remplaces une icône ou un autre fichier que index.html.
const CACHE = 'tour-1';
const FICHIERS = ['./', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'icone-pleine-512.png', 'icone-180.png'];
const POLICES = 'https://fonts.googleapis.com/css2?family=Bagel+Fat+One&family=Figtree:wght@500;700&display=swap';

async function polices(cache) {
  const css = await fetch(POLICES);
  if (!css.ok) return;
  await cache.put(POLICES, css.clone());
  const liens = [...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
  await Promise.all(liens.map(u => cache.add(u)));
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(FICHIERS);
  await polices(cache).catch(() => {});   // sans les polices, le jeu marche quand même
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('tour-') && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate') {
    // la page : version en ligne si possible, sinon celle du téléphone
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const rep = await fetch(r, {signal: AbortSignal.timeout(4000)});
        if (rep.ok) { await cache.put('./', rep.clone()); return rep; }
      } catch (err) {}
      return (await cache.match('./')) || Response.error();
    })());
    return;
  }
  e.respondWith(caches.match(r, {ignoreVary: true}).then(c => c || fetch(r)));
});
