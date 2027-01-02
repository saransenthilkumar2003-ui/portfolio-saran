/* Used on every page. Links between pages of this site open in the same tab. Links to other websites open in a new tab.
   On the SEO audit and AI visibility checker pages every link opens in a new tab, so a report is not lost. */
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.target || a.hasAttribute('download') || !/^https?:$/.test(a.protocol)) return;
  const host = (h) => h.replace(/^www\./, ''), tool = /^\/(audit|ai-visibility-checker)\/(index\.html)?$/.test(location.pathname);
  const site = host(a.hostname) === host(location.hostname) || host(a.hostname) === 'seobysaran.in';
  if (site && !tool) return;
  /* Sections of the page being read stay where they are. */
  if (a.origin === location.origin && a.pathname === location.pathname && a.search === location.search && a.getAttribute('href').includes('#')) return;
  a.target = '_blank';
  a.relList.add('noopener');
}, true);
