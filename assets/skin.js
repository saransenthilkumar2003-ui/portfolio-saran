/* Decoration for skin.css: rings, floating cards, scroll line and gentle fade-in. All of it is hidden from screen readers. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const add = (host, html) => { const t = document.createElement('template'); t.innerHTML = html; host.append(...t.content.children); };

  const bar = $('.sn-shell') || $('.nav-shell');
  if (bar) {
    add(bar, '<span class="sk-line" aria-hidden="true"></span>');
    const line = bar.lastElementChild; let due = 0;
    const draw = () => { due = 0; const d = document.documentElement, h = d.scrollHeight - innerHeight; line.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')'; };
    addEventListener('scroll', () => { if (!due) due = requestAnimationFrame(draw); }, { passive: true }); draw();
  }

  const rings = (el, x, y, sizes) => {
    if (!el) return; el.classList.add('sk-host');
    add(el, '<div class="sk-rings" aria-hidden="true" style="left:' + x + ';top:' + y + '">' + sizes.map((d, i) => '<i style="--d:' + d + 'px;--o:' + [.34, .22, .13][i] + ';--w:' + i * .5 + 's"></i>').join('') + '</div>');
  };
  rings($('.premium-intro'), '50%', '62%', [780, 980, 1200]);
  rings($('.portrait-frame') && $('.portrait-frame').parentElement, $('.hero-grid') ? '84%' : '50%', '48%', [560, 700, 860]);
  rings($('.vt-hero') || $('#auditForm') && $('#top'), '50%', '56%', [800, 980, 1180]);

  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const lens = '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', spark = '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>', talk = '<path d="M4 4h16v12H8l-4 4z"/>';
  document.querySelectorAll('.portrait-frame,.portrait-box').forEach(f => add(f, '<div class="sk-find" aria-hidden="true"><span>' + svg(lens) + 'SEO expert in Bengaluru</span><i>' + svg(lens) + svg(spark) + svg('<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2"/>') + svg(talk) + '</i></div><svg class="sk-burst" aria-hidden="true" viewBox="0 0 46 46" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M6 22 3 6M18 26 26 8M26 36l16-7"/></svg>'));

  const hero = $('.premium-intro');
  if (hero) {
    const chip = (pos, w, icon, a, b) => '<div class="sk-chip" aria-hidden="true" style="' + pos + ';--w:' + w + 's">' + svg(icon) + '<span><b>' + a + '</b><small>' + b + '</small></span></div>';
    add(hero, chip('left:-96px;top:56%', 0, '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', 'Searched on Google', 'Looking for help') +
      chip('right:-112px;top:54%', -2, '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>', 'Asked an AI', 'Comparing options') +
      chip('right:-40px;top:78%', -4, '<path d="M4 4h16v12H8l-4 4z"/>', 'Sent an enquiry', 'Ready to talk'));
  }

  if (calm || !('IntersectionObserver' in window)) return;
  const cards = [...document.querySelectorAll('.stat-card,.brand-tile,.service-card,.home-project-mini,.review-card,.blog-card,.home-tool-card,.kpi-cell,.scope-card,.sys-card,.chan-card,.gallery-card,.study-card,.grid-card')].filter(c => c.getBoundingClientRect().top > innerHeight);
  const io = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.remove('sk-wait'); } }), { rootMargin: '0px 0px -40px' });
  cards.forEach(c => { c.classList.add('sk-wait'); io.observe(c); });
})();
