
// SEObySaran Advanced SEO Audit API

import { saveAudit, database, validEmail } from '../lib/audit-store.js';
import http from 'node:http';
import https from 'node:https';
import { resolve4 } from 'node:dns/promises';
import ipaddr from 'ipaddr.js';
import { load } from 'cheerio';
import robotsParser from 'robots-parser';

const agent = 'SEObySaranAudit';
const limits = new Map();

let active = 0;

// ==========================================
// ADVANCED SEO ANALYSIS
// ==========================================

function inspect($, p, r, add) {

  const note = (
    category,
    priority,
    issue,
    evidence,
    fix,
    impact
  ) => add({
    category,
    priority,
    issue,
    url: p.url,
    evidence: String(evidence).slice(0, 350),
    fix,
    impact
  });

  const meta = n =>
    $('meta')
      .filter((_, e) =>
        ($(e).attr('name') ||
         $(e).attr('property') ||
         '').toLowerCase() === n
      )
      .first()
      .attr('content') || '';

  // Heading hierarchy

  const headings = $('h1,h2,h3,h4,h5,h6')
    .toArray()
    .map(e => Number(e.tagName[1]));

  if (headings.some((n, i) => i && n > headings[i - 1] + 1)) {
    note(
      'Content',
      'Low',
      'Heading level skipped',
      'Heading sequence: ' + headings.slice(0, 30).join(', '),
      'Review heading nesting for a clear content outline.',
      'Readers may struggle to scan the content.'
    );
  }

  // Canonical analysis

  const canon = $('link[rel]').filter((_, e) =>
    ($(e).attr('rel') || '')
      .toLowerCase()
      .split(/\s+/)
      .includes('canonical')
  );

  if (canon.length > 1) {
    note(
      'Indexability',
      'Medium',
      'Multiple canonical tags',
      canon.length,
      'Use one consistent preferred canonical URL.',
      'Conflicting URL signals may complicate consolidation.'
    );
  }

  // Internal link analysis

  p.internalLinks = [];
  let empty = 0;

  $('a[href]').each((_, e) => {
    try {
      const u = new URL($(e).attr('href'), p.url);

      u.hash = '';

      if (
        !['http:', 'https:'].includes(u.protocol) ||
        u.hostname.replace(/^www\./, '') !==
        new URL(p.url).hostname.replace(/^www\./, '')
      ) return;

      if (
        p.internalLinks.length < 200 &&
        !p.internalLinks.includes(u.href)
      ) {
        p.internalLinks.push(u.href);
      }

      if (
        !$(e).text().trim() &&
        !$(e).attr('aria-label') &&
        !$(e).find('img[alt]').length
      ) {
        empty++;
      }

    } catch {}
  });

  if (empty) {
    note(
      'Internal links',
      'Low',
      'Links without descriptive labels',
      empty,
      'Provide meaningful link text or an accessible name.',
      'Visitors may have difficulty identifying link destinations.'
    );
  }

  // Image analysis

  p.images = $('img').length;

  p.imagesWithoutDimensions = $('img')
    .filter((_, e) =>
      !$(e).attr('width') || !$(e).attr('height')
    ).length;

  if (p.imagesWithoutDimensions) {
    note(
      'Performance hints',
      'Review',
      'Images without explicit dimensions',
      p.imagesWithoutDimensions,
      'Check whether CSS reserves image space; add dimensions or aspect ratio if needed.',
      'Unreserved image space may contribute to layout shifts.'
    );
  }

  // HTML response analysis

  p.htmlBytes = Buffer.byteLength(r.body);
  p.responseMs = r.elapsedMs ?? null;

  if (p.htmlBytes > 500000) {
    note(
      'Performance hints',
      'Review',
      'Large HTML response',
      p.htmlBytes + ' bytes',
      'Review markup size and unnecessary inline assets.',
      'Large documents may slow initial loading.'
    );
  }

  // Social metadata

  if (
    !meta('og:title') ||
    !meta('og:description') ||
    !meta('og:image')
  ) {
    note(
      'Social metadata',
      'Low',
      'Incomplete Open Graph metadata',
      'One or more of title, description, image missing',
      'Add accurate social sharing metadata.',
      'Shared links may display less informative previews.'
    );
  }

  // Security headers

  if (
    !r.headers['strict-transport-security'] &&
    p.url.startsWith('https:')
  ) {
    note(
      'Security',
      'Review',
      'HSTS header not observed',
      'Sampled HTTPS response',
      'Review HTTPS policy before enabling HSTS.',
      'A suitable HSTS policy can reduce downgrade risks.'
    );
  }

  // Structured data analysis

  p.schemaTypes = [];

  $('script[type="application/ld+json"]').each((_, e) => {
    try {

      const walk = x => {

        if (!x || typeof x !== 'object') return;

        if (x['@type']) {
          p.schemaTypes.push(
            ...[].concat(x['@type'])
              .filter(t => typeof t === 'string')
          );
        }

        Object.values(x).forEach(walk);
      };

      walk(JSON.parse($(e).text()));

    } catch {}
  });

  p.schemaTypes = [...new Set(p.schemaTypes)].slice(0, 30);

  if (!p.schemaTypes.length) {
    note(
      'Structured data',
      'Review',
      'No JSON-LD types detected',
      'No parseable typed JSON-LD',
      'Assess whether relevant schema is appropriate; other markup formats were not checked.',
      'Structured data can clarify eligible content but does not guarantee rich results.'
    );
  }

  // Content and conversion signals

  p.signals = {

    questionHeadings: $('h2,h3')
      .filter((_, e) => /\?$/.test($(e).text().trim()))
      .length,

    contactLinks: $('a[href]')
      .filter((_, e) =>
        /contact|enquir|mailto:|tel:/i.test(
          $(e).attr('href') || ''
        )
      ).length,

    forms: $('form').length,

    authorLinks: $('a[rel="author"],a[href*="/author/"]').length
  };

  if (
    p.depth === 0 &&
    !p.signals.contactLinks &&
    !p.signals.forms
  ) {
    note(
      'Conversion',
      'Review',
      'Contact path not detected in HTML',
      'No matching contact links or forms',
      'Manually review the primary enquiry journey and visible CTA.',
      'Potential customers may find it harder to enquire.'
    );
  }
}

// ==========================================
// FINAL INTERNAL LINK ANALYSIS
// ==========================================

function finish(pages, findings) {

  const map = new Map(
    pages.map(p => [p.url, p])
  );

  for (const p of pages.filter(p => p.html)) {

    for (const url of p.internalLinks || []) {

      const dest = map.get(url);

      if (dest?.status >= 400) {

        findings.push({
          category: 'Internal links',
          priority: 'High',
          issue: 'Broken sampled internal link',
          url: p.url,
          evidence: url + ' returns ' + dest.status,
          fix: 'Update or remove the link and repair the destination where appropriate.',
          impact: 'Visitors and crawlers may reach a dead end.'
        });
      }
    }

    p.incomingSample = pages.filter(
      x => x.internalLinks?.includes(p.url)
    ).length;
  }
}

// ==========================================
// URL VALIDATION
// ==========================================

function normalize(value, base) {

  const u = new URL(value, base);

  if (
    !['http:', 'https:'].includes(u.protocol) ||
    u.username ||
    u.password ||
    u.port ||
    u.hostname.length > 253 ||
    !u.hostname.includes('.') ||
    ipaddr.isValid(
      u.hostname.replace(/^\[|\]$/g, '')
    )
  ) {
    throw Error(
      'Use a public HTTP or HTTPS website with a domain name.'
    );
  }

  u.hash = '';

  return u.href;
}

const site = u =>
  new URL(u).hostname.replace(/^www\./, '');

// ==========================================
// SAFE WEBSITE FETCH
// ==========================================

async function get(url, deadline) {

  const u = new URL(normalize(url));

  const remaining = () =>
    Math.min(3500, deadline - Date.now());

  if (remaining() <= 0) {
    throw Error('Time limit reached');
  }

  let timer;

  const ips = await Promise.race([

    resolve4(u.hostname),

    new Promise((_, rej) => {
      timer = setTimeout(
        () => rej(Error('DNS timeout')),
        remaining()
      );
    })

  ]).finally(() => clearTimeout(timer));

  if (
    !ips.length ||
    ips.some(ip => ipaddr.parse(ip).range() !== 'unicast')
  ) {
    throw Error('Non-public destination blocked');
  }

  if (remaining() <= 0) {
    throw Error('Time limit reached');
  }

  return new Promise((resolve, reject) => {

    let chunks = [];
    let size = 0;

    const req = (
      u.protocol === 'https:' ? https : http
    ).request(

      u,

      {
        method: 'GET',
        agent: false,
        family: 4,

        lookup: (_h, opts, cb) =>
          opts.all
            ? cb(null, [{
                address: ips[0],
                family: 4
              }])
            : cb(null, ips[0], 4),

        headers: {
          'User-Agent': agent,
          'Accept': 'text/html,application/xhtml+xml,text/plain,application/xml;q=0.9',
          'Accept-Encoding': 'identity'
        }
      },

      res => {

        res.on('data', b => {

          size += b.length;

          if (size > 1200000) {
            req.destroy(
              Error('Response exceeds size limit')
            );
          } else {
            chunks.push(b);
          }
        });

        res.on('error', reject);

        res.on('end', () => {

          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8')
          });

        });
      }
    );

    const t = setTimeout(
      () => req.destroy(Error('Request timed out')),
      remaining()
    );

    req.on('error', reject);

    req.on('close', () => clearTimeout(t));

    req.end();

  });
}

// ==========================================
// COMPANY LOGO DISCOVERY
// ==========================================

function discoverLogo($, base) {

  const candidates = [];

  function walk(n, depth = 0) {

    if (
      !n ||
      typeof n !== 'object' ||
      depth > 12
    ) return;

    if (Array.isArray(n)) {

      n.forEach(x => walk(x, depth + 1));

      return;
    }

    const types = [n['@type']].flat();

    if (
      types.some(t =>
        typeof t === 'string' &&
        /(Organization|LocalBusiness|Corporation|Store)$/i.test(t)
      ) &&
      n.logo
    ) {

      const l = n.logo;

      candidates.push(
        typeof l === 'string'
          ? l
          : l.url || l.contentUrl
      );
    }

    if (n['@graph']) {
      walk(n['@graph'], depth + 1);
    }

    if (n.publisher) {
      walk(n.publisher, depth + 1);
    }
  }

  $('script[type="application/ld+json"]').each((_, e) => {

    try {
      walk(JSON.parse($(e).text()));
    } catch {}

  });

  $(
    'header img, nav img, img[itemprop="logo"], img[class*="logo" i], img[id*="logo" i]'
  ).each((_, e) => {

    const x = $(e);

    const src =
      x.attr('src') ||
      x.attr('data-src');

    if (
      /logo/i.test([
        x.attr('alt'),
        x.attr('class'),
        x.attr('id'),
        x.attr('itemprop'),
        src
      ].join(' '))
    ) {
      candidates.push(src);
    }
  });

  for (const c of candidates) {

    if (
      typeof c !== 'string' ||
      !c ||
      c.length > 1000
    ) continue;

    try {

      const u = new URL(c, base);

      if (
        u.protocol === 'https:' &&
        !u.username &&
        !u.password &&
        !u.port &&
        site(u.href) === site(base)
      ) {

        u.hash = '';
        u.search = '';

        return u.href;
      }

    } catch {}
  }

  return '';
}

// ==========================================
// SEO AUDIT RULES
// ==========================================

const rules = {

  status: [
    'High',
    'HTTP error',
    'Repair broken URLs or redirect to a relevant working page.'
  ],

  fetch: [
    'Review',
    'Page could not be fetched',
    'Check server access, timeout or crawler restrictions.'
  ],

  blocked: [
    'Review',
    'Blocked by robots.txt',
    'Confirm whether this crawl restriction is intentional.'
  ],

  redirect: [
    'Review',
    'Redirect detected',
    'Link directly to the final URL when appropriate.'
  ],

  title: [
    'High',
    'Missing title',
    'Add a unique descriptive title.'
  ],

  titleLength: [
    'Low',
    'Title length outside 30–60 characters',
    'Review title clarity; length is only a guideline.'
  ],

  desc: [
    'Medium',
    'Missing meta description',
    'Write a useful unique summary.'
  ],

  descLength: [
    'Low',
    'Description length outside 70–155 characters',
    'Review the snippet; length is only a guideline.'
  ],

  h1: [
    'Medium',
    'Missing H1',
    'Add a descriptive main heading.'
  ],

  multiH1: [
    'Low',
    'Multiple H1 headings',
    'Review heading hierarchy; multiple H1s are not automatically harmful.'
  ],

  canonical: [
    'Low',
    'Missing canonical',
    'Consider a self-referencing canonical for preferred pages.'
  ],

  canonicalOther: [
    'Review',
    'Canonical points elsewhere',
    'Confirm the preferred URL is intentional.'
  ],

  noindex: [
    'Review',
    'Noindex directive',
    'Confirm this page should be excluded from search.'
  ],

  alt: [
    'Medium',
    'Images missing alt attribute',
    'Describe meaningful images; decorative images can use empty alt.'
  ],

  viewport: [
    'Medium',
    'Missing viewport',
    'Add a responsive viewport meta tag.'
  ],

  lang: [
    'Low',
    'Missing HTML language',
    'Set the document language.'
  ],

  schema: [
    'Low',
    'Invalid JSON-LD syntax',
    'Repair malformed structured data.'
  ],

  thin: [
    'Low',
    'Low visible word count',
    'Review usefulness and intent; there is no required word count.'
  ],

  duplicateTitle: [
    'Medium',
    'Duplicate title',
    'Differentiate titles of distinct indexable pages.'
  ],

  duplicateDesc: [
    'Low',
    'Duplicate meta description',
    'Write distinct summaries for distinct pages.'
  ],

  http: [
    'Medium',
    'HTTP page',
    'Use HTTPS where possible.'
  ],

  mixed: [
    'Medium',
    'Mixed content references',
    'Update insecure resource URLs.'
  ]
};

// ==========================================
// MAIN WEBSITE CRAWLER
// ==========================================

export async function audit(input, max = 10) {

  const start = normalize(
    /^https?:\/\//i.test(input)
      ? input
      : 'https://' + input
  );

  const deadline = Date.now() + 43000;

  const queue = [{
    url: start,
    from: '',
    depth: 0
  }];

  const seen = new Set([start]);

  const pages = [];
  const findings = [];
  const robots = new Map();

  const add = (k, p, e = '') => {

    const [priority, issue, fix] = rules[k];

    findings.push({

      category:
        ['status', 'fetch', 'blocked', 'redirect', 'http', 'mixed']
          .includes(k)
          ? 'Technical SEO'
          : ['canonical', 'canonicalOther', 'noindex']
            .includes(k)
            ? 'Indexability'
            : k === 'schema'
              ? 'Structured data'
              : 'On-page SEO',

      priority,
      issue,
      url: p.url,

      evidence: String(e).slice(0, 350),

      fix
    });
  };

  let stopped = '';

  const enqueue = (
    v,
    from,
    depth,
    redirect = false
  ) => {

    try {

      const url = normalize(v, from);
      const u = new URL(url);

      if (
        site(url) !== site(start) ||

        (!redirect && (
          u.search ||
          /\.(pdf|zip|jpg|jpeg|png|webp|svg|css|js|mp4|xml|gif|woff2?)$/i
            .test(u.pathname)
        )) ||

        seen.has(url) ||

        seen.size >= 300

      ) return;

      seen.add(url);

      queue.push({
        url,
        from,
        depth
      });

    } catch {}
  };

  while (
    queue.length &&
    pages.length < max &&
    Date.now() < deadline
  ) {

    const p = queue.shift();

    pages.push(p);

    try {

      const origin = new URL(p.url).origin;

      // Robots.txt

      if (!robots.has(origin)) {

        let policy = null;

        try {

          const r = await get(
            origin + '/robots.txt',
            deadline
          );

          if (r.status === 200) {

            policy = robotsParser(
              origin + '/robots.txt',
              r.body
            );

          } else if (
            r.status === 404 ||
            r.status === 410
          ) {

            policy = robotsParser(
              origin + '/robots.txt',
              ''
            );
          }

        } catch {}

        robots.set(origin, policy);
      }

      const policy = robots.get(origin);

      if (
        !policy ||
        policy.isAllowed(p.url, agent) === false
      ) {

        p.state = 'Blocked or robots.txt unavailable';

        add('blocked', p, p.state);

        continue;
      }

      const delay = policy.getCrawlDelay(agent) || 0;

      if (delay > 2) {

        p.state = 'Crawl delay exceeds scan budget';

        add('blocked', p, p.state);

        continue;
      }

      if (delay) {

        await new Promise(r =>
          setTimeout(r, delay * 1000)
        );
      }

      // Fetch page

      const tick = Date.now();

      const r = await get(p.url, deadline);

      r.elapsedMs = Date.now() - tick;

      p.status = r.status;
      p.state = 'Fetched';

      // Redirect analysis

      if (
        r.status >= 300 &&
        r.status < 400
      ) {

        add('redirect', p, r.headers.location || '');

        if (r.headers.location) {

          enqueue(
            r.headers.location,
            p.url,
            p.depth,
            true
          );
        }

        continue;
      }

      // HTTP errors

      if (r.status >= 400) {

        add('status', p, r.status);

        continue;
      }

      if (
        r.status !== 200 ||
        !/(text\/html|application\/xhtml\+xml)/i.test(
          r.headers['content-type'] || ''
        )
      ) {

        p.state = 'Not HTML';

        continue;
      }

      const $ = load(r.body);

      // Company logo

      if (!pages.some(x => x.logoUrl)) {

        p.logoUrl = discoverLogo($, p.url);
      }

      // Metadata

      const meta = n =>
        $('meta[name]')
          .filter((_, e) =>
            ($(e).attr('name') || '').toLowerCase() === n
          )
          .first()
          .attr('content')
          ?.trim() || '';

      p.title = $('title').first().text().trim();

      p.description = meta('description');

      p.h1 = $('h1').first().text().trim();

      p.h1Count = $('h1').length;

      p.canonical = $('link[rel]')
        .filter((_, e) =>
          ($(e).attr('rel') || '')
            .toLowerCase()
            .split(/\s+/)
            .includes('canonical')
        )
        .first()
        .attr('href') || '';

      // Indexability

      p.noindex =
        /(?:^|[\s,])(?:noindex|none)(?:$|[\s,])/i.test([

          meta('robots'),

          meta('googlebot'),

          r.headers['x-robots-tag']

        ].join(' '));

      p.indexable = !p.noindex;

      try {

        if (
          p.canonical &&
          normalize(p.canonical, p.url) !== p.url
        ) {

          p.indexable = false;
        }

      } catch {

        p.indexable = false;
      }

      p.missingAlt = $('img:not([alt])').length;

      p.html = true;

      // Title checks

      if (!p.title) {

        add('title', p);

      } else if (
        p.title.length < 30 ||
        p.title.length > 60
      ) {

        add(
          'titleLength',
          p,
          p.title.length + ' characters'
        );
      }

      // Description checks

      if (!p.description) {

        add('desc', p);

      } else if (
        p.description.length < 70 ||
        p.description.length > 155
      ) {

        add(
          'descLength',
          p,
          p.description.length + ' characters'
        );
      }

      if (!p.h1) {

        add('h1', p);
      }

      if (p.h1Count > 1) {

        add('multiH1', p, p.h1Count);
      }

      if (!p.canonical && !p.noindex) {

        add('canonical', p);

      } else if (
        p.canonical &&
        !p.indexable &&
        !p.noindex
      ) {

        add('canonicalOther', p, p.canonical);
      }

      if (p.noindex) {

        add('noindex', p);
      }

      if (p.missingAlt) {

        add(
          'alt',
          p,
          p.missingAlt + ' images'
        );
      }

      if (!$('meta[name="viewport"]').length) {

        add('viewport', p);
      }

      if (!$('html').attr('lang')) {

        add('lang', p);
      }

      if (p.url.startsWith('http:')) {

        add('http', p);
      }

      if (
        p.url.startsWith('https:') &&
        $(
          'img[src^="http:"],script[src^="http:"],iframe[src^="http:"],link[rel="stylesheet"][href^="http:"]'
        ).length
      ) {

        add('mixed', p);
      }

      // JSON-LD validation

      $('script[type="application/ld+json"]')
        .each((_, e) => {

          try {

            JSON.parse($(e).text());

          } catch {

            add('schema', p);
          }
        });

      // Discover internal links

      $('a[href]').each((_, e) => {

        const rel = $(e).attr('rel') || '';

        if (
          !/\bnofollow\b/i.test(rel) &&
          !$(e).attr('href').startsWith('#')
        ) {

          enqueue(
            $(e).attr('href'),
            p.url,
            p.depth + 1
          );
        }
      });

      // Advanced analysis

      inspect(
        $,
        p,
        r,
        f => findings.push(f)
      );

      // Visible word count

      $('script,style,noscript,template,svg').remove();

      p.words = $('body')
        .text()
        .trim()
        .split(/\s+/)
        .filter(x => /[\p{L}\p{N}]/u.test(x))
        .length;

      if (
        p.indexable &&
        p.words < 200
      ) {

        add(
          'thin',
          p,
          p.words + ' words'
        );
      }

      for (const k of [
        'title',
        'description',
        'h1',
        'canonical'
      ]) {

        p[k] = p[k].slice(0, 500);
      }

    } catch (e) {

      p.state = 'Fetch failed';

      add(
        'fetch',
        p,
        'Request failed or timed out'
      );
    }

    await new Promise(r => setTimeout(r, 150));
  }

  // ========================================
  // DUPLICATE METADATA ANALYSIS
  // ========================================

  for (const [key, rule] of [

    ['title', 'duplicateTitle'],

    ['description', 'duplicateDesc']

  ]) {

    const groups = new Map();

    for (const p of pages.filter(
      x => x.html && x.indexable && x[key]
    )) {

      const k = p[key].toLowerCase();

      groups.set(
        k,
        [...(groups.get(k) || []), p]
      );
    }

    for (const g of groups.values()) {

      if (g.length > 1) {

        for (const p of g) {

          add(
            rule,
            p,
            g.length + ' sampled pages'
          );
        }
      }
    }
  }

  finish(pages, findings);

  for (const p of pages) {

    delete p.internalLinks;
  }

  // Crawl completion reason

  if (queue.length) {

    stopped =
      Date.now() >= deadline
        ? 'Time budget reached'
        : 'Page limit reached';

  } else {

    stopped = 'Discovered eligible links exhausted';
  }

  // ========================================
  // SEO HEALTH SCORE
  // ========================================

  const checked = pages.filter(p => p.html).length;

  const scored = findings.filter(f =>

    f.priority !== 'Review' &&

    pages.some(p =>
      p.url === f.url && p.html
    )
  );

  const weights = {

    High: 9,

    Medium: 4,

    Low: 1
  };

  const score = checked

    ? Math.max(

        0,

        Math.round(

          100 -

          scored.reduce(

            (s, f) => s + weights[f.priority],

            0

          ) / checked
        )
      )

    : null;

  return {

    start,

    logoUrl:
      pages.find(p => p.logoUrl)?.logoUrl || '',

    date: new Date().toISOString(),

    pages,

    findings,

    score,

    checked,

    stopped,

    remaining: queue.length
  };
}

// ==========================================
// VERCEL API HANDLER
// ==========================================

export default async function handler(req, res) {

  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {

    return res.status(405).json({

      error: 'POST required'

    });
  }

  // Rate limiting

  const ip = String(

    req.headers['x-real-ip'] ||

    req.headers['x-forwarded-for'] ||

    'unknown'

  ).split(',')[0];

  const now = Date.now();

  for (const [k, v] of limits) {

    if (now - v > 60000) {

      limits.delete(k);
    }
  }

  if (
    active >= 2 ||
    limits.has(ip)
  ) {

    return res.status(429).json({

      error: 'Please try again shortly. One audit per minute per visitor on this instance.'

    });
  }

  let body = req.body;

  // Validate request

  try {

    if (typeof body === 'string') {

      body = JSON.parse(body);
    }

    if (

      body?.permission !== true ||

      typeof body?.url !== 'string' ||

      body.url.length > 1000

    ) {

      throw Error();
    }

    normalize(

      /^https?:\/\//i.test(body.url)

        ? body.url

        : 'https://' + body.url
    );

  } catch {

    return res.status(400).json({

      error: 'Enter a valid public website URL.'

    });
  }

  // Mandatory email

  if (!validEmail(body.email)) {

    return res.status(400).json({

      error: 'Enter a valid email address.'

    });
  }

  if (body.noticeVersion !== 'audit-v2') {

    return res.status(400).json({

      error: 'Reload the page to review the audit notice.'

    });
  }

  // Firebase connection

  try {

    database();

  } catch {

    return res.status(503).json({

      error: 'Audit storage is not configured. Please try again later.'

    });
  }

  limits.set(ip, now);

  active++;

  // Run audit

  try {

    const report = await audit(

      body.url,

      Math.min(

        15,

        Math.max(

          1,

          Math.floor(Number(body.limit) || 10)

        )
      )
    );

    let saved;

    // Store lead and report in Firebase

    try {

      saved = await saveAudit(report, body);

    } catch {

      return res.status(503).json({

        error: 'We could not save your audit. Please try again later.'

      });
    }

    return res.status(200).json({

      ...report,

      ...saved

    });

  } catch {

    return res.status(400).json({

      error: 'The scan could not be completed.'

    });

  } finally {

    active--;
  }
}
