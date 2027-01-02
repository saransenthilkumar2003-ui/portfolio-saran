
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const hasGSAP = !!(window.gsap && window.ScrollTrigger);
const hasThree = !!window.THREE;
if (!hasGSAP) root.classList.add('no-motion');

/* ======================= DATA (from seobysaran.netlify.app) ======================= */
const WORK = [
  { title:'SEO Studio and automation', client:'Eflot', url:'https://eflot.com/', type:'SEO tools',
    desc:'Eflot SEO Studio: 38 SEO and AI search tools in one sign-in, plus automated indexing, rank and AI citation checks.',
    tags:['38 tools','Automation','AEO & GEO'],
    cover:{ bg:'#0072E3', ink:'#fff', k:'38 tools · one sign-in', m:'SEO<br><em class="serif">Studio</em>', deco:'gear' } },
  { title:'Large-scale content audit', client:'Eflot', url:'https://eflot.com/', type:'Content audit',
    desc:'Sorted ~699 blog URLs by search performance into retain, redirect or review.',
    tags:['~699 URLs','Retain','Redirect'],
    cover:{ bg:'#FF2E0F', ink:'#fff', k:'Blog URLs reviewed', m:'~699', deco:'rows' } },
  { title:'Local SEO', client:'Eflot', url:'https://eflot.com/', type:'Local SEO',
    desc:'Location landing pages, local keywords, metadata and local content.',
    tags:['Location pages','Local keywords','Metadata'],
    cover:{ bg:'#FFB200', ink:'#141414', k:'Location pages', m:'Local<br><em class="serif">SEO</em>', deco:'pin' } },
  { title:'Content strategy', client:'Proplilly', type:'Content strategy',
    desc:'5 categories and 13 subcategories, planned across TOFU, MOFU and BOFU.',
    tags:['5 categories','13 subcategories','Funnel'],
    cover:{ bg:'#141414', ink:'#fff', k:'5 categories · 13 subcategories', m:'TOFU<br>MOFU<br><em class="serif">BOFU</em>', deco:'funnel' } },
  { title:'Product SEO', client:'Rubixe', type:'Product SEO',
    desc:'Keyword and competitor research, and SEO content for AI product pages.',
    tags:['Keywords','Competitors','Product pages'],
    cover:{ bg:'#AB54F7', ink:'#fff', k:'AI product pages', m:'Product<br><em class="serif">SEO</em>', deco:'spark' } },
  { title:'UI/UX and websites', client:'Digital Dose and independent work', type:'Design and build',
    desc:'HarvestHub grocery app, from research to Figma prototype, and a responsive real estate site.',
    tags:['UX research','Figma','Real estate site'],
    cover:{ bg:'#00AA3C', ink:'#fff', k:'App · website', m:'UI/UX<br><em class="serif">& web</em>', deco:'screens' } },
];
const STEPS = [
  ['Research','Understand the business, then audit the site, competitors and keywords.'],
  ['Strategy','An SEO roadmap, site structure and a prioritised action plan.'],
  ['Design & build','Wireframes, prototypes and fast, responsive WordPress sites.'],
  ['Optimise','Launch, measure and keep improving.'],
];
const BOARD_COLORS = [['#FF2E0F',0],['#0072E3',0],['#FFB200',1],['#141414',0]];
const CHAPTERS = [
  ['May 2026 – Present','SEO Executive (On-Page SEO Specialist)','Eflot',true],
  ['Oct 2025 – May 2026','Assistant Marketing Team Lead','ShikshaVertex'],
  ['May 2025 – Feb 2026','SEO Intern → Junior SEO Specialist','Skywonder GPS · remote'],
  ['May 2024 – Sep 2025','Business Development Associate → Executive','Corizo'],
  ['2024','UI/UX Design Intern','Digital Dose'],
  ['2020 – 2024','B.E. Computer Science and Engineering','Kongu Engineering College, Erode'],
];
const pad = n => String(n).padStart(2, '0');
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;');

/* ======================= BUTTONS: build roll label + magnetic ======================= */
$$('a.btn, button.btn').forEach(b => {
  const label = b.textContent.trim();
  b.innerHTML = `<span class="fill" aria-hidden="true"></span><span class="lw"><span class="ls"><span class="lb">${esc(label)}</span><span class="lb" aria-hidden="true">${esc(label)}</span></span></span>` + (b.hasAttribute('data-arrow') ? '<span class="arrow" aria-hidden="true">→</span>' : '');
  if (b.target === '_blank' && !b.hasAttribute('aria-label')) b.setAttribute('aria-label', label + ' (opens in a new tab)');
  if (hasGSAP && fine && !reduced) {
    const bx = gsap.quickTo(b, 'x', { duration: .4, ease: 'power3.out' });
    const by = gsap.quickTo(b, 'y', { duration: .4, ease: 'power3.out' });
    b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * .18); by((e.clientY - r.top - r.height / 2) * .26); });
    b.addEventListener('mouseleave', () => { bx(0); by(0); });
  }
});

/* ======================= BUILD DYNAMIC CONTENT ======================= */
// work cards
const DECO = {
  gear:'<svg class="deco" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".35"><circle cx="50" cy="50" r="16"/><circle cx="50" cy="50" r="30" stroke-dasharray="6 6"/><circle cx="50" cy="50" r="44" stroke-dasharray="2 7"/></svg>',
  rows:'<svg class="deco" viewBox="0 0 100 100" fill="currentColor" opacity=".22"><rect x="20" y="14" width="70" height="7" rx="3"/><rect x="20" y="28" width="52" height="7" rx="3"/><rect x="20" y="42" width="64" height="7" rx="3"/><rect x="20" y="56" width="40" height="7" rx="3"/><rect x="20" y="70" width="58" height="7" rx="3"/></svg>',
  pin:'<svg class="deco" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"><path d="M60 20c-12 0-21 9-21 21 0 16 21 37 21 37s21-21 21-37c0-12-9-21-21-21z"/><circle cx="60" cy="41" r="7"/></svg>',
  funnel:'<svg class="deco" viewBox="0 0 100 100" fill="currentColor" opacity=".25"><rect x="18" y="18" width="70" height="14" rx="4"/><rect x="30" y="38" width="46" height="14" rx="4"/><rect x="42" y="58" width="22" height="14" rx="4"/></svg>',
  spark:'<svg class="deco" viewBox="0 0 100 100" fill="currentColor" opacity=".3"><path d="M60 14l5 19 19 5-19 5-5 19-5-19-19-5 19-5z"/><path d="M30 56l3 10 10 3-10 3-3 10-3-10-10-3 10-3z"/></svg>',
  screens:'<svg class="deco" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".4"><rect x="34" y="12" width="56" height="40" rx="4"/><rect x="16" y="28" width="22" height="42" rx="5"/></svg>',
};
const track = $('#track');
track.innerHTML = WORK.map((p, i) => `<article class="card" style="z-index:${100 - i}"><div class="inner">
  <div class="cover" style="background:${p.cover.bg};color:${p.cover.ink}">${DECO[p.cover.deco]}<span class="k">${p.cover.k}</span><span class="m">${p.cover.m}</span></div>
  <div class="meta"><h3>${p.title}</h3><p class="client">${p.client}</p><p class="desc">${p.desc}</p>
  <p class="tags">${p.tags.join(' · ').toUpperCase()}</p>
  <div class="foot"><span>${p.type}</span>${p.url ? `<a href="${p.url}" target="_blank" rel="noopener nofollow">${p.url.replace(/^https?:\/\/|\/$/g, '')} ↗</a>` : '<span>' + pad(i + 1) + '</span>'}</div></div>
</div></article>`).join('');
$('#wTot').textContent = pad(WORK.length);
$('#dots').innerHTML = WORK.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('');

// process deck
const deck = $('#deck');
deck.innerHTML = STEPS.map((s, i) => `<article class="board${BOARD_COLORS[i][1] ? ' light' : ''}" style="background:${BOARD_COLORS[i][0]};z-index:${50 - i}">
  <div class="strip"><b>${pad(i + 1)}</b>${s[0]}<span>Step ${i + 1} of ${STEPS.length}</span></div>
  <div class="body"><h3>${s[0]}</h3><p>${s[1]}</p></div></article>`).join('');
$('#pnav').innerHTML = STEPS.map((s, i) => `<button data-i="${i}" class="${i ? '' : 'on'}">${pad(i + 1)} ${s[0]}</button>`).join('');

// journey chapters
const CHAP_COLORS = ['#FF6A00', '#0072E3', '#FF2E0F', '#AB54F7', '#00AA3C', '#FFB200'];
$('#chapters').innerHTML = CHAPTERS.map((c, i) => `<article class="chap" style="--cc:${CHAP_COLORS[i % CHAP_COLORS.length]}"><span class="yr">${c[0]}</span><h3>${c[1]}</h3><p class="org">${c[2]}</p>${c[3] ? '<p class="now"><i class="live" style="background:var(--lav)"></i>Current role</p>' : ''}</article>`).join('');
$('#ticks').innerHTML = CHAPTERS.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('');
$('#jList').innerHTML = CHAPTERS.map(c => `<li><span>${c[0]}</span><div><h3>${c[1]}</h3><p>${c[2]}</p></div></li>`).join('');


/* ======================= NAV / MENU / COPY ======================= */
const nav = $('#nav'), burger = $('#burger'), sheet = $('#sheet');
const setMenu = open => {
  burger.classList.toggle('open', open); burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (open) { sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add('open')); }
  else { sheet.classList.remove('open'); setTimeout(() => { if (!sheet.classList.contains('open')) sheet.hidden = true; }, 350); }
};
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
const toast = $('#toast');
const say = msg => { toast.textContent = msg; toast.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('on'), 2200); };
$('#copyBtn') && $('#copyBtn').addEventListener('click', async e => {
  const v = e.currentTarget.dataset.copy;
  try { await navigator.clipboard.writeText(v); say('Email copied: ' + v); } catch { say(v); }
});

const FRAMES = [
  ['assets/archive-01.webp', 0.749, 'Corizo office building in Bengaluru at night'],
  ['assets/archive-02.webp', 1.504, 'Team celebration at the office'],
  ['assets/archive-03.webp', 0.749, 'ShikshaVertex office entrance'],
  ['assets/archive-04.webp', 0.75, 'Two colleagues at the office'],
  ['assets/archive-05.webp', 2.222, 'Team session at the office'],
  ['assets/archive-06.webp', 0.563, 'ShikshaVertex Hall of Fame trophy and certificate, Team Pegasus, Jan to Mar 2026'],
  ['assets/archive-07.webp', 1.778, 'Team with the ShikshaVertex Hall of Fame trophy'],
  ['assets/archive-08.webp', 1.818, 'The whole team together at the office'],
  ['assets/archive-09.webp', 1.333, 'Onam celebration with the team'],
  ['assets/archive-10.webp', 1.0, 'Onam celebration at the office'],
  ['assets/archive-11.webp', 1.333, 'Night out with colleagues'],
  ['assets/archive-12.webp', 2.222, 'Team session at the office'],
  ['assets/archive-13.webp', 1.333, 'Onam celebration at the office'],
  ['assets/archive-14.webp', 1.634, 'Sticky-note wall from the ShikshaVertex sales floor'],
];
const wallEl = $('#wall');
const wallCols = () => innerWidth >= 1100 ? 4 : innerWidth >= 700 ? 3 : 2;
let wallN = 0;
function buildWall() {
  const n = wallCols(); if (n === wallN) return false; wallN = n;
  const cols = Array.from({ length: n }, () => []);
  FRAMES.forEach((f, i) => cols[i % n].push(f));
  wallEl.style.setProperty('--cols', n);
  wallEl.innerHTML = cols.map(col => `<div class="wcol"><div class="wcolIn">${[...col, ...col, ...col, ...col].map((f, i) =>
    `<figure class="tile" style="--ar:${f[1]}"${i >= col.length ? ' aria-hidden="true"' : ''}><img src="${f[0]}" alt="${i < col.length ? f[2] : ''}" draggable="false"></figure>`).join('')}</div></div>`).join('');
  return true;
}
buildWall();
// decode every photo up front so no tile paints blank the first time it drifts into view
FRAMES.forEach(f => { const im = new Image(); im.src = f[0]; if (im.decode) im.decode().catch(() => {}); });
$('#arCount').textContent = pad(FRAMES.length) + ' Frames';

/* ======================= SCENE GEOMETRY ======================= */
// dwell: every normal section stays fully in view for a stretch of scroll before the next one rises over it
const DWELL = .4;
$$('main > .hold:not(.pinned)').forEach(h => {
  if (h.nextElementSibling && h.nextElementSibling.classList.contains('runway')) return;
  h.dataset.runway = DWELL;
  h.insertAdjacentHTML('afterend', '<div class="runway dwell" aria-hidden="true"></div>');
});
const holds = $$('main > .hold');
const runways = $$('main > .runway');
const desktop = () => innerWidth > 1000;
function layoutScenes() {
  holds.forEach(h => {
    const rw = +h.dataset.runway || 0;
    const r = h.nextElementSibling && h.nextElementSibling.classList.contains('runway') ? h.nextElementSibling : null;
    if (r) r.style.height = (rw * innerHeight) + 'px';
    if (!h.classList.contains('pinned')) {
      // tall frames scroll fully, then hold at their bottom edge while the next one rises
      h.style.top = Math.min(0, innerHeight - h.offsetHeight) + 'px';
    }
  });
}
layoutScenes();
const docY = el => el.getBoundingClientRect().top + scrollY;

/* ======================= SMOOTH SCROLL =======================
   Slow, glidey scrolling: each wheel step travels less (wheelMultiplier) and the page eases
   towards it more gently (lower lerp), so sections drift past instead of jumping. */
let lenis = null;
if (hasGSAP) gsap.registerPlugin(ScrollTrigger);
if (hasGSAP && window.Lenis && !reduced) {
  lenis = new Lenis({ lerp: .06, wheelMultiplier: .65, smoothWheel: true, touchMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const goTo = y => {
  setMenu(false);
  if (lenis) lenis.scrollTo(y, { duration: Math.min(2.4, 1.2 + Math.abs(y - scrollY) / 6000), easing: easeInOut, force: true });
  else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
};

/* ======================= SECTION SNAP =======================
   One scroll or swipe = glide to the next stop and stay there. Stops are every section start; animated
   scenes stop on each of their stages; long sections get a stop every screen (80% of one on narrow
   screens) so nothing is skipped. Mouse wheel, keyboard and touch. */
const SNAP_GAP = 220;                          // ms of quiet that separates one wheel gesture from the next
let snapBusy = false, lastSnapWheel = 0;
const snapOn = () => !!lenis;
const snapStops = () => {
  const vh = innerHeight, max = document.documentElement.scrollHeight - vh, stops = [];
  const step = innerWidth <= 1000 ? vh * .8 : vh;
  $$('main > .anchor').forEach(el => {
    const A = Math.round(el.getBoundingClientRect().top + scrollY), hold = el.nextElementSibling;
    stops.push(A);
    if (!hold) return;
    const r = hold.nextElementSibling, rw = r && r.classList.contains('runway') ? r.offsetHeight : 0;
    if (hold.classList.contains('pinned') && rw > 0) {
      // animated scene: data-stops = exact progress points, data-snap = how many even steps, else one per screen
      if (hold.dataset.stops) hold.dataset.stops.split(',').forEach(f => stops.push(Math.round(A + rw * +f)));
      else { const n = hold.dataset.snap !== undefined ? +hold.dataset.snap : Math.round(rw / vh); for (let k = 1; k <= n; k++) stops.push(Math.round(A + rw * k / n)); }
    } else {
      // tall section: stops down to where its bottom edge is in view
      const extra = hold.offsetHeight - vh;
      if (extra > vh * .15) { const n = Math.ceil(extra / step); for (let k = 1; k <= n; k++) stops.push(Math.round(A + extra * k / n)); }
    }
  });
  stops.push(max);
  return [...new Set(stops.filter(y => y <= max))].sort((x, y) => x - y);
};
const snapTo = dir => {
  const y = lenis.animatedScroll, stops = snapStops();
  const t = dir > 0 ? stops.find(p => p > y + 4) : [...stops].reverse().find(p => p < y - 4);
  if (t === undefined) return;
  const d = Math.min(2.6, Math.max(1.05, Math.abs(t - y) / innerHeight * .42));   // longer glides take a little longer
  snapBusy = true; clearTimeout(snapTo.t); snapTo.t = setTimeout(() => { snapBusy = false; }, d * 1000 + 400);
  lenis.scrollTo(t, { duration: d, easing: easeInOut, force: true, lock: true, onComplete: () => { snapBusy = false; } });
};
if (lenis) {
  addEventListener('wheel', e => {
    if (!snapOn() || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;   // leave pinch-zoom and sideways scrolls alone
    e.preventDefault(); e.stopPropagation();                                          // the snap drives the page, not Lenis
    const now = performance.now(), fresh = now - lastSnapWheel > SNAP_GAP;
    lastSnapWheel = now;
    if (fresh && !snapBusy && Math.abs(e.deltaY) > 2) snapTo(Math.sign(e.deltaY));
  }, { capture: true, passive: false });
  addEventListener('keydown', e => {
    if (!snapOn() || (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'))) return;
    const dir = ['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.shiftKey ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey) ? -1 : 0;
    if (!dir) return;
    e.preventDefault(); e.stopPropagation();
    if (!snapBusy) snapTo(dir);
  }, { capture: true });
  // touch: a vertical swipe glides to the next stop; sideways swipes (project cards) and the ID card are left alone
  let ty = null, tx = 0, vertical = false;
  addEventListener('touchstart', e => {
    ty = null;
    if (e.touches.length !== 1 || !sheet.hidden || (e.target.closest && e.target.closest('.idcard,input,textarea,select'))) return;
    ty = e.touches[0].clientY; tx = e.touches[0].clientX; vertical = false;
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (ty === null) return;
    const dy = ty - e.touches[0].clientY, dx = tx - e.touches[0].clientX;
    if (!vertical) {
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 6) { ty = null; return; }      // sideways: native scroll
      vertical = true;
    }
    if (e.cancelable) e.preventDefault();                                             // vertical: the snap moves the page
  }, { passive: false });
  addEventListener('touchend', e => {
    if (ty === null) return;
    const dy = ty - e.changedTouches[0].clientY; ty = null;
    if (Math.abs(dy) > 28 && !snapBusy) snapTo(Math.sign(dy));
  }, { passive: true });
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const id = a.getAttribute('href').slice(1);
  const t = id === 'top' ? null : document.getElementById(id === 'main' ? 'home' : id);
  if (id && !t && id !== 'top') return;
  e.preventDefault();
  goTo(t ? docY(t) : 0);
});

/* nav state: condensed after scroll + scroll-spy by anchor position */
const spyLinks = $$('.links a[data-spy]');
const spyIds = spyLinks.map(a => a.dataset.spy);
const toTop = $('#toTop');
toTop.addEventListener('click', () => goTo(0));
function onScroll() {
  nav.classList.toggle('scrolled', scrollY > 40);
  toTop.classList.toggle('on', scrollY > docY(document.getElementById('home')) + innerHeight * .6);
  let cur = null, best = -Infinity;
  const probe = scrollY + innerHeight * .5;
  spyIds.forEach(id => { const el = document.getElementById(id); if (!el) return; const y = docY(el); if (y <= probe && y > best) { best = y; cur = id; } });
  const hero = document.getElementById('home');
  if (scrollY < docY(hero) - innerHeight * .5) cur = null;
  spyLinks.forEach(a => { const on = a.dataset.spy === cur; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* progress of a pinned scene across its runway */
const runwayFor = name => $(`.runway[data-for="${name}"]`);
const sceneST = (name, opts) => ScrollTrigger.create(Object.assign({ trigger: runwayFor(name), start: 'top bottom', end: 'bottom bottom', invalidateOnRefresh: true }, opts));

/* ======================= 01 INTRO TUNNEL (Three.js) ======================= */
function initTunnel() {
  const frame = $('#introFrame'), canvas = $('#tunnel');
  if (!hasThree) { root.classList.add('no-webgl'); return; }
  const compact = matchMedia('(max-width: 1000px), (hover: none) and (pointer: coarse)').matches;
  const GRID = compact ? 3 : 4, NUM = compact ? 11 : 15, DEPTH = 1, W = 2, H = 1.8, R = .003;
  const FOG_FAR = NUM * DEPTH * .95;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch (e) { root.classList.add('no-webgl'); return; }
  renderer.setPixelRatio(Math.min(compact ? 1.5 : 2, devicePixelRatio || 1));
  const bg = new THREE.Color('#0a0a0c'), white = new THREE.Color('#ffffff');
  const scene = new THREE.Scene(); scene.background = bg.clone();
  const fog = new THREE.Fog(bg.clone(), .01, FOG_FAR); scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(45, 1, .1, 1000);
  const lineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#9a9aa0'), transparent: true, opacity: .5 });
  const COLORS = ['#FF6A00', '#AB54F7', '#FF2E0F', '#0072E3', '#00AA3C', '#FFB200'];
  const colorMats = COLORS.map(c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c), side: THREE.DoubleSide }));
  // poster textures drawn in canvas: the vocabulary of the work, no stock imagery
  const POSTERS = [
    ['#FF2E0F', '#fff', '#1', 'Google position'], ['#ffffff', '#141414', 'AEO', 'Answer engines'],
    ['#0072E3', '#fff', 'GEO', 'Generative engines'], ['#FFB200', '#141414', 'Ts', 'Technical SEO'],
    ['#141414', '#FF6A00', 'CWV', 'Core Web Vitals'], ['#AB54F7', '#fff', 'AI ✓', 'Named by AI'],
    ['#ffffff', '#FF2E0F', '~699', 'URLs audited'], ['#00AA3C', '#fff', 'Wp', 'WordPress'],
  ];
  const posterMats = POSTERS.map(([b, f, big, small]) => {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = b; x.fillRect(0, 0, 512, 512);
    x.fillStyle = f; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.font = '900 170px Inter, Arial, sans-serif'; x.fillText(big, 36, 330);
    x.globalAlpha = .7; x.font = '800 34px Inter, Arial, sans-serif'; x.fillText(small.toUpperCase(), 40, 420);
    x.globalAlpha = .35; x.fillRect(40, 60, 70, 8);
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
  });
  const hw = W / 2, hh = H / 2, colW = W / GRID, rowH = H / GRID;
  const geoFloor = new THREE.PlaneGeometry(colW, DEPTH), geoWall = new THREE.PlaneGeometry(DEPTH, rowH);
  const tubeGeo = (a, b) => new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, R, 6);
  const gZ = tubeGeo(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -DEPTH));
  const gX = tubeGeo(new THREE.Vector3(0, 0, 0), new THREE.Vector3(W, 0, 0));
  const gY = tubeGeo(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, H, 0));
  const tube = (g, x, y) => { const m = new THREE.Mesh(g, lineMat); m.position.set(x, y, 0); return m; };
  const SLOTS = [];
  const z0 = -DEPTH / 2;
  for (let i = 0; i < GRID; i++) {
    const x = -hw + i * colW + colW / 2;
    SLOTS.push([geoFloor, [x, -hh, z0], [-Math.PI / 2, 0, 0]]);
    SLOTS.push([geoFloor, [x, hh, z0], [Math.PI / 2, 0, 0]]);
  }
  for (let i = 0; i < GRID; i++) {
    const y = -hh + i * rowH + rowH / 2;
    SLOTS.push([geoWall, [-hw, y, z0], [0, Math.PI / 2, 0]]);
    SLOTS.push([geoWall, [hw, y, z0], [0, -Math.PI / 2, 0]]);
  }
  let ci = 0, pi = 0, pop = 0;
  const populate = g => {
    const takes = pop++ % 2 === 0;
    g.userData.slabs.forEach(s => {
      if (!takes || Math.random() > .5) { s.visible = false; return; }
      s.visible = true;
      s.material = Math.random() > .5 ? colorMats[(5 * ci++) % colorMats.length] : posterMats[(3 * pi++) % posterMats.length];
    });
  };
  const segs = [];
  for (let n = 0; n < NUM; n++) {
    const g = new THREE.Group(); g.position.z = -n * DEPTH;
    for (let i = 0; i <= GRID; i++) { const x = -hw + i * colW; g.add(tube(gZ, x, -hh)); g.add(tube(gZ, x, hh)); }
    for (let i = 1; i < GRID; i++) { const y = -hh + i * rowH; g.add(tube(gZ, -hw, y)); g.add(tube(gZ, hw, y)); }
    g.add(tube(gX, -hw, -hh)); g.add(tube(gX, -hw, hh)); g.add(tube(gY, -hw, -hh)); g.add(tube(gY, hw, -hh));
    g.userData.slabs = SLOTS.map(([geo, p, r]) => { const m = new THREE.Mesh(geo, colorMats[0]); m.position.set(...p); m.rotation.set(...r); m.visible = false; g.add(m); return m; });
    populate(g); scene.add(g); segs.push(g);
  }
  // typography mask: the world is seen through the name
  const buildMask = () => {
    const w = Math.max(1, frame.clientWidth), h = Math.max(1, frame.clientHeight), dpr = Math.min(2, devicePixelRatio || 1);
    const m = document.createElement('canvas'); m.width = w * dpr | 0; m.height = h * dpr | 0;
    const x = m.getContext('2d'); x.scale(dpr, dpr);
    const text = 'SARAN';
    let size = h * .62;
    x.font = `900 ${size}px Inter, Arial, sans-serif`;
    if ('letterSpacing' in x) x.letterSpacing = '-0.04em';
    size = Math.min(size, size * (w * .92) / Math.max(1, x.measureText(text).width));
    x.font = `900 ${size}px Inter, Arial, sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000';
    x.fillText(text, w / 2, h / 2 + size * .04);
    const url = m.toDataURL('image/png');
    ['maskImage', 'webkitMaskImage'].forEach(k => canvas.style[k] = `url(${url})`);
    ['maskSize', 'webkitMaskSize'].forEach(k => canvas.style[k] = '100% 100%');
    ['maskRepeat', 'webkitMaskRepeat'].forEach(k => canvas.style[k] = 'no-repeat');
  };
  const resize = () => {
    const w = Math.max(1, frame.clientWidth), h = Math.max(1, frame.clientHeight);
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false); buildMask();
    if (reduced || !hasGSAP) renderer.render(scene, camera);
  };
  new ResizeObserver(resize).observe(frame); resize();
  document.fonts && document.fonts.ready.then(buildMask);
  if (reduced || !hasGSAP) { renderer.render(scene, camera); $('#introProg').style.display = 'none'; return; }

  let progress = 0, travel = 0, idle = 0, mx = 0, my = 0, shown = 1, raf = 0, last = 0, running = false;
  frame.addEventListener('pointermove', e => { const r = frame.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width - .5) * 2; my = ((e.clientY - r.top) / r.height - .5) * 2; });
  frame.addEventListener('pointerleave', () => { mx = my = 0; });
  const fill = $('#introFill'), nowEl = $('#introNow'), prog = $('#introProg'), hint = $('#introHint');
  const animate = now => {
    if (!running) return; raf = requestAnimationFrame(animate);
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60; last = now;
    idle += 5 * dt;
    const target = Math.pow(progress, 1.35) * 1050 + idle;
    travel += (target - travel) * .07;
    camera.position.z += .1 * (-.05 * travel - camera.position.z);
    camera.position.x += (mx * .11 - camera.position.x) * .06;
    camera.position.y += (-my * .07 - camera.position.y) * .06;
    const span = NUM * DEPTH, z = camera.position.z;
    segs.forEach(s => {
      if (s.position.z > z + DEPTH) { s.position.z = Math.min(...segs.map(q => q.position.z)) - DEPTH; populate(s); }
      else if (s.position.z < z - span - DEPTH) { s.position.z = Math.max(...segs.map(q => q.position.z)) + DEPTH; populate(s); }
    });
    const k = gsap.utils.clamp(0, 1, (progress - .78) / .22);
    const e = k * k * (3 - 2 * k);
    scene.background.copy(bg).lerp(white, e); fog.color.copy(bg).lerp(white, e);
    fog.far = FOG_FAR - (FOG_FAR - 2.2) * e; lineMat.opacity = .5 * (1 - e);
    const rel = gsap.utils.clamp(0, 1, (progress - .9) / .1);
    canvas.style.opacity = 1 - rel; prog.style.opacity = 1 - rel;
    hint.style.opacity = Math.max(0, 1 - progress * 6) * (1 - rel);
    renderer.render(scene, camera);
  };
  const start = () => { if (running) return; running = true; last = 0; raf = requestAnimationFrame(animate); };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  sceneST('intro', {
    scrub: true,
    onUpdate: s => {
      progress = s.progress;
      fill.style.transform = `scaleX(${s.progress})`;
      const st = Math.min(6, 1 + Math.floor(s.progress * 6));
      if (st !== shown) { shown = st; nowEl.textContent = pad(st); }
    },
  });
  new IntersectionObserver(([en]) => en.isIntersecting ? start() : stop()).observe(frame);
  start();
}

/* ======================= 04 JOURNEY — light cables ======================= */
function initJourney() {
  const section = $('#journey'), frame = $('#jFrame'), canvas = $('#cables');
  const makeStatic = () => { section.classList.add('static'); $('.hold.keep[data-runway="6"]').classList.remove('pinned', 'keep'); const r = runwayFor('journey'); r.style.display = 'none'; r.dataset.off = '1'; };
  if (reduced || !hasGSAP || !hasThree) { makeStatic(); return; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); } catch (e) { makeStatic(); return; }
  const compact = innerWidth <= 1000;
  renderer.setPixelRatio(Math.min(compact ? 1.5 : 2, devicePixelRatio || 1));
  renderer.setClearColor('#07060f');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, .05, 100); camera.position.set(0, 0, 1.2);
  const group = new THREE.Group(); scene.add(group);
  const DEPTH = 30, RADIUS = 1.12, N = compact ? 10 : 20;
  const PALETTE = ['#0072E3', '#FF6A00', '#FF2E0F', '#AB54F7', '#00AA3C'].map(c => new THREE.Color(c));
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  const fs = `uniform float uTravel; uniform float uEnergy; uniform float uMaster; uniform float uSeed; uniform vec3 uColor; varying vec2 vUv;
    void main(){ float a = vUv.x;
      float p1 = pow(fract(a*4.0 - uTravel*0.11 + uSeed), 12.0);
      float p2 = pow(fract(a*11.0 - uTravel*0.19 + uSeed*1.7), 28.0);
      float fade = smoothstep(0.0, 0.07, a) * (1.0 - smoothstep(0.5, 1.0, a));
      vec3 c = uColor * (0.2 + (p1*1.6 + p2*0.7) * uEnergy) * fade * uMaster;
      gl_FragColor = vec4(c, 1.0); }`;
  const cables = [];
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2 + Math.random() * .2, seed = Math.random();
    const pts = [];
    for (let s = 0; s <= 24; s++) {
      const z = 1 - (s / 24) * DEPTH;
      const r = RADIUS * (1 + .14 * Math.sin(z * .35 + seed * 6));
      const t = th + .18 * Math.sin(z * .2 + seed * 9);
      pts.push(new THREE.Vector3(Math.cos(t) * r, Math.sin(t) * r * .82, z));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, .0065 + Math.random() * .004, 6);
    const mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTravel: { value: 0 }, uEnergy: { value: .4 }, uMaster: { value: 1 }, uSeed: { value: seed }, uColor: { value: new THREE.Color() } } });
    group.add(new THREE.Mesh(geo, mat)); cables.push({ mat, off: i % 2 });
  }
  const gc = document.createElement('canvas'); gc.width = gc.height = 256;
  const gx = gc.getContext('2d'); const grd = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(221,214,254,1)'); grd.addColorStop(.25, 'rgba(255,106,0,.45)'); grd.addColorStop(1, 'rgba(255,46,15,0)');
  gx.fillStyle = grd; gx.fillRect(0, 0, 256, 256);
  const coreMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .85 });
  const core = new THREE.Sprite(coreMat); core.position.set(0, 0, -16); core.scale.set(7, 7, 1); scene.add(core);
  const resize = () => { const w = frame.clientWidth, h = frame.clientHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false); };
  new ResizeObserver(resize).observe(frame); resize();

  const chaps = $$('.chap'), ticks = $$('#ticks i'), intro = $('#jIntro'), nowEl = $('#jNow'), over = $('.jover'), white = $('#whiteout');
  const CH_START = .08, CH_SPAN = (.9 - CH_START) / CHAPTERS.length, T_EXIT = .9;
  let progress = 0, travel = 0, idle = 0, mx = 0, my = 0, shown = -2, raf = 0, last = 0, running = false;
  frame.addEventListener('pointermove', e => { const r = frame.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width - .5) * 2; my = ((e.clientY - r.top) / r.height - .5) * 2; });
  const tmp = new THREE.Color();
  const animate = now => {
    if (!running) return; raf = requestAnimationFrame(animate);
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60; last = now;
    idle += dt * .35;
    travel += (progress * 60 + idle * 3 - travel) * .075;
    const energy = .35 + progress * 1.5;
    const rel = gsap.utils.clamp(0, 1, (progress - T_EXIT) / (1 - T_EXIT)), e = rel * rel * (3 - 2 * rel);
    const f = progress * (PALETTE.length - 1), k = Math.min(PALETTE.length - 2, Math.floor(f)), fr = f - k;
    cables.forEach(c => {
      const a = PALETTE[(k + c.off) % PALETTE.length], b = PALETTE[(k + 1 + c.off) % PALETTE.length];
      c.mat.uniforms.uColor.value.copy(tmp.copy(a).lerp(b, fr));
      c.mat.uniforms.uTravel.value = travel; c.mat.uniforms.uEnergy.value = energy; c.mat.uniforms.uMaster.value = 1 - e;
    });
    coreMat.opacity = .85 * (1 - e);
    white.style.opacity = e; over.style.opacity = 1 - e;
    camera.position.x += (mx * .06 - camera.position.x) * .05;
    camera.position.y += (-my * .045 - camera.position.y) * .05;
    group.rotation.z = Math.sin(travel * .05) * .05 + mx * .02;
    renderer.render(scene, camera);
  };
  const start = () => { if (running) return; running = true; last = 0; raf = requestAnimationFrame(animate); };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  sceneST('journey', {
    scrub: .6,
    onUpdate: s => {
      progress = s.progress;
      intro.style.opacity = gsap.utils.clamp(0, 1, 1 - s.progress / CH_START);
      const idx = s.progress < CH_START ? -1 : Math.min(CHAPTERS.length - 1, Math.floor((s.progress - CH_START) / CH_SPAN));
      if (idx !== shown) {
        shown = idx;
        chaps.forEach((c, i) => c.classList.toggle('on', i === idx));
        ticks.forEach((t, i) => t.classList.toggle('on', i <= Math.max(0, idx)));
        nowEl.textContent = pad(Math.max(0, idx) + 1);
      }
    },
  });
  new IntersectionObserver(([en]) => en.isIntersecting ? start() : stop(), { rootMargin: '160px' }).observe(frame);
}

/* ======================= 06 WORK — card arc ======================= */
function initWork() {
  const cards = $$('.card', track), dots = $$('#dots i'), now = $('#wNow'), n = cards.length;
  let shown = 0;
  const render = p => {
    cards.forEach((c, i) => {
      const d = i - p, ad = Math.abs(d);
      gsap.set(c, { x: d * 330, y: Math.min(ad * ad * 9, 110), z: -ad * 60, rotationY: gsap.utils.clamp(-34, 34, -d * 10), scale: 1 - Math.min(ad * .065, .38), opacity: gsap.utils.clamp(0, 1, 1.6 - ad * .35), zIndex: 100 - Math.round(ad * 10) });
    });
    const idx = Math.round(p);
    if (idx !== shown) { shown = idx; now.textContent = pad(idx + 1); dots.forEach((d, i) => d.classList.toggle('on', i === idx)); }
  };
  // touch / narrow: the native snap row drives the counter
  track.addEventListener('scroll', () => {
    if (innerWidth > 1100) return;
    const w = cards[0].offsetWidth + 16, idx = Math.min(n - 1, Math.round(track.scrollLeft / w));
    if (idx !== shown) { shown = idx; now.textContent = pad(idx + 1); dots.forEach((d, i) => d.classList.toggle('on', i === idx)); }
  }, { passive: true });
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1101px) and (prefers-reduced-motion: no-preference)', () => {
    const state = { p: 0 };
    const to = gsap.quickTo(state, 'p', { duration: .6, ease: 'power3.out', onUpdate: () => render(state.p) });
    render(0);
    const st = sceneST('work', { onUpdate: s => to(s.progress * (n - 1)) });
    return () => { st.kill(); cards.forEach(c => gsap.set(c, { clearProps: 'all' })); };
  });
}

/* ======================= 07 PROCESS — stacked panel deck ======================= */
function initProcess() {
  const boards = $$('.board', deck), btns = $$('#pnav button'), n = boards.length;
  const UP = 74, RIGHT = 26, DEPTHN = 3;
  let shown = -1;
  const render = p => {
    boards.forEach((b, i) => {
      const d = i - p;
      let x, y, z, o, bl;
      if (d >= 0) { x = d * RIGHT; y = -d * UP; z = -d * 130; o = d > DEPTHN ? 0 : 1 - d * .16; bl = d * 1.1; }
      else { const a = -d; x = -a * 10; y = a * 150; z = -a * 220; o = 1 - a * 1.3; bl = a * 5; }
      gsap.set(b, { x, y, z, opacity: gsap.utils.clamp(0, 1, o), filter: `blur(${Math.max(0, bl).toFixed(2)}px)`, zIndex: 60 - Math.round(Math.abs(d) * 10) });
      $('.body', b).style.opacity = gsap.utils.clamp(0, 1, 1 - Math.abs(d) * 2);
    });
    const idx = Math.round(p);
    if (idx !== shown) { shown = idx; btns.forEach((x, i) => x.classList.toggle('on', i === idx)); }
  };
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1001px) and (prefers-reduced-motion: no-preference)', () => {
    const state = { p: 0 };
    const to = gsap.quickTo(state, 'p', { duration: .7, ease: 'power3.out', onUpdate: () => render(state.p) });
    render(0);
    const st = sceneST('process', { onUpdate: s => to(s.progress * (n - 1)) });
    const jump = e => {
      const b = e.target.closest('button'); if (!b) return;
      goTo(st.start + (st.end - st.start) * (+b.dataset.i / (n - 1)));
    };
    $('#pnav').addEventListener('click', jump);
    return () => { st.kill(); $('#pnav').removeEventListener('click', jump); boards.forEach(b => { gsap.set(b, { clearProps: 'x,y,z,opacity,filter,zIndex,transform' }); $('.body', b).style.opacity = ''; }); };
  });
}

/* ======================= HERO — entrance, parallax, SERP loop ======================= */
const QUERIES = [   // [question a customer types, surface it belongs to, how I get a brand there]
  ['best SEO specialist in Bengaluru', 0, 'Fast pages, clear search intent and strong internal links.'],
  ['how do I get my business into AI Overviews?', 1, 'Answer-first content with structured data Google can quote.'],
  ['which local SEO expert should I hire?', 2, 'Brand mentions and entity signals that AI assistants trust.'],
  ['is my website ready for AI search?', 3, 'Consistent facts across the web and pages worth citing.'],
];
function initHero() {
  const hero = $('#hero'), qText = $('#qText'), qBox = $('.qtext'), engs = $$('.eng'), howT = $('#qHowT'), how = $('#qHow');
  const show = i => { const k = QUERIES[i][1]; engs.forEach((e, j) => e.classList.toggle('on', j === k)); howT.textContent = engs[k].textContent; how.textContent = QUERIES[i][2]; };
  if (!hasGSAP || reduced) { qText.textContent = QUERIES[0][0]; show(0); return; }
  // counters
  const counts = $$('.stat [data-count]');
  // entrance — plays when the hero arrives
  const tl = gsap.timeline({ defaults: { ease: 'expo.out', immediateRender: false }, scrollTrigger: { trigger: '#home', start: 'top 85%', once: true } });
  tl.from('.hero .ambient > *', { autoAlpha: 0, duration: 1.8, stagger: .06, ease: 'power1.out' }, 0)
    .from('.hero .kicker', { y: 22, autoAlpha: 0, duration: .7 }, .1)
    .from('.hero .h1 .row', { y: 70, autoAlpha: 0, duration: 1.05, stagger: .12 }, '-=.45')
    .from('.hero .sub', { y: 24, autoAlpha: 0, duration: .8 }, '-=.7')
    .from('.hero .ctas > *', { y: 18, autoAlpha: 0, duration: .6, stagger: .05 }, '-=.55')
    .from('.qwrap > *', { y: 40, autoAlpha: 0, duration: 1, stagger: .09, ease: 'power3.out' }, '-=.5')
    .from('.stat', { y: 40, autoAlpha: 0, duration: .85, stagger: .09, ease: 'back.out(1.3)' }, '-=.75')
    .from('.scrollCue', { y: 16, autoAlpha: 0, duration: .7 }, '-=.6')
    .call(() => counts.forEach(el => { const o = { v: 0 }; gsap.to(o, { v: +el.dataset.count, duration: 1.3, ease: 'power2.out', onUpdate: () => el.textContent = Math.round(o.v) }); }), [], '-=.9');
  // idle life
  $$('.hero .particle').forEach(p => gsap.to(p, { y: `+=${gsap.utils.random(-18, 18)}`, x: `+=${gsap.utils.random(-10, 10)}`, duration: gsap.utils.random(4, 7), yoyo: true, repeat: -1, ease: 'sine.inOut', delay: gsap.utils.random(0, 2) }));
  $$('.hero .glow').forEach((g, i) => gsap.to(g, { opacity: .55, duration: 5.5, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * 2 }));
  // pointer parallax
  if (fine) {
    const setters = $$('.hero [data-depth]').map(l => ({ d: +l.dataset.depth, x: gsap.quickTo(l, 'x', { duration: 1.1, ease: 'power3.out' }), y: gsap.quickTo(l, 'y', { duration: 1.1, ease: 'power3.out' }) }));
    hero.addEventListener('mousemove', e => { const cx = (e.clientX / innerWidth - .5) * 2, cy = (e.clientY / innerHeight - .5) * 2; setters.forEach(s => { s.x(cx * s.d * 80); s.y(cy * s.d * 44); }); });
  }
  // search-bar loop: type a question, light up its search surface, show how, erase, next
  const qloop = gsap.timeline({ repeat: -1, paused: true });
  QUERIES.forEach((q, i) => {
    const o = { n: 0 }, txt = q[0], type = () => { qText.textContent = txt.slice(0, Math.round(o.n)); qBox.scrollLeft = qBox.scrollWidth; };
    qloop.to(o, { n: txt.length, duration: txt.length * .045, ease: 'none', onUpdate: type });
    qloop.call(() => show(i));
    qloop.fromTo('.qhow', { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: .45, ease: 'power2.out' });
    qloop.to({}, { duration: 2.6 });
    qloop.to('.qhow', { autoAlpha: 0, duration: .25 });
    qloop.call(() => engs.forEach(e => e.classList.remove('on')));
    qloop.to(o, { n: 0, duration: txt.length * .016, ease: 'none', onUpdate: type }, '<');
  });
  ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: 'bottom top', onToggle: s => s.isActive ? qloop.play() : qloop.pause() });
}

/* ======================= ABOUT — velocity marquee + draggable ID card ======================= */
function initAbout() {
  const rows = $$('.mrow').map(r => {
    const t = $('.mtrack', r), c = $('.mcopy', t);
    for (let i = 0; i < 3; i++) t.appendChild(c.cloneNode(true));
    return { t, c, dir: +r.dataset.dir, x: 0 };
  });
  if (!reduced) {
    let v = 0;
    const tick = () => {
      const lv = lenis ? lenis.velocity : 0;
      v += (lv - v) * .08;
      rows.forEach(r => {
        const w = r.c.offsetWidth || 1;
        r.x -= (0.6 + Math.min(Math.abs(v) * .35, 14)) * r.dir * (v < 0 ? -1 : 1);
        if (r.x <= -w) r.x += w; if (r.x > 0) r.x -= w;
        r.t.style.transform = `translate3d(${r.x}px,0,0)`;
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  // ID badge: drag and it swings back
  const card = $('#idcard');
  if (!hasGSAP || reduced) return;
  let sx = 0, sy = 0, drag = false;
  card.addEventListener('pointerdown', e => { drag = true; sx = e.clientX; sy = e.clientY; card.setPointerCapture(e.pointerId); gsap.killTweensOf(card); });
  card.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - sx, dy = e.clientY - sy; gsap.set(card, { x: dx * .6, y: dy * .4, rotation: 2 + dx * .06 }); });
  const end = () => { if (!drag) return; drag = false; gsap.to(card, { x: 0, y: 0, rotation: 2, duration: 1.6, ease: 'elastic.out(1,0.35)' }); };
  card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);

  // Shake the phone: the badge jolts, bursts into shards and rebuilds itself in about a second
  const SHARD_COLS = 4, SHARD_ROWS = 5;
  let blasting = false;
  const shardPolys = () => {
    const P = [];   // jittered grid points, edges kept straight
    for (let r = 0; r <= SHARD_ROWS; r++) { P[r] = []; for (let c = 0; c <= SHARD_COLS; c++) {
      const jx = c && c < SHARD_COLS ? (Math.random() - .5) * 14 : 0, jy = r && r < SHARD_ROWS ? (Math.random() - .5) * 10 : 0;
      P[r][c] = [c / SHARD_COLS * 100 + jx, r / SHARD_ROWS * 100 + jy]; } }
    const out = [];
    for (let r = 0; r < SHARD_ROWS; r++) for (let c = 0; c < SHARD_COLS; c++) {
      const a = P[r][c], b = P[r][c + 1], d = P[r + 1][c + 1], e = P[r + 1][c];
      // split each cell into two triangles along a random diagonal
      const tris = Math.random() < .5 ? [[a, b, d], [a, d, e]] : [[a, b, e], [b, d, e]];
      tris.forEach(t => out.push({ pts: t, cx: (t[0][0] + t[1][0] + t[2][0]) / 3, cy: (t[0][1] + t[1][1] + t[2][1]) / 3 }));
    }
    return out;
  };
  const blast = () => {
    if (blasting) return;
    const r = card.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;           // only when the badge is on screen
    blasting = true;
    const w = card.offsetWidth, h = card.offsetHeight;
    // one clean copy of the badge first; every shard is cloned from it (never from the card, which collects shards)
    const tpl = card.cloneNode(true);
    tpl.removeAttribute('id'); tpl.removeAttribute('aria-label'); tpl.setAttribute('aria-hidden', 'true');
    tpl.querySelectorAll('.strap,.clip,.idshard').forEach(n => n.remove());
    tpl.className = 'idcard idshard';
    const shards = shardPolys().map(s => {
      const el = tpl.cloneNode(true);
      el.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;margin:0;transform:none;visibility:visible;pointer-events:none;clip-path:polygon(${s.pts.map(p => p[0].toFixed(1) + '% ' + p[1].toFixed(1) + '%').join(',')});transform-origin:${s.cx.toFixed(1)}% ${s.cy.toFixed(1)}%`;
      card.appendChild(el);
      return { el, dx: (s.cx - 50) / 50, dy: (s.cy - 50) / 50 };
    });
    gsap.set(shards.map(s => s.el), { autoAlpha: 0 });
    const tl = gsap.timeline({ onComplete: () => { shards.forEach(s => s.el.remove()); card.classList.remove('blasting'); gsap.set(card, { clearProps: 'x' }); blasting = false; } });
    tl.to(card, { x: 9, duration: .045, repeat: 5, yoyo: true, ease: 'sine.inOut' })            // shake
      .set(shards.map(s => s.el), { autoAlpha: 1 })
      .add(() => card.classList.add('blasting'))                                                 // hide the solid card, keep the strap
      .to(card, { x: 0, duration: .01 });
    shards.forEach(s => {
      const dist = 120 + Math.random() * 160;
      tl.to(s.el, { x: s.dx * dist + (Math.random() - .5) * 60, y: s.dy * dist * 1.1 + (Math.random() - .5) * 60, rotation: (Math.random() - .5) * 140, scale: .85 + Math.random() * .3, duration: .42, ease: 'power3.out' }, '<');
    });
    tl.to(shards.map(s => s.el), { x: 0, y: 0, rotation: 0, scale: 1, duration: .55, ease: 'power3.inOut', stagger: { each: .008, from: 'random' } }, '+=.06');
    if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate([30, 40, 60]);
  };
  // shake detection: a big jump in acceleration between two readings
  let lastA = null, lastBlast = 0;
  addEventListener('devicemotion', e => {
    const a = e.accelerationIncludingGravity || e.acceleration; if (!a || a.x == null) return;
    if (lastA) {
      const d = Math.abs(a.x - lastA.x) + Math.abs(a.y - lastA.y) + Math.abs(a.z - lastA.z);
      if (d > 24 && performance.now() - lastBlast > 1800) { lastBlast = performance.now(); blast(); }
    }
    lastA = { x: a.x, y: a.y, z: a.z };
  });
  // iPhone asks for motion access once; ask the first time the badge is touched
  const askMotion = () => { if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') DeviceMotionEvent.requestPermission().catch(() => {}); };
  card.addEventListener('pointerdown', askMotion, { once: true });
  if (matchMedia('(pointer: coarse)').matches) { const note = $('.dragnote'); if (note) note.textContent = 'drag or shake your phone ↑'; }
  window.blastCard = blast;   // handy for testing on desktop
}

/* ======================= REVEALS + CONNECT ARC ======================= */
function initReveals() {
  if (!hasGSAP || reduced) return;
  const rev = (sel, opts = {}) => $$(sel).forEach(el => gsap.from(el, Object.assign({ y: 40, autoAlpha: 0, duration: 1, ease: 'expo.out', immediateRender: false, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }, opts)));
  rev('.about .eyebrow, .about .h2'); rev('.beat', { stagger: .1 }); rev('.idcard', { rotation: 10, y: -80 });
  rev('.svc', { y: 60 }); rev('.tgroup', { y: 60 }); rev('.records li', { y: 20, duration: .7 });
  rev('.tcard', { y: 80, rotation: 6 });
  // Gireesh's connect arc: panels rise from the centre, float on idle, lean with the cursor
  rev('.connect .head > *', { y: 36, duration: .9, stagger: .09 });
  const cps = $$('.cpanel'), conn = $('.connect');
  cps.forEach(p => gsap.set(p, { y: +p.dataset.y, z: +p.dataset.z, rotationY: +p.dataset.rot }));
  gsap.from('.cpanel', { yPercent: 30, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: { each: .08, from: 'center' }, immediateRender: false, scrollTrigger: { trigger: '#carc', start: 'top 82%', once: true } });
  gsap.from('.socials > *', { y: 26, autoAlpha: 0, duration: .8, ease: 'expo.out', stagger: .07, immediateRender: false, scrollTrigger: { trigger: '.socials', start: 'top 88%', once: true } });
  $$('.cpIn').forEach((p, i) => gsap.to(p, { y: `+=${6 + (i % 3) * 3}`, duration: 3 + (i % 3) * .7, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * .4 }));
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && conn) {
    const st = cps.map(p => ({ base: +p.dataset.rot, ry: gsap.quickTo(p, 'rotationY', { duration: .9, ease: 'power3.out' }), rx: gsap.quickTo(p, 'rotationX', { duration: .9, ease: 'power3.out' }) }));
    conn.addEventListener('pointermove', e => { const r = conn.getBoundingClientRect(); const cx = ((e.clientX - r.left) / r.width - .5) * 2, cy = ((e.clientY - r.top) / r.height - .5) * 2; st.forEach(s => { s.ry(s.base + cx * 5); s.rx(-cy * 4); }); });
    conn.addEventListener('pointerleave', () => st.forEach(s => { s.ry(s.base); s.rx(0); }));
  }
}

/* ======================= BOOT ======================= */
initTunnel();
initJourney();
initAbout();
if (hasGSAP) { initHero(); initWork(); initProcess(); initReveals(); }
else { initHero(); }

/* ======================= ARCHIVE — drift wall ======================= */
(() => {
  const sec = $('.archive'); if (!sec) return;
  const view = $('.wallView', sec);
  const measure = () => { sec.style.setProperty('--wall-h', Math.round(view.clientHeight) + 'px'); };
  measure(); addEventListener('resize', measure);
  if (!hasGSAP || reduced) return;
  const SPEED = 16, VAR = .35, LIFT = 64;
  let inners = [], speeds = [], offs = [], halves = [];
  // one loop = distance from a tile to the same tile in the next copy
  const period = c => { const t = c.children, n = t.length / 4; return n >= 1 ? Math.max(1, t[n].offsetTop - t[0].offsetTop) : 1; };
  const setup = () => {
    inners = $$('.wcolIn', sec);
    speeds = inners.map((_, i) => SPEED * (1 + (i % 2 ? -1 : 1) * VAR * ((i + 1) / inners.length)) * (i % 2 ? .84 : 1));
    offs = inners.map(() => 0); halves = inners.map(period);
  };
  setup();
  addEventListener('resize', () => { if (buildWall()) setup(); measure(); halves = inners.map(period); });
  let push = 0, pushS = 0, running = false;
  const tick = (t, dt) => {
    const f = Math.min(dt / 1000, .05);
    pushS += (push - pushS) * Math.min(1, f * 2.2);   // ease scroll changes instead of jumping
    inners.forEach((c, i) => {
      offs[i] = (offs[i] + speeds[i] * f) % halves[i];
      const tot = (offs[i] + pushS * (.85 + (i % 3) * .1)) % halves[i];
      c.style.transform = `translate3d(0,${(-tot).toFixed(2)}px,0)`;
    });
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { gsap.ticker.add(tick); running = true; }
    else if (!e.isIntersecting && running) { gsap.ticker.remove(tick); running = false; }
  }, { rootMargin: '150px' }).observe(sec);
  const rw = runwayFor('archive');
  const onUpdate = s => { push = s.progress * LIFT * 3.5; };
  if (rw && rw.offsetHeight) sceneST('archive', { onUpdate });
  else ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onUpdate });
  const wall = $('.wall', sec);
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    // GSAP owns the whole transform: keep the CSS centring (-50%/-48%) and tilt, lean only adds px on top
    const pose = () => { const w = innerWidth; gsap.set(wall, { x: 0, y: 0, xPercent: -50, yPercent: -48, rotationX: w < 700 ? 8 : 11, rotationY: w < 700 ? -3 : w < 1100 ? -6 : -5, rotation: 0, skewX: 0, scale: 1 }); };
    pose(); addEventListener('resize', pose);
    const px = gsap.quickTo(wall, 'x', { duration: 1.2, ease: 'power3.out' }), py = gsap.quickTo(wall, 'y', { duration: 1.2, ease: 'power3.out' });
    sec.addEventListener('pointermove', e => { const r = sec.getBoundingClientRect(); px(((e.clientX - r.left) / r.width - .5) * 36); py(((e.clientY - r.top) / r.height - .5) * 24); });
  }
  gsap.fromTo('.arHead > *', { y: 36, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, ease: 'expo.out', stagger: .09, immediateRender: false, scrollTrigger: { trigger: sec, start: 'top 90%' } });
})();

/* ======================= TOOLKIT ORBIT =======================
   Gireesh's design-stack spiral: cards travel inward along a 1.9-turn spiral at constant on-screen
   speed, fade in at the rim and out near the centre, lean with the path, slow down on hover. */
(() => {
  const stageEl = $('#stStage'); if (!stageEl) return;
  const rootEl = stageEl.closest('.stack');
  const cards = $$('.stCard', stageEl), N = cards.length; if (!N) return;
  const TWO_PI = Math.PI * 2, TURNS = 1.9, PHASE = -Math.PI * .5, INNER_WIDE = .4, INNER_COMPACT = .62;
  const SPEED = .021, HOVER_SLOW = .16, FADE_IN = .09, FADE_OUT = .3, SCALE_POW = .5, LEAN_MAX = 11, M = 1000, K = 1024;
  const build = (ratio, inner) => {             // arc-length table so cards move at an even speed
    const pt = n => { const a = n * TURNS * TWO_PI + PHASE, r = 1 - n * (1 - inner); return [r * Math.cos(a), -r * Math.sin(a) * ratio]; };
    const cum = new Float32Array(M + 1); let prev = pt(0);
    for (let k = 1; k <= M; k++) { const q = pt(k / M); cum[k] = cum[k - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
    const total = cum[M] || 1, nFor = new Float32Array(K + 1); let j = 0;
    for (let a = 0; a <= K; a++) { const tg = a / K * total; while (j < M && cum[j + 1] < tg) j++; const seg = cum[j + 1] - cum[j]; nFor[a] = (j + (seg > 0 ? (tg - cum[j]) / seg : 0)) / M; }
    return { nFor, ratio, inner };
  };
  const compactMQ = matchMedia('(max-width: 700px)');
  let Rx = 0, Ry = 0, inner = INNER_WIDE, table = build(1, INNER_WIDE);
  const measure = () => {
    const w = stageEl.clientWidth, h = stageEl.clientHeight, compact = compactMQ.matches;
    inner = compact ? INNER_COMPACT : INNER_WIDE;
    Rx = compact ? Math.max(.5 * w, 236) : .5 * w; Ry = .5 * h;
    const ratio = Ry / Rx;
    if (Math.abs(ratio - table.ratio) / table.ratio > .02 || inner !== table.inner) table = build(ratio, inner);
    stageEl.style.setProperty('--card-w', (compact ? 52 : Math.min(168, Math.max(112, Math.min(Rx, Ry) * .3))) + 'px');
  };
  const arcToN = s => { const x = Math.min(K, Math.max(0, s * K)), i = Math.floor(x), a = table.nFor[i], b = table.nFor[Math.min(i + 1, K)]; return a + (b - a) * (x - i); };
  const at = n => { const ang = n * TURNS * TWO_PI + PHASE, rf = 1 - n * (1 - inner); return { x: Rx * rf * Math.cos(ang), y: -Ry * rf * Math.sin(ang), rf }; };
  const zSet = cards.map(() => -1);
  const place = base => {
    for (let i = 0; i < N; i++) {
      const s = (base + i / N) % 1, n = arcToN(s), p = at(n);
      let o = 1; if (s < FADE_IN) o = s / FADE_IN; else if (s > 1 - FADE_OUT) o = (1 - s) / FADE_OUT;
      o = Math.max(0, Math.min(1, o));
      const q = at(Math.min(n + .002, 1)), dx = q.x - p.x, dy = q.y - p.y, lean = LEAN_MAX * (dy / (Math.hypot(dx, dy) || 1));
      const el = cards[i];
      el.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0) rotate(${lean.toFixed(2)}deg) scale(${Math.pow(p.rf, SCALE_POW).toFixed(3)})`;
      el.style.opacity = o.toFixed(3);
      const z = Math.round((1 - n) * 100); if (z !== zSet[i]) { el.style.zIndex = z; zSet[i] = z; }
    }
  };
  measure();
  if (!hasGSAP || reduced) { place(0); return; }
  let base = 0, speedMul = 1, target = 1, hovered = 0, running = false;
  // the spiral turns only while the page scrolls (either direction), easing to a stop when scrolling stops
  let lastY = scrollY, goal = 0;
  const tick = (t, dt) => { const f = Math.min(dt / 1000, .05), y = scrollY; goal += Math.min(Math.abs(y - lastY), innerHeight * .6) / (innerHeight * 2.4); lastY = y; if (Math.abs(goal - base) < 1e-4) return; base += (goal - base) * (1 - Math.exp(-dt / 220)); place(((base % 1) + 1) % 1); };
  stageEl.addEventListener('pointerover', e => { if (e.target.closest && e.target.closest('.stCard')) { hovered++; target = HOVER_SLOW; } });
  stageEl.addEventListener('pointerout', e => { if (e.target.closest && e.target.closest('.stCard')) { hovered = Math.max(0, hovered - 1); if (!hovered) target = 1; } });
  new ResizeObserver(() => { measure(); place(base); }).observe(stageEl);
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { gsap.ticker.add(tick); running = true; }
    else if (!e.isIntersecting && running) { gsap.ticker.remove(tick); running = false; }
  }, { rootMargin: '120px' }).observe(rootEl);
  place(0);
  gsap.fromTo('.stCenter > *', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, ease: 'expo.out', stagger: .08, immediateRender: false, scrollTrigger: { trigger: rootEl, start: 'top 75%' } });
})();

const relayout = () => { layoutScenes(); if (hasGSAP) ScrollTrigger.refresh(); onScroll(); };
addEventListener('resize', (() => { let t; return () => { clearTimeout(t); t = setTimeout(relayout, 150); }; })());
addEventListener('load', relayout);
document.fonts && document.fonts.ready.then(relayout);
})();
