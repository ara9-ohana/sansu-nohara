if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    .then(() => navigator.serviceWorker.ready)
    .then(() => { document.getElementById('offline').textContent = 'オフラインでも あそべるよ'; })
    .catch(() => { document.getElementById('offline').textContent = 'オンラインで あそんでね'; });
}
