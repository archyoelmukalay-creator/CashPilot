const CACHE_NAME = 'cashpilot-cache-v2';
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/favicon.svg',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Inter:wght@300;400;500;600;700&display=swap',
  'https://accounts.google.com/gsi/client'
];

// Install Event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('CashPilot Service Worker: Pre-caching static assets');
        return cache.addAll(PRECACHE_ASSETS);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate Event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('CashPilot Service Worker: Clearing old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event
self.addEventListener('fetch', (event) => {
  // Only handle local or font/script requests, ignore API calls or browser extension resources
  const requestUrl = new URL(event.request.url);
  
  if (
    requestUrl.origin === self.location.origin ||
    requestUrl.hostname.includes('fonts.googleapis.com') ||
    requestUrl.hostname.includes('fonts.gstatic.com') ||
    requestUrl.hostname.includes('accounts.google.com')
  ) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) {
          // Fetch updated version in the background (stale-while-revalidate)
          fetch(event.request).then((networkResponse) => {
            if (networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(event.request, networkResponse);
              });
            }
          }).catch(() => {
            // Silently ignore background fetch errors (e.g. offline)
          });
          return cachedResponse;
        }

        // Network fall back
        return fetch(event.request).then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
            return networkResponse;
          }
          
          // Cache newly fetched assets dynamically
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          
          return networkResponse;
        }).catch((err) => {
          // If completely offline and request is page navigation, return index from cache
          if (event.request.mode === 'navigate') {
            return caches.match('/');
          }
          throw err;
        });
      })
    );
  }
});

// ─── Streak Reminder Notifications scheduling ────────────────

let reminderTimeout = null;

self.addEventListener('message', (event) => {
  if (event.data) {
    if (event.data.type === 'SCHEDULE_REMINDER') {
      const targetTime = event.data.targetTime;
      const options = event.data.options;
      const delay = Math.max(0, targetTime - Date.now());

      if (reminderTimeout) clearTimeout(reminderTimeout);
      
      console.log(`SW: Scheduled reminder in ${Math.round(delay/1000)} seconds.`);
      
      reminderTimeout = setTimeout(() => {
        self.registration.showNotification("Time to Check In! 💸", options);
      }, delay);
    } else if (event.data.type === 'CANCEL_REMINDERS') {
      if (reminderTimeout) {
        clearTimeout(reminderTimeout);
        reminderTimeout = null;
        console.log('SW: Cancelled all scheduled reminders.');
      }
    }
  }
});
