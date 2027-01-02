/* SEOBySaran AI Visibility Connector: asks questions on Google in a minimized window. */
const HOME = 'https://seobysaran.in/ai-visibility-checker/';
const URLS = {
  google: (q, job) => 'https://www.google.com/search?hl=en' + (job && job.market === 'in' ? '&gl=in' : '') + '&q=' + encodeURIComponent(q),
  aimode: (q, job) => 'https://www.google.com/search?hl=en' + (job && job.market === 'in' ? '&gl=in' : '') + '&udm=50&q=' + encodeURIComponent(q),
};
const TIMEOUT_MS = 100000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jobs = {};

/* ---------- functions injected into the AI pages ---------- */
function scrapeState(platform, prompt) {
  const txt = (e) => ((e && e.innerText) || '').trim();
  const body = document.body ? document.body.innerText : '';
  const out = { url: location.href, text: '', links: [], busy: false, login: false, blocked: false, found: false, composer: false, composerText: '', showMore: false };
  if (/\/sorry\/|unusual traffic from your computer/i.test(location.href + ' ' + body.slice(0, 500))) out.blocked = true;
  const linksIn = (root, skip) =>
    [...root.querySelectorAll('a[href]')]
      .filter((a) => /^https?:/.test(a.href))
      .map((a) => ({ url: a.href, title: (a.getAttribute('aria-label') || a.innerText || a.title || '').trim().slice(0, 120) }))
      .filter((l) => { try { return !(skip && skip.test(new URL(l.url).hostname)); } catch (e) { return false; } });

  if (platform === 'aimode') {
    const main = document.querySelector('#main') || document.body, t = txt(main), m = t.match(/AI Mode reply for [^\n]*\n/);
    if (m && /AI Mode response is ready/.test(document.body.textContent)) {
      const a = t.slice(m.index + m[0].length).trim();
      if (a.length > 120) {
        out.found = true; out.text = a;
        /* Website, Directions and Call belong to map listings. They are not sources. */
        out.links = [...main.querySelectorAll('a[href]')].filter((e) => { try { const u = new URL(e.href); return /^https?:$/.test(u.protocol) && (!/(^|\.)google\.[a-z.]+$/.test(u.hostname) || u.pathname === '/goto' || u.pathname === '/url'); } catch (x) { return false; } })
          .map((e) => ({ url: e.href, title: (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 120) })).filter((l) => l.title && !/^(website|directions|call)$/i.test(l.title));
      }
    }
  } else if (platform === 'google') {
    out.results = !!document.querySelector('#search, #rso');
    const h = [...document.querySelectorAll('*')].find((e) => e.children.length === 0 && /^AI Overview$/i.test((e.textContent || '').trim()));
    if (h) {
      let el = h, box = null;
      while (el && el !== document.body) { if (txt(el).length > 300) { box = el; break; } el = el.parentElement; }
      if (box) {
        out.found = true;
        out.text = txt(box).replace(/\n?\[Highlight (?:start|end)\]\n?/g, '').replace(/^AI Overview\s*/i, '').trim();
        out.links = linksIn(box, /^(www\.)?google\.com$/).concat(
          [...box.querySelectorAll('a[href]')].filter((a) => /google\.com\/goto\?/.test(a.href)).map((a) => ({ url: a.href, title: (a.getAttribute('aria-label') || a.innerText || '').trim().slice(0, 120) }))
        ).filter((l) => l.title);
        out.showMore = [...box.querySelectorAll('div,span')].some((e) => e.children.length === 0 && /^Show more$/i.test(txt(e)));
      }
    }
  }
  return out;
}
function clickShowMore() {
  const h = [...document.querySelectorAll('*')].find((e) => e.children.length === 0 && /^AI Overview$/i.test((e.textContent || '').trim()));
  let el = h, box = null;
  while (el && el !== document.body) { if ((el.innerText || '').length > 300) { box = el; break; } el = el.parentElement; }
  if (!box) return false;
  const b = [...box.querySelectorAll('div,span')].find((e) => e.children.length === 0 && /^Show more$/i.test((e.innerText || '').trim()));
  if (b) { b.click(); return true; }
  return false;
}
/* ---------- helpers ---------- */
async function exec(tabId, func, args) {
  try {
    const r = await chrome.scripting.executeScript({ target: { tabId }, func, args: args || [] });
    return r && r[0] ? r[0].result : null;
  } catch (e) { return null; }
}
function loadTab(tabId, url) {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; chrome.tabs.onUpdated.removeListener(fn); resolve(); } };
    const fn = (id, info) => { if (id === tabId && info.status === 'complete') finish(); };
    chrome.tabs.onUpdated.addListener(fn);
    chrome.tabs.update(tabId, { url }).catch(finish);
    setTimeout(finish, 30000);
  });
}
function cleanUrl(u) {
  try { const x = new URL(u); [...x.searchParams.keys()].filter((k) => /^utm_/i.test(k)).forEach((k) => x.searchParams.delete(k)); return x.toString(); } catch (e) { return u; }
}
/* Google links its sources through www.google.com/goto. This reads where the link leads without opening the other website. */
const waiting = new Map();
chrome.webRequest.onBeforeRedirect.addListener((d) => {
  const f = waiting.get(d.url);
  try { if (f && !/(^|\.)google\.com$/.test(new URL(d.redirectUrl).hostname)) f(d.redirectUrl); } catch (e) {}
}, { urls: ['https://www.google.com/goto*'] });
function followGoto(url) {
  return new Promise((resolve) => {
    const c = new AbortController();
    const key = url.split('#')[0];
    const end = (v) => { if (!waiting.has(key)) return; waiting.delete(key); clearTimeout(t); c.abort(); resolve(v); };
    const t = setTimeout(() => end(null), 7000);
    waiting.set(key, end);
    fetch(key, { signal: c.signal, credentials: 'omit' }).then(() => end(null), () => setTimeout(() => end(null), 300));
  });
}
async function resolveLink(l) {
  try { const u = new URL(l.url); if (/(^|\.)google\.com$/.test(u.hostname) && u.pathname === '/url') { const q = u.searchParams.get('q') || u.searchParams.get('url'); if (q) return { url: cleanUrl(q), title: l.title }; } } catch (e) {}
  if (!/^https:\/\/www\.google\.com\/goto\?/.test(l.url)) return { url: cleanUrl(l.url), title: l.title };
  const url = await followGoto(l.url);
  return url ? { url: cleanUrl(url), title: l.title } : null;
}
async function resolveAll(links) {
  const seen = new Set(), out = [];
  const uniq = links.filter((l) => { const k = l.url; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 30);
  for (let i = 0; i < uniq.length; i += 5) {
    const batch = await Promise.all(uniq.slice(i, i + 5).map(resolveLink));
    batch.forEach((b) => { if (b) out.push(b); });
  }
  const seen2 = new Set();
  return out.filter((l) => (seen2.has(l.url) ? false : seen2.add(l.url)));
}

async function askOne(tabId, platform, query, job) {
  await loadTab(tabId, URLS[platform](query, job));
  await sleep(2500);
  let last = '', stable = 0, clicked = false, st = null;
  const start = Date.now();
  while (Date.now() - start < TIMEOUT_MS) {
    st = await exec(tabId, scrapeState, [platform, query]);
    if (!st) {
      /* The tab left the site, which happens when it sends people to a sign-in page. */
      if (Date.now() - start > 15000) { const tab = await chrome.tabs.get(tabId).catch(() => null); if (!tab) return { status: 'no_answer' }; if (!tab.url) return { status: 'login' }; }
      await sleep(1500); continue;
    }
    if (st.blocked) return { status: 'blocked' };
    if (st.login) return { status: 'login' };
    if (platform === 'google' && st.showMore && !clicked) { await exec(tabId, clickShowMore); clicked = true; await sleep(1500); continue; }
    if (platform === 'google' && !st.found && Date.now() - start > 20000) break;
    if (st.found && !st.busy && st.text && st.text === last) { stable++; if (stable >= 2) break; } else { stable = 0; }
    last = st.text;
    await sleep(2200);
  }
  if (platform === 'google' && st && !st.found && st.results) return { status: 'no_overview' };
  if (!st || !st.found || !st.text) {
    return { status: 'no_answer', debug: 'results=' + !!(st && st.results) };
  }
  const citations = await resolveAll(st.links || []);
  return { status: 'ok', text: st.text.slice(0, job.long ? 40000 : 6000), citations };
}

async function runJob(job, replyTab) {
  const send = (ev) => chrome.tabs.sendMessage(replyTab, Object.assign({ eflotStudio: 'event', jobId: job.jobId }, ev)).catch(() => {});
  const ka = setInterval(() => chrome.runtime.getPlatformInfo(() => {}), 20000);
  let win = null;
  try {
    win = await chrome.windows.create({ url: 'about:blank', state: 'minimized', focused: false, incognito: !!job.incognito });
    const tabId = win.tabs[0].id;
    for (const platform of job.platforms) {
      let stop = null;
      for (let i = 0; i < job.prompts.length; i++) {
        if (job.cancel) break;
        if (stop) { send({ event: 'answer', platform, i, status: stop, text: '', citations: [] }); continue; }
        if (i && job.long) await sleep(4000 + Math.random() * 4000);
        if (job.cancel) break;
        send({ event: 'status', platform, i });
        let r;
        try { r = await askOne(tabId, platform, job.prompts[i], job); } catch (e) { r = { status: 'no_answer' }; }
        if (r.status === 'login' || r.status === 'blocked') stop = r.status;
        if (r.debug) send({ event: 'error', message: platform + ' ' + (i + 1) + ' debug: ' + r.debug });
        send(Object.assign({ event: 'answer', platform, i }, r));
      }
      if (job.cancel) break;
    }
  } catch (e) {
    send({ event: 'error', message: String((e && e.message) || e) });
  } finally {
    clearInterval(ka);
    if (win) { try { await chrome.windows.remove(win.id); } catch (e) {} }
    send({ event: 'done', cancelled: !!job.cancel });
    delete jobs[job.jobId];
  }
}

chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (!msg || sender.id !== chrome.runtime.id || !String(sender.url || '').startsWith(HOME)) return;
  if (msg.type === 'ping') {
    const ok = (incognito) => respond({ ok: true, version: chrome.runtime.getManifest().version, incognito: !!incognito });
    chrome.extension.isAllowedIncognitoAccess().then(ok, () => ok(false));
    return true;
  }
  if (msg.type === 'cancel') { if (jobs[msg.jobId]) jobs[msg.jobId].cancel = true; respond({ ok: true }); return; }
  if (msg.type === 'run' && sender.tab) {
    const job = { jobId: msg.jobId, platforms: (msg.platforms || []).filter((p) => URLS[p]), prompts: (msg.prompts || []).slice(0, msg.long ? 25 : 5).map((q) => String(q).slice(0, 500)), long: !!msg.long, incognito: !!msg.incognito, market: msg.market === 'in' ? 'in' : '', cancel: false };
    jobs[job.jobId] = job;
    runJob(job, sender.tab.id);
    respond({ ok: true });
  }
});

/* After installing, connect to checker pages that are already open. If there are none, open the setup page. */
chrome.runtime.onInstalled.addListener(async (d) => {
  const tabs = await chrome.tabs.query({ url: HOME + '*' });
  for (const t of tabs) chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['bridge.js'] }).catch(() => {});
  if (!tabs.length && d.reason === 'install') chrome.tabs.create({ url: HOME + 'connector/' });
});
