// sw.js - Service Worker for Offline Caching

const APP_SHELL_CACHE_NAME = 'gemini-lyrics-finder-shell-v1';
const DYNAMIC_CACHE_NAME = 'gemini-lyrics-finder-dynamic-v1';

// These are the core files that make up the application's "shell".
const urlsToCache = [
  '/',
  '/index.html',
  '/placeholder.svg',
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap'
];

// Install event: opens the cache and adds the core app shell files to it.
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE_NAME)
      .then(cache => {
        console.log('Opened app shell cache');
        return cache.addAll(urlsToCache);
      })
  );
});

// Activate event: cleans up old caches to ensure the user gets the latest version.
self.addEventListener('activate', event => {
  const cacheWhitelist = [APP_SHELL_CACHE_NAME, DYNAMIC_CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Fetch event: intercepts network requests.
self.addEventListener('fetch', event => {
  // We don't cache POST requests or API calls to Google's backend.
  if (event.request.method !== 'GET' || event.request.url.includes('generativelanguage.googleapis.com')) {
    // Let the browser handle it without interception.
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache hit - return response from cache.
        if (response) {
          return response;
        }

        // Not in cache - fetch from network.
        return fetch(event.request).then(
          (networkResponse) => {
            // A more permissive caching strategy to improve offline experience.
            // We cache successful responses (status 200) AND opaque responses.
            // Opaque responses are for cross-origin assets without CORS, like many
            // images or audio files found on the web. Caching them is necessary
            // for a rich offline experience, despite the small risk of caching
            // an error response.
            if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
              // IMPORTANT: Clone the response. A response is a stream
              // and must be cloned to be consumed by both the cache and the browser.
              const responseToCache = networkResponse.clone();
              
              caches.open(DYNAMIC_CACHE_NAME)
                .then(cache => {
                  cache.put(event.request, responseToCache);
                });
            }
            
            // Return the original network response to the page.
            return networkResponse;
          }
        ).catch(error => {
          // If the fetch fails (e.g., user is offline and the item is not in cache),
          // the request will fail. The browser will handle showing a broken image
          // or an audio player error, which is the expected behavior.
          console.error('Service Worker fetch failed:', event.request.url, error);
          // Re-throw the error to ensure the browser knows the request failed.
          throw error;
        });
      })
    );
});