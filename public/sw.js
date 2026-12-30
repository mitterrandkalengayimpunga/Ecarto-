// Service worker d'Ecarto.
// Règle : AUCUNE page ni donnée n'est gardée sur l'appareil (ventes, caisses,
// écarts sont confidentiels et propres à chaque compte). Le service worker
// sert seulement à rendre l'application installable et à afficher une page
// « Pas de connexion » au lieu de l'erreur du navigateur quand le réseau manque.
const VERSION = "ecarto-v1";
const HORS_LIGNE = "/hors-ligne.html";
const FICHIERS = [HORS_LIGNE, "/icones/icone-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FICHIERS)));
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
  // Seules les ouvertures de page sont concernées ; tout le reste passe
  // directement par le réseau, sans copie.
  if (requete.method !== "GET" || requete.mode !== "navigate") return;
  event.respondWith(
    fetch(requete).catch(() => caches.match(HORS_LIGNE).then((r) => r || Response.error())),
  );
});
