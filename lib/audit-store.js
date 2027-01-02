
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

import { randomUUID, randomBytes, createHash, timingSafeEqual } from 'node:crypto';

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
// NAME VALIDATION
export const validName = n => typeof n === "string" && n.trim().length > 0 && n.trim().length <= 100 && !/[\x00-\x1f\x7f]/.test(n);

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
  const shareToken = randomBytes(32).toString('hex');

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

  const run = db

    .collection('publicAuditRuns')

    .doc(id);

  const withLead = body.noticeVersion !== 'audit-v7';

  const lead = db

    .collection('publicAuditLeads')

    .doc(id);

  // audit-v6 and audit-v7 tell visitors the result is public. Pages still showing audit-v5 promised privacy, so those stay private.
  const summary = ['audit-v6', 'audit-v7'].includes(body.noticeVersion)
    ? publicAuditSummary({domain, score: report.score, checked: report.checked, createdAt: stamp, expiresAt})
    : null;

  await db.runTransaction(async t => {
    if (summary) t.create(db.collection(SHARED_COLLECTION).doc(id), {
      domain: summary.domain, score: summary.score, checked: summary.checked,
      createdAt: stamp, expiresAt, sharedAt: stamp, noticeVersion: body.noticeVersion
    });

    // Store audit summary

    t.create(run, {

      domain,

      shareTokenHash: createHash('sha256').update(shareToken).digest('hex'),
      shareNoticeVersion: 'share-v1',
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

    // Store private email. audit-v7 visitors give it later, through saveLead.

    if (withLead) t.create(lead, {

      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      domain,

      auditId: id,

      createdAt: stamp,

      expiresAt,

      newsletterOptIn: body.newsletterOptIn === true,

      newsletterConsentAt: body.newsletterOptIn === true ? stamp : null,

      contactConsent: false,

      noticeVersion: body.noticeVersion === 'audit-v6' ? 'audit-v6' : 'audit-v5'

    });

  });

  return {

    saved: true,

    leadSaved: withLead,

    shared: Boolean(summary),

    auditId: id,
    shareToken: Number.isFinite(report.score) && report.checked > 0 ? shareToken : null

  };

}

// ==========================================
// RECENT AUDIT GALLERY
// ==========================================

// Separate collection: audits run under the audit-v6 notice, plus results shared by hand. Never backfill private audit history.
const SHARED_COLLECTION = 'publicAuditSharedV1';
export function auditRating(score) {
  return score >= 85 ? 'Excellent' : score >= 70 ? 'Good' : score >= 50 ? 'Fair' : 'Poor';
}
export function publicAuditSummary(data, now=Date.now()) {
  if (!data || typeof data.domain !== 'string' || data.domain.length > 253 ||
      !/^[a-z0-9.-]+$/i.test(data.domain) || !Number.isFinite(data.score) ||
      data.score < 0 || data.score > 100 || !Number.isInteger(data.checked) || data.checked < 1 ||
      typeof data.createdAt?.toMillis !== 'function' || typeof data.expiresAt?.toMillis !== 'function' ||
      data.expiresAt.toMillis() <= now) return null;
  return {domain:data.domain, score:Math.round(data.score), rating:auditRating(Math.round(data.score)),
    date:new Date(data.createdAt.toMillis()).toISOString(), checked:data.checked};
}
const validReportKey = body => Boolean(body && typeof body.auditId === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.auditId) &&
  typeof body.shareToken === 'string' && /^[0-9a-f]{64}$/.test(body.shareToken));

function ownsReport(data, token) {
  return Boolean(data && data.shareNoticeVersion === 'share-v1' &&
    typeof data.shareTokenHash === 'string' && /^[0-9a-f]{64}$/.test(data.shareTokenHash) &&
    timingSafeEqual(Buffer.from(data.shareTokenHash,'hex'),createHash('sha256').update(token).digest()));
}

// Name is optional; the newsletter needs its own tick.
export function validLeadRequest(body) {
  return validReportKey(body) && validEmail(body.email) && body.noticeVersion === 'audit-v7' &&
    (body.name === undefined || body.name === '' || validName(body.name));
}

// One lead per audit, kept only as long as the audit itself. Sending it again corrects the details.
export async function saveLead(body, db = database()) {
  if (!validLeadRequest(body)) throw Error('Invalid lead request');
  const run=db.collection('publicAuditRuns').doc(body.auditId),
    lead=db.collection('publicAuditLeads').doc(body.auditId);
  return db.runTransaction(async t=>{
    const data=(await t.get(run)).data();
    if (!ownsReport(data,body.shareToken) || data.expiresAt.toMillis() <= Date.now()) return {authorized:false};
    const now=Timestamp.now(), optIn=body.newsletterOptIn === true;
    t.set(lead,{name:(body.name||'').trim(),email:body.email.trim().toLowerCase(),domain:data.domain,auditId:body.auditId,
      createdAt:now,expiresAt:data.expiresAt,newsletterOptIn:optIn,newsletterConsentAt:optIn?now:null,
      contactConsent:false,noticeVersion:'audit-v7'});
    return {authorized:true};
  });
}

export function validShareRequest(body) {
  return Boolean(validReportKey(body) &&
    (body.action === 'remove' || body.action === 'publish' && body.consent === true && body.noticeVersion === 'share-v1'));
}
export async function setAuditSharing(body) {
  if (!validShareRequest(body)) throw Error('Invalid share request');
  const db=database(), run=db.collection('publicAuditRuns').doc(body.auditId),
    shared=db.collection(SHARED_COLLECTION).doc(body.auditId);
  return db.runTransaction(async t=>{
    const snap=await t.get(run);
    const data=snap.data();
    if (!ownsReport(data,body.shareToken)) return {authorized:false};
    if (body.action === 'remove') {t.delete(shared);return {authorized:true,shared:false};}
    // Copy only the allowed public fields, not the identity or secret. Original audit date controls retention.
    const summary=publicAuditSummary(data);
    if (!summary) return {authorized:true,unavailable:true};
    t.set(shared,{domain:summary.domain,score:summary.score,checked:summary.checked,
      createdAt:data.createdAt,expiresAt:data.expiresAt,sharedAt:Timestamp.now(),noticeVersion:'share-v1'});
    return {authorized:true,shared:true};
  });
}
export async function recentAudits() {
  const snapshot=await database().collection(SHARED_COLLECTION).orderBy('createdAt','desc').limit(10).get();
  return snapshot.docs.map(doc=>publicAuditSummary(doc.data())).filter(Boolean);
}
