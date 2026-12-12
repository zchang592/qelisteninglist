if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const base = import.meta.env.BASE_URL;
  navigator.serviceWorker
    .register(base + 'sw.js', { scope: base, updateViaCache: 'none' })
    .then((reg) => {
      function notify(worker: ServiceWorker) {
        if (!navigator.serviceWorker.controller || document.querySelector('.od-toast')) return;
        const button = document.createElement('button');
        button.textContent = '新版本可用 · 刷新';
        button.className = 'button od-toast';
        button.onclick = () => {
          navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
            once: true,
          });
          worker.postMessage('activate');
        };
        document.body.append(button);
      }
      if (reg.waiting) notify(reg.waiting);
      reg.onupdatefound = () => {
        const worker = reg.installing;
        if (worker)
          worker.onstatechange = () => {
            if (worker.state === 'installed') notify(worker);
          };
      };
    })
    .catch(() => console.warn('Offline cache unavailable'));
}
