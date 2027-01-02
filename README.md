# SEObySaran SEO audit upgrade

This is a replacement audit module for the **existing** SEObySaran site, not the entire portfolio project. It creates the missing server-side `/api/audit` handler and retains Firebase storage and introduces a consent-based Recent Audits score list and a browser website preview.

## Deploy to a staging branch first

Merge these paths into your current Vercel repository (keep the rest of the website, assets, configuration and other dependencies intact):

- `audit/index.html` — redesigned frontend with the actual homepage header/footer markup, matching editorial typography and responsive navigation from the newly supplied homepage source.
- `audit/media/` — 20-second silent screen-capture walkthrough, captions, poster, actual sample report image and downloadable fixture PDF/CSV files. Keep these files in the same relative directory.
- `api/audit.js` — Vercel POST handler.
- `api/recent-audits.js` — public endpoint for the latest ten explicitly shared audit summaries.
- `api/share-audit.js` — publish/remove a scored audit using a private per-audit capability and explicit permission.
- `api/preview.js` — public-domain/DNS preflight for the browser-only live preview.
- `lib/audit-store.js` — Firebase storage; new dedicated public-audit summary collection, with no backfill.
- `lib/rules.js` — 150-rule registry, 15 categories, 100% proposed scoring weights.
- `lib/public-fetch.js` — bounded public-domain fetcher.
- `lib/engine.js` — static HTML and sampled crawl analyzer.
- `tests/engine.test.js` — local fixture tests.

Merge the supplied `package.json` into the existing root package JSON if it has additional features. Run `npm install` and `npm test` under Node 22. The generated lockfile is for these dependencies; do not overwrite a larger existing repository lockfile blindly.

Retain the existing Vercel environment variable `FIREBASE_SERVICE_ACCOUNT_JSON` **only in server-side environment configuration**. Never put it in HTML, source code, Git or the browser. Keep existing Firebase security rules, retention/TTL settings and privacy policies configured. Private logs use aggregate summaries, names and email addresses; raw page content and individual findings are not sent to storage. Audit results remain private by default. Only newly and explicitly shared results appear in the new public collection. Legacy gallery documents and previously private audit records are neither republished nor deleted. Deploy the frontend and API together because the privacy notice version is now audit-v5.

## URL-first form and email collection

The audit form asks only for the website URL. Submitting it is an explicit confirmation of website permission and the privacy notice (`audit-v7`). Results appear without an email. The first live PDF download asks for an email, an optional name and one optional unchecked SEO/blog updates checkbox, then posts them to `/api/audit-lead` with the audit ID and private report token. If storage is unavailable, the PDF still downloads. The audit API fixes the limit at 15 and still accepts `audit-v5` and `audit-v6` requests, which must include a name and email, from pages opened before this change.

A `publicAuditLeads` record holds name, email, domain, audit ID and expiry (the same 90 days as the audit). Only a checked box sets `newsletterOptIn: true` and a consent timestamp. This stores opt-ins, not a working mailing service. For future email delivery, connect an email marketing provider, sync only affirmative records, deduplicate email addresses, honor unsubscribes and suppression lists, and configure retention and deletion. Do not use the audit lead collection as an unrestricted mailing list.

## Analytics

`assets/analytics.js` loads Google Tag Manager on the live domain only. Audit events: `audit_started`, `audit_completed`, `audit_failed`, `sample_report_opened`, `pdf_downloaded`, `generate_lead`, `contact_email_click`. Never pass names, emails or audited domains to `track()`.

## Recent Audits and live scanning preview

The Recent Audits panel fetches up to ten recent publicly shared results automatically at load, every minute while the tab is visible, on tab visibility changes and after publication/removal. It also has a manual Refresh button and a truthful empty/error state. Ratings are custom thresholds: Excellent 85–100, Good 70–84, Fair 50–69, Poor below 50. No industry classification is guessed.

After a successful scored audit, the visitor can optionally use the separate Share domain & score action. The private report capability is a random 256-bit token; only the token hash is stored on the private audit run, never in the public response. Public output is restricted to domain, score, date, pages checked and rating. Shareable records are copied to the new `publicAuditSharedV1` collection and expire with the original audit (90 days). Enable Firestore TTL on `expiresAt` for that collection and deny direct client reads/writes on private records and the sharing collections; the server endpoints are the access path. The GET endpoint also filters expired records. Users can remove a shared result during the report session or contact Saran afterwards. Do not expose audit IDs or share tokens in analytics, logs or URLs. Apply distributed rate limits to all public routes.

During the audit a centered, script-disabled, credentialless sandboxed iframe displays the submitted website if embeddable, after a separate server public-DNS preflight. The scanning line and indeterminate progress are visual activity indicators; the elapsed seconds are real, not a claimed percent or per-page crawl count. Websites may disallow framing, need JavaScript, or render differently; the independent static HTML audit continues regardless. The client's browser directly requests the external website, so the site may see the visitor's IP. Browsers without credentialless support display an unavailable-preview state. A DNS preflight is not a guarantee of browser-side network isolation; browser redirects and asset fetching follow browser network policies. Verify blocking of private network requests on the deployment browser policy, or disable the iframe preview if needed. This is not a screenshot service, rendered-browser crawler, or streamed progress engine.

## Purple report dashboard

The redesigned report uses the supplied SEObySaran colours, with a health score, report exports, a jump navigation, eight observed static HTML metrics, 15 weighted category tiles and expandable category-level rule evidence. Page selectors expose measured headings and Open Graph/X metadata for each retrieved page. The text-only social preview uses the declared metadata without requesting external images. Browser performance and Lighthouse cards explicitly say Not measured. Categories with fewer than half their configured rules measured are labelled Limited data, even if their measured-rule score is high. Severity colors remain red/amber/green for meaning; action buttons and score bars are purple.

The audit engine adds bounded `pageSignals` data for each successfully fetched HTML page (heading lists, metadata, counts and byte sizes). No new scoring checks or measurements are claimed. Heading lists are capped at 75 entries per level and 300 characters each. The direct PDF export includes a purple summary cover, scored category bars, primary-page metrics/headings/social metadata, all rule outcomes, recommendations and URL inventory. It is A4 paginated; non-ASCII characters can be simplified by its built-in Helvetica writer. The sample reports and screenshots are generated using controlled fixture data, never live private customer data.

## Current capabilities and limitations

The registry covers 150 intended checks. Every rule receives passed, failed, warning, advisory, not measured, or not applicable in the report. Not all checks are automated: the current backend retrieves static HTML and selected same-domain URLs. It does not deploy Chromium, take real screenshots, validate external link/image responses, verify rich result eligibility or obtain field Core Web Vitals. Real-time per-stage progress is not available in this synchronous endpoint. These are future additions, not fake results.

A two-page controlled fixture measured 58 scoring rules, returned 31 advisory outcomes, and explicitly reported 59 not measured and 2 not applicable. Coverage varies by website, mode and available data; this is not a universal measurement count. Use dedicated browser/CrUX integrations and semantic human review to extend coverage. An actual search engine's index status and rankings are not measured.

The scoring system weights only measured, applicable scoring rules; intentional noindex should be reviewed in context and caps the score of a successfully fetched start page. It is not a Google ranking score and is not comparable to earlier engine versions. No score is returned when no HTML was checked.

The public example report is generated from a separate two-page controlled fixture: 57 measured, 31 advisory, 54 not measured, 8 not applicable. The video shows browser interaction with a locally controlled API response, not a live customer audit.

## Public-service safeguards

Public IP validation, DNS pinning, credential-free requests, same-site redirects, limited robots-aware crawling, request count/body/timeout budgets and a per-instance rate/concurrency guard are included. They are not a production security certification. Configure **distributed** rate limits / WAF and abuse monitoring before public deployment; serverless instances do not share the in-memory quota. Validate egress restrictions independently. The tool does not request off-site links or image assets. It does not bypass robots.txt. The existing service may need a higher Vercel function duration if the deployment plan supports it; the engine uses a 40-second crawl budget and the frontend a 65-second timeout.

## Acceptance checklist

- Test a staging deployment against a website you own with an explicitly authorized audit.
- Confirm `/api/audit` returns HTTP 200 and the JSON fields `start,date,score,checked,pages,findings,ruleResults,coverage,categoryScores`.
- Confirm the API rejects local/private IP destinations, unauthorized requests, invalid URLs and unsupported limits.
- Test PDF, issue CSV, page CSV and rule status CSV.
- Verify name/email collection, explicit newsletter opt-in, explicit public sharing and removal, recent-list refresh, live preview fallback, Firestore TTL and removal requests in staging.
- Confirm no unsupported rule is represented as passed.
- Review accessibility/mobile rendering and the existing site navigation.
- Promote the staging branch only after these checks.

Test environment: Node 24 (project targets Node 22). Local unit tests use stubbed websites rather than making requests to public sites. Firebase and live Vercel deployment have not been verified in this workspace. Browser testing with local Chromium verified desktop and mobile rendering, mobile navigation, the sample and fixture-response report, 150 rule rows, filters and PDF/CSV downloads. The recent list, opt-in sharing/removal, and credentialless preview with controlled browser response were tested locally without live Firebase. The live homepage was inaccessible at the time of review; this version uses the actual homepage source supplied by the owner. The existing favicon asset is referenced at /assets/favicon.png and the Google Fonts link matches the homepage. Verify those assets and navigation destinations in staging.

## Files not modified

The original uploaded files remain untouched. The folder contains a replacement module to merge, not a deployment. The uploaded client-only `audit.js` is not used as the server handler; the new one resides at `api/audit.js`.
