// Case studies: tabs, screenshot viewer, section highlighting and copy link.
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Each [data-tabs] group turns its [data-tab] children into keyboard-friendly tabs.
  $$('[data-tabs]').forEach((group, g) => {
    const panels = [...group.children].filter(c => c.dataset.tab);
    const list = document.createElement('div');
    list.className = 'tablist';
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', group.dataset.tabs);
    const tabs = panels.map((panel, i) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.textContent = panel.dataset.tab;
      tab.id = `tab-${g}-${i}`;
      panel.id ||= `panel-${g}-${i}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      tab.addEventListener('click', () => show(i));
      list.append(tab);
      return tab;
    });
    const show = n => {
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === n));
        tab.tabIndex = i === n ? 0 : -1;
        panels[i].hidden = i !== n;
      });
      const t = tabs[n];
      if (t.offsetLeft < list.scrollLeft || t.offsetLeft + t.offsetWidth > list.scrollLeft + list.clientWidth)
        list.scrollLeft = t.offsetLeft - list.clientWidth / 2 + t.offsetWidth / 2;
    };
    list.addEventListener('keydown', e => {
      const now = tabs.indexOf(document.activeElement), last = tabs.length - 1;
      const to = { ArrowRight: now === last ? 0 : now + 1, ArrowLeft: now ? now - 1 : last, Home: 0, End: last }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      show(to);
      tabs[to].focus();
    });
    group.style.position = 'relative';
    group.prepend(list);
    group.classList.add('tabs-on');
    show(0);
  });

  // Screenshot viewer. The links still open the image directly if this is unavailable.
  const shots = $$('.shot a');
  if (shots.length && window.HTMLDialogElement) {
    const box = document.createElement('dialog');
    box.className = 'viewer';
    box.setAttribute('aria-label', 'Screenshot viewer');
    box.innerHTML = '<div class="bar"><p aria-live="polite"></p><button type="button" data-step="-1">Previous</button><button type="button" data-step="1">Next</button><button type="button" data-close>Close</button></div><div class="pic"><img alt=""></div>';
    document.body.append(box);
    const img = box.querySelector('img'), text = box.querySelector('p');
    let at = 0;
    const view = i => {
      at = (i + shots.length) % shots.length;
      const source = shots[at].querySelector('img');
      img.src = shots[at].href;
      img.alt = source.alt;
      text.textContent = `${at + 1} of ${shots.length}: ${shots[at].parentElement.dataset.caption}`;
      box.querySelector('.pic').scrollTo(0, 0);
    };
    shots.forEach((a, i) => a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      view(i);
      box.showModal();
    }));
    box.addEventListener('click', e => {
      const step = e.target.dataset.step;
      if (step) view(at + Number(step));
      else if (e.target === box || 'close' in e.target.dataset) box.close();
    });
    box.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') view(at + 1);
      if (e.key === 'ArrowLeft') view(at - 1);
    });
  }

  // Highlight the section being read; on small screens the list is a sideways bar.
  const links = $$('.side nav a'), bar = document.querySelector('.side ol');
  if (links.length) {
    const sections = links.map(a => document.querySelector(a.hash));
    let current = -1;
    const mark = () => {
      let n = 0;
      sections.forEach((s, i) => { if (s.getBoundingClientRect().top < 160) n = i; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) n = links.length - 1;
      if (n === current) return;
      current = n;
      links.forEach((a, i) => {
        a.classList.toggle('active', i === n);
        if (i === n) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
      const a = links[n].getBoundingClientRect(), b = bar.getBoundingClientRect();
      bar.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
  }

  // Filter on the case studies list.
  const filters = $$('.filters button');
  if (filters.length) {
    filters[0].parentElement.hidden = false;
    filters.forEach(b => b.addEventListener('click', () => {
      filters.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      $$('#studies > [data-group]').forEach(c => { c.hidden = b.dataset.filter !== 'all' && c.dataset.group !== b.dataset.filter; });
    }));
  }

  document.getElementById('copy')?.addEventListener('click', async () => {
    const status = document.getElementById('status');
    try {
      await navigator.clipboard.writeText(document.querySelector('link[rel=canonical]').href);
      status.textContent = 'Link copied';
    } catch {
      status.textContent = 'Copy the URL from your address bar';
    }
  });
})();
