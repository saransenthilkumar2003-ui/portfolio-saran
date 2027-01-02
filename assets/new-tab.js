/* Used on every page. Links to another page open in a new tab, so the page someone is reading (or an SEO report) stays open. */
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.target || a.hasAttribute('download') || !/^https?:$/.test(a.protocol)) return;
  const here = a.origin === location.origin && a.pathname === location.pathname && a.search === location.search;
  /* Sections of this page stay here. A link to the page itself opens a new tab only on the tools, where reloading would lose a report. */
  if (here && (a.getAttribute('href').includes('#') || !/^\/(audit|ai-visibility-checker)\/$/.test(location.pathname))) return;
  a.target = '_blank';
  a.relList.add('noopener');
}, true);
