
import {

  initializeApp,

  cert,

  getApps

} from 'firebase-admin/app';

import {

  getFirestore,

  Timestamp,

  FieldValue

} from 'firebase-admin/firestore';

import { randomUUID } from 'node:crypto';

// ==========================================
// FIREBASE DATABASE
// ==========================================

export function database() {

  const raw =

    process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  if (!raw) {

    throw Error(

      'Storage not configured'

    );

  }

  const credentials = JSON.parse(raw);

  if (

    credentials.project_id !==

    'seobysaran-tool'

  ) {

    throw Error(

      'Incorrect Firebase project'

    );

  }

  const app =

    getApps().find(

      a => a.name === 'audit-storage'

    ) ||

    initializeApp(

      {

        credential: cert(credentials)

      },

      'audit-storage'

    );

  return getFirestore(app);

}

// ==========================================
// EMAIL VALIDATION
// ==========================================

export const validEmail = e =>

  typeof e === 'string' &&

  e.trim().length <= 254 &&

  /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    .test(e.trim());

// ==========================================
// LOGO VALIDATION
// ==========================================

function validLogo(value, domain) {

  if (

    typeof value !== 'string' ||

    !value ||

    value.length > 165000

  ) return '';

  if (

    /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/

      .test(value)

  ) {

    return value;

  }

  try {

    const url = new URL(value);

    if (

      url.protocol === 'https:' &&

      !url.username &&

      !url.password &&

      !url.port &&

      url.hostname.replace(/^www\./, '') === domain

    ) {

      return url.href;

    }

  } catch {}

  return '';

}

// ==========================================
// SAVE AUDIT
// ==========================================

export async function saveAudit(

  report,

  body

) {

  const db = database();

  const id = randomUUID();

  const email =

    body.email.trim().toLowerCase();

  const stamp = Timestamp.now();

  const expiresAt =

    Timestamp.fromMillis(

      stamp.toMillis() +

      90 * 86400000

    );

  const counts = {

    High: 0,

    Medium: 0,

    Low: 0,

    Review: 0

  };

  for (const f of report.findings) {

    if (

      Object.hasOwn(

        counts,

        f.priority

      )

    ) {

      counts[f.priority]++;

    }

  }

  const domain =

    new URL(report.start)

      .hostname

      .replace(/^www\./, '');

  const logoUrl = validLogo(

    report.logoUrl,

    domain

  );

  const run = db

    .collection('publicAuditRuns')

    .doc(id);

  const lead = db

    .collection('publicAuditLeads')

    .doc(id);

  const site = db

    .collection('auditGallery')

    .doc(domain);

  await db.runTransaction(async t => {

    const prior =

      report.checked > 0

        ? await t.get(site)

        : null;

    // Store audit summary

    t.create(run, {

      domain,

      createdAt: stamp,

      expiresAt,

      score: report.score,

      attempted:

        report.pages.length,

      checked:

        report.checked,

      counts,

      stopReason:

        report.stopped,

      version: report.engineVersion || 2

    });

    // Store private email

    t.create(lead, {

      email,

      domain,

      auditId: id,

      createdAt: stamp,

      expiresAt,

      contactConsent:

        body.contactConsent === true,

      noticeVersion:

        'audit-v2'

    });

    // Update company gallery

    if (prior) {

      const hidden =

        prior.exists &&

        prior.data().hidden === true;

      t.set(

        site,

        {

          domain,

          ...(logoUrl

            ? { logoUrl }

            : {}

          ),

          lastAuditedAt:

            stamp,

          expiresAt:

            hidden ? null : expiresAt,

          hidden,

          completedRuns:

            FieldValue.increment(1)

        },

        {

          merge: true

        }

      );

    }

  });

  return {

    saved: true,

    leadSaved: true,

    auditId: id

  };

}

// ==========================================
// RECENT AUDIT GALLERY
// ==========================================

export async function recentAudits() {

  const db = database();

  const now = Timestamp.now();

  const snap = await db

    .collection('auditGallery')

    .orderBy('lastAuditedAt', 'desc')

    .limit(100)

    .get();

  return snap.docs

    .map(d => d.data())

    .filter(d =>

      d.hidden === false &&

      d.expiresAt?.toMillis() >

        now.toMillis() &&

      typeof d.domain === 'string' &&

      /^[a-z0-9.-]+\.[a-z0-9-]+$/i

        .test(d.domain)

    )

    .slice(0, 12)

    .map(d => ({

      domain: d.domain,

      logoUrl:

        validLogo(

          d.logoUrl,

          d.domain

        )

    }));

}
