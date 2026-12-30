# SEObySaran SEO audit upgrade

This is a replacement audit module for the **existing** SEObySaran site, not the entire portfolio project. It creates the missing server-side `/api/audit` handler and retains the original Firebase storage functionality and recent audit API.

## Deploy to a staging branch first

Merge these paths into your current Vercel repository (keep the rest of the website, assets, configuration and other dependencies intact):

- `audit/index.html` — redesigned frontend and original educational copy.
- `api/audit.js` — Vercel POST handler.
- `api/recent-audits.js` — supplied gallery API.
- `lib/audit-store.js` — supplied Firebase code; audit engine version recorded correctly.
- `lib/rules.js` — 150-rule registry, 15 categories, 100% proposed scoring weights.
- `lib/public-fetch.js` — bounded public-domain fetcher.
- `lib/engine.js` — static HTML and sampled crawl analyzer.
- `tests/engine.test.js` — local fixture tests.

Merge the supplied `package.json` into the existing root package JSON if it has additional features. Run `npm install` and `npm test` under Node 22. The generated lockfile is for these dependencies; do not overwrite a larger existing repository lockfile blindly.

Retain the existing Vercel environment variable `FIREBASE_SERVICE_ACCOUNT_JSON` **only in server-side environment configuration**. Never put it in HTML, source code, Git or the browser. Keep existing Firebase security rules, retention/TTL settings and privacy policies configured. Logs and gallery only use summaries and email as in the original storage code; raw page content and individual findings are not sent to storage.

## Current capabilities and limitations

The registry covers 150 intended checks. Every rule receives passed, failed, warning, advisory, not measured, or not applicable in the report. Not all checks are automated: the current backend retrieves static HTML and selected same-domain URLs. It does not deploy Chromium, take real screenshots, validate external link/image responses, verify rich result eligibility or obtain field Core Web Vitals. Real-time per-stage progress is not available in this synchronous endpoint. These are future additions, not fake results.

A two-page controlled fixture measured 58 scoring rules, returned 31 advisory outcomes, and explicitly reported 59 not measured and 2 not applicable. Coverage varies by website, mode and available data; this is not a universal measurement count. Use dedicated browser/CrUX integrations and semantic human review to extend coverage. An actual search engine's index status and rankings are not measured.

The scoring system weights only measured, applicable scoring rules; intentional noindex should be reviewed in context and caps the score of a successfully fetched start page. It is not a Google ranking score and is not comparable to earlier engine versions. No score is returned when no HTML was checked.

## Public-service safeguards

Public IP validation, DNS pinning, credential-free requests, same-site redirects, limited robots-aware crawling, request count/body/timeout budgets and a per-instance rate/concurrency guard are included. They are not a production security certification. Configure **distributed** rate limits / WAF and abuse monitoring before public deployment; serverless instances do not share the in-memory quota. Validate egress restrictions independently. The tool does not request off-site links or image assets. It does not bypass robots.txt. The existing service may need a higher Vercel function duration if the deployment plan supports it; the engine uses a 40-second crawl budget and the frontend a 65-second timeout.

## Acceptance checklist

- Test a staging deployment against a website you own with an explicitly authorized audit.
- Confirm `/api/audit` returns HTTP 200 and the JSON fields `start,date,score,checked,pages,findings,ruleResults,coverage,categoryScores`.
- Confirm the API rejects local/private IP destinations, unauthorized requests, invalid URLs and unsupported limits.
- Test PDF, issue CSV, page CSV and rule status CSV.
- Verify email/consent behavior, gallery, Firestore TTL and removal requests in staging.
- Confirm no unsupported rule is represented as passed.
- Review accessibility/mobile rendering and the existing site navigation.
- Promote the staging branch only after these checks.

Test environment: Node 24 (project targets Node 22). Local unit tests use stubbed websites rather than making requests to public sites. Firebase and live Vercel deployment have not been verified in this workspace. The current browser runtime is missing its executable, so visual browser testing is pending.

## Files not modified

The original uploaded files remain untouched. The folder contains a replacement module to merge, not a deployment. The uploaded client-only `audit.js` is not used as the server handler; the new one resides at `api/audit.js`.
