/* Runs on the AI visibility checker page. Passes messages between the page and the extension. */
(function () {
  const VERSION = chrome.runtime.getManifest().version;
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (e.source !== window || !d || d.eflotStudio !== 'to-ext') return;
    try {
      chrome.runtime.sendMessage(d.msg, (resp) => {
        void chrome.runtime.lastError;
        window.postMessage({ eflotStudio: 'from-ext', id: d.id, resp: resp || null, version: VERSION }, location.origin);
      });
    } catch (err) {
      window.postMessage({ eflotStudio: 'from-ext', id: d.id, resp: null }, location.origin);
    }
  });
  chrome.runtime.onMessage.addListener((m) => {
    if (m && m.eflotStudio === 'event') window.postMessage({ eflotStudio: 'event', ev: m }, location.origin);
  });
  window.postMessage({ eflotStudio: 'ready', version: VERSION }, location.origin);
})();
