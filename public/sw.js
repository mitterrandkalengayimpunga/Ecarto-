// Service worker d'Ecarto.
// Règle : aucune page contenant des données n'est gardée par le service
// worker. Il garde seulement :
// - la page /saisie, qui ne contient AUCUNE donnée (ses données sont dans la
//   copie locale du téléphone, IndexedDB, propre à chaque compte) ;
// - les fichiers du site (/_next/static : code, styles, polices), publics ;
// - la page « Pas de connexion » et l'icône.
// Ainsi le pompiste ouvre la saisie même sans réseau.
const VERSION = "ecarto-v2";
const HORS_LIGNE = "/hors-ligne.html";
const SAISIE = "/saisie";
const FICHIERS = [HORS_LIGNE, "/icones/icone-192.png"];

// Garde la page de saisie ET tous les fichiers qu'elle charge, pour qu'elle
// s'ouvre entièrement sans réseau.
async function garderSaisie(reponse) {
  const cache = await caches.open(VERSION);
  const html = await reponse.clone().text();
  await cache.put(SAISIE, reponse);
  const fichiers = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || [])];
  await Promise.all(
    fichiers.map((f) =>
      cache.match(f).then((deja) => deja || fetch(f).then((r) => (r.ok ? cache.put(f, r) : undefined)).catch(() => {})),
    ),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then(async (cache) => {
      await cache.addAll(FICHIERS);
      // La page de saisie est gardée dès l'installation si on peut la lire
      // (compte connecté) ; sinon elle le sera à la première visite.
      try {
        const r = await fetch(SAISIE, { credentials: "same-origin", redirect: "manual" });
        if (r.ok && r.type === "basic") await garderSaisie(r);
      } catch {}
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((noms) => Promise.all(noms.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const requete = event.request;
  if (requete.method !== "GET") return;
  const url = new URL(requete.url);
  if (url.origin !== self.location.origin) return;

  // Code, styles et polices du site : leur nom change à chaque version,
  // on peut donc les garder sans risque.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(requete).then(
        (enCache) =>
          enCache ||
          fetch(requete).then((r) => {
            if (r.ok) {
              const copie = r.clone();
              caches.open(VERSION).then((c) => c.put(requete, copie));
            }
            return r;
          }),
      ),
    );
    return;
  }

  if (requete.mode !== "navigate") return;

  // Page de saisie : le réseau d'abord (version à jour), la copie sinon.
  if (url.pathname === SAISIE) {
    event.respondWith(
      fetch(requete)
        .then((r) => {
          if (r.ok && !r.redirected && r.type === "basic") event.waitUntil(garderSaisie(r.clone()));
          return r;
        })
        .catch(() => caches.match(SAISIE).then((r) => r || caches.match(HORS_LIGNE)).then((r) => r || Response.error())),
    );
    return;
  }

  // Les autres pages : toujours le réseau, rien n'est gardé.
  event.respondWith(fetch(requete).catch(() => caches.match(HORS_LIGNE).then((r) => r || Response.error())));
});
