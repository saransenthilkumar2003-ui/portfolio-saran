// Keeps the blog sidebar inside the window and the current section visible in its list.
(() => {
  const side = document.querySelector('.layout > .side'), list = side?.querySelector('nav ol');
  if (!list) return;
  let current, queued = false;
  const update = () => {
    queued = false;
    side.style.setProperty('--side-top', Math.max(24, side.getBoundingClientRect().top) + 'px');
    const active = list.querySelector('a.active');
    if (!active || active === current) return;
    current = active;
    const a = active.getBoundingClientRect(), l = list.getBoundingClientRect();
    if (a.top < l.top || a.bottom > l.bottom) list.scrollTop += a.top - l.top - (l.height - a.height) / 2;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { current = null; queue(); });
  update();
})();
