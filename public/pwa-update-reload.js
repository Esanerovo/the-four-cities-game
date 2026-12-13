/* global self, URL */

let replacesActiveWorker = false;
self.addEventListener('install', () => {
  replacesActiveWorker = Boolean(self.registration.active);
});

self.addEventListener('activate', (event) => {
  if (!replacesActiveWorker) return;

  // Reload from the worker so tabs running the old registrar also receive the update.
  const gameUrl = new URL(self.registration.scope);
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      for (const client of clients) {
        const url = new URL(client.url);
        if (url.pathname !== gameUrl.pathname && url.pathname !== gameUrl.pathname + 'index.html')
          continue;

        // The navigation fetch may wait for this activation event to finish.
        void client.navigate(client.url).catch(() => {});
      }
    }),
  );
});
