/* Used on the SEO audit and AI visibility checker. Links to another page open in a new tab, so a running check or a finished report stays open. */
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.target || a.hasAttribute('download') || !/^https?:$/.test(a.protocol)) return;
  const here = a.origin === location.origin && a.pathname === location.pathname && a.search === location.search;
  if (here && a.getAttribute('href').includes('#')) return; /* A section of this page. */
  a.target = '_blank';
  a.relList.add('noopener');
}, true);
