if ('serviceWorker' in navigator && window.isSecureContext) {
  const service = navigator.serviceWorker;
  const status = document.getElementById('offline');
  const reload = document.getElementById('reload');
  let switching = false;
  let controller = service.controller;

  service.register('./sw.js', {updateViaCache:'none'}).then(registration => {
    function refresh() {
      const changed = controller && controller !== service.controller;
      const ready = changed || (registration.waiting && registration.active);
      reload.hidden = !ready;
      if (ready) status.textContent = '更新の準備ができました';
      else if (registration.installing) status.textContent = '更新ダウンロード中';
      else if (registration.active?.state === 'activated') status.textContent = 'オフラインでも あそべるよ';
      else status.textContent = 'オンラインで あそんでね';
    }
    function watch() {
      registration.installing?.addEventListener('statechange', refresh);
      refresh();
    }
    service.addEventListener('controllerchange', () => {
      if (switching) return location.reload();
      controller ??= service.controller;
      refresh();
    });
    reload.onclick = () => {
      if (!registration.waiting) return location.reload();
      switching = true;
      reload.disabled = true;
      registration.waiting.postMessage('activate');
    };
    registration.addEventListener('updatefound', watch);
    watch();
    service.ready.then(refresh);
  }).catch(() => {
    status.textContent = controller ? 'オフラインでも あそべるよ' : 'オンラインで あそんでね';
  });
}
