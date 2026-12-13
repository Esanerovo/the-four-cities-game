/* global console, document, navigator, URL, window */

(() => {
  if (!('serviceWorker' in navigator)) return;

  const workerUrl = new URL('sw.js', document.currentScript.src);
  navigator.serviceWorker
    .register(workerUrl, { updateViaCache: 'none' })
    .then((registration) => {
      let checking = false;
      const checkForUpdate = async () => {
        if (document.hidden || !navigator.onLine || checking) return;
        checking = true;
        try {
          await registration.update();
        } catch {
          // Keep playing from cache during connection drops and retry on the next check.
        } finally {
          checking = false;
        }
      };

      document.addEventListener('visibilitychange', checkForUpdate);
      window.addEventListener('online', checkForUpdate);
      window.addEventListener('pageshow', (event) => {
        if (event.persisted) void checkForUpdate();
      });
      window.setInterval(checkForUpdate, 60_000);
    })
    .catch((error) => {
      console.warn('Offline game setup could not start.', error);
    });
})();
