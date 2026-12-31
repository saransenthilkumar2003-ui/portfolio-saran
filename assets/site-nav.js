// Mobile menu for the shared navbar (see site-nav.css).
(() => {
  const toggle = document.querySelector('.sn-toggle');
  const panel = document.getElementById('snMenu');
  if (!toggle || !panel) return;
  const setMenu = open => {
    panel.classList.toggle('show', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => setMenu(!panel.classList.contains('show')));
  panel.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && panel.classList.contains('show')) { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('click', e => {
    if (!panel.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
  });
})();
