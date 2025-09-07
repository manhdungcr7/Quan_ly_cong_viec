// version-check.js
// Lightweight client-side version watcher.
// Reads /app-version.json (injected by Service Worker install) and compares with stored value.

(function() {
  const LS_KEY = 'app:version';
  const CHECK_INTERVAL_MS = 60 * 1000; // 1 minute
  let currentVersion = localStorage.getItem(LS_KEY) || null;
  let visibleBanner = null;

  async function fetchVersion() {
    try {
      const res = await fetch('/app-version.json', { cache: 'no-cache' });
      if (!res.ok) return null;
      const data = await res.json();
      return data.version;
    } catch (_) {
      return null;
    }
  }

  function createBanner(newVersion) {
    if (visibleBanner) return; // Already showing.
    const bar = document.createElement('div');
    bar.style.position = 'fixed';
    bar.style.bottom = '0';
    bar.style.left = '0';
    bar.style.right = '0';
    bar.style.zIndex = '2000';
    bar.style.background = '#1f2937';
    bar.style.color = '#fff';
    bar.style.padding = '8px 12px';
    bar.style.display = 'flex';
    bar.style.justifyContent = 'space-between';
    bar.style.alignItems = 'center';
    bar.style.fontSize = '14px';
    bar.innerHTML = `<span>Phiên bản mới (${newVersion}) đã sẵn sàng.</span>`;
    const actions = document.createElement('div');
    const reloadBtn = document.createElement('button');
    reloadBtn.textContent = 'Tải lại';
    reloadBtn.style.background = '#2563eb';
    reloadBtn.style.border = 'none';
    reloadBtn.style.color = '#fff';
    reloadBtn.style.padding = '4px 10px';
    reloadBtn.style.borderRadius = '4px';
    reloadBtn.style.cursor = 'pointer';
    reloadBtn.onclick = () => {
      if (navigator.serviceWorker?.controller) {
        window.location.reload();
      } else {
        window.location.reload();
      }
    };
    const dismissBtn = document.createElement('button');
    dismissBtn.textContent = 'Để sau';
    dismissBtn.style.background = 'transparent';
    dismissBtn.style.border = '1px solid #555';
    dismissBtn.style.color = '#ccc';
    dismissBtn.style.marginLeft = '8px';
    dismissBtn.style.padding = '4px 10px';
    dismissBtn.style.borderRadius = '4px';
    dismissBtn.style.cursor = 'pointer';
    dismissBtn.onclick = () => { bar.remove(); visibleBanner = null; };
    actions.appendChild(reloadBtn);
    actions.appendChild(dismissBtn);
    bar.appendChild(actions);
    document.body.appendChild(bar);
    visibleBanner = bar;
  }

  async function check() {
    const v = await fetchVersion();
    if (!v) return; // offline or not yet available
    if (!currentVersion) {
      currentVersion = v;
      localStorage.setItem(LS_KEY, v);
    } else if (v !== currentVersion) {
      // Show banner and update stored version after reload.
      createBanner(v);
    }
  }

  navigator.serviceWorker?.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'SW_ACTIVATED') {
      check();
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      check();
      setInterval(check, CHECK_INTERVAL_MS);
    });
  } else {
    check();
    setInterval(check, CHECK_INTERVAL_MS);
  }
})();
