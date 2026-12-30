'use strict';
(() => {
  const status = document.getElementById('offlineState');
  let offlineReady = false;
  const updateStatus = () => {
    status.hidden = false;
    status.textContent = !navigator.onLine ? 'Offline · data stays local' : offlineReady ? 'Ready for offline use' : 'Preparing offline access…';
  };
  if (!('serviceWorker' in navigator) || !['https:', 'http:'].includes(location.protocol) || !window.isSecureContext) {
    status.hidden = false;
    status.textContent = 'Offline access needs HTTPS or localhost';
    return;
  }
  window.addEventListener('online', updateStatus);
  window.addEventListener('offline', updateStatus);
  updateStatus();
  navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'})
    .then(() => navigator.serviceWorker.ready)
    .then(() => { offlineReady = true; updateStatus(); })
    .catch(() => {
      status.hidden = false;
      status.textContent = 'Offline cache unavailable · export backups regularly';
    });
})();
