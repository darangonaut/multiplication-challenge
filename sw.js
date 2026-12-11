const CACHE_NAME = 'nasobilka-v2.2';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './favicon.png',
  './icon-192.png',
  './icon-512.png',
  'https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600;700&display=swap'
];

// Instalace service workeru a cachování souborů
self.addEventListener('install', function (event) {
  console.log('Service Worker: Instaluji...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) {
        console.log('Service Worker: Cachuji soubory');
        return cache.addAll(urlsToCache);
      })
      .then(function () {
        console.log('Service Worker: Instalace dokončena');
        return self.skipWaiting(); // Aktivuj okamžitě
      })
  );
});

// Aktivace service workeru a smazání starých cache
self.addEventListener('activate', function (event) {
  console.log('Service Worker: Aktivuji...');
  event.waitUntil(
    caches.keys().then(function (cacheNames) {
      return Promise.all(
        cacheNames.map(function (cacheName) {
          // Na GitHub Pages sdílí všechna repa jeden origin (Cache Storage),
          // proto mažeme jen vlastní cache (prefix 'nasobilka-v')
          if (cacheName.indexOf('nasobilka-v') === 0 && cacheName !== CACHE_NAME) {
            console.log('Service Worker: Mažu starou cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(function () {
      console.log('Service Worker: Aktivace dokončena');
      return self.clients.claim(); // Převezmi kontrolu okamžitě
    })
  );
});

// Obsluha požadavků - strategie "Cache First, Network Fallback"
self.addEventListener('fetch', function (event) {
  event.respondWith(
    caches.match(event.request)
      .then(function (response) {
        // Pokud je v cache, vrať z cache
        if (response) {
          console.log('Service Worker: Načítám z cache:', event.request.url);
          return response;
        }

        // Jinak stáhni ze sítě
        console.log('Service Worker: Stahuji ze sítě:', event.request.url);
        return fetch(event.request).then(function (response) {
          // Zkontroluj jestli je odpověď validní
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // Ulož do cache pro příště
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, responseToCache);
          });

          return response;
        });
      })
      .catch(function (error) {
        console.log('Service Worker: Chyba při načítání:', error);
        // Zde můžeš vrátit nějakou offline stránku
      })
  );
});