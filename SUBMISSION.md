# JollyRx — Submission Pack (Path C: local prototype)

Status 2026-12-04: submitted as a **local working prototype**. Live Zoho tenant unreachable from the build environment (accounts.zoho.in serves an empty document to the automated browser; creator.zoho.com intermittently fails DNS from this network). Everything below runs with `node server.mjs`.

## (a) Live preview URL
Not available — environment block. Local equivalents:
- Storefront demo: http://127.0.0.1:8787
- Code walkthrough: http://127.0.0.1:8787/code
- Swap-in procedure once a Zoho account exists: paste `creator/DELUGE_NODE_ID.txt` + `creator/DELUGE_RFQ_INGEST.txt` into Creator (form workflow + standalone function), publish `rfqIngest`, paste `commerce/THEME.css` + `commerce/RFQ_MODAL.js` into the Commerce theme editor, and set the real endpoint + token in `RFQ_MODAL.js` (2 config values).

## (b) Screen recording
Recorded in-browser (1280×720 WebM), attached:
- `recordings/rfq-flow.webm` — RFQ end-to-end: modal on NODE-BD-01, fill buyer/email/qty, submit, success toast, auto-close (3.0s)
- `recordings/code-walkthrough.webm` — /code page scroll showing the actual Deluge script, CSS, JS shipped (7.0s)

To reach the required 3 minutes: merge the two clips with voiceover (script below), plus screen footage of `node tests/api.test.mjs` + `node tests/viewport.test.mjs` running green, plus repo tour (README map). If a Zoho account becomes available later, re-record against the live tenant using the original script:

| Time | Show |
|------|------|
| 0:00–0:40 | Creator vault `JollyRx_Vault`: Plants form with 🔒 confidential fields + 3 dummy records; Node ID auto-computed |
| 0:40–1:10 | Commerce storefront: 3 products named only by Masked Node ID; price/cart hidden; only 4 public fields visible |
| 1:10–1:50 | RFQ live demo: modal submit → toast → inquiry in Creator RFQ_Inquiries mapped to Node ID; one invalid + one duplicate rejected |
| 1:50–2:20 | Code walkthrough: DELUGE_NODE_ID.txt, DELUGE_RFQ_INGEST.txt, THEME.css, RFQ_MODAL.js |
| 2:20–3:00 | Security proof: Ctrl+F view-source for each confidential dummy value → 0 hits; API payload clean; one line per step on AI usage |

## (c) How AI was used (writeup)
1. **Requirements parsing** — employer brief + guidelines converted into a phase plan, skill-routing table, and a Graphify architecture map (Creator vault → masking → Commerce catalog → RFQ modal → REST ingest).
2. **Design-first build** — before any platform access, AI drafted the full artifact set: form schema, Deluge scripts (Node ID workflow + `rfqIngest` with validation + 60s idempotency), catalog spec, theme CSS, namespaced modal JS, and the 10-test regression matrix.
3. **Offline working slice** — AI built a local mock server mirroring the Deluge contract exactly, plus a demo storefront, so UI/API were developed and regression-tested without blocking on account setup.
4. **Automated verification** — 10 API contract tests + an 80-check viewport suite across 10 screen classes (1920→320px) in real Chrome, incl. the 375px requirement and a zero-confidential-leak grep of all served content.
5. **Recording & hygiene** — AI recorded the demo footage via the browser automation API, maintained a session handoff log after every change (handoff-manager protocol), and diagnosed the environment block with network/DOM evidence.

## Limitations (honest disclosure)
- No live Zoho Creator/Commerce tenant: signup blocked by network-level host restrictions against the automated browser (accounts.zoho.in serves an empty document; creator.zoho.com intermittently fails DNS). Local suites unaffected.
- Backend is a mock (server.mjs) implementing the exact Deluge `rfqIngest` contract (status codes, error strings, idempotency window); the real Deluge script ships in `creator/` ready to paste.
- Storefront is a local demo page, not a Zoho Commerce theme; theme code ships in `commerce/`, scoped + namespaced per guidelines.
- Matrix Tests 2, 7 (real templates), 9 remain pending live verification; all other tests pass locally (90/90 automated checks).

## Final checklist
- [x] Local prototype runs: `node server.mjs` → http://127.0.0.1:8787
- [x] API contract tests 10/10; viewport suite 80/80; zero confidential leaks; CORS ok
- [x] Demo footage: recordings/rfq-flow.webm + recordings/code-walkthrough.webm
- [x] AI-usage writeup (above)
- [ ] Live preview URL — blocked by environment (disclosed above)
- [ ] Live Zoho footage — same block; swap-in procedure above
