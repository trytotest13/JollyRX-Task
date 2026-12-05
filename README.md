# JollyRx: B2B pharma CDMO prototype

Employer assignment submission: a B2B pharmaceutical contract-manufacturing prototype built on the Zoho stack design (Zoho Creator internal vault + Zoho Commerce masked storefront), with fictional dummy data. Confidential fields (real plant name, factory address, license no.) never appear publicly. Buyers see only Masked Node ID, Dosage Form, Certification, MOQ. RFQs flow back mapped to the Node ID.

## Submission pack
1. `SUBMISSION.md`: deliverables (a) preview URL status, (b) screen recording, (c) AI-usage writeup, plus honest limitations
2. `recordings/`: `rfq-flow.webm` (RFQ end to end) and `code-walkthrough.webm` (the shipped code)

## The prototype
| Path | What |
|------|------|
| `demo/products.html` + `server.mjs` | Runnable storefront demo plus same-contract mock API. `npm start` serves it at http://127.0.0.1:8787 (also the `/code` walkthrough page) |
| `creator/` | Plants + RFQ_Inquiries form specs, dummy data, Deluge scripts (auto Node ID workflow, `rfqIngest` REST function) |
| `commerce/` | Catalog spec (masked products), theme CSS (hides price/cart), namespaced RFQ modal JS |

## Verification
- `tests/api.test.mjs`: API contract suite, 10/10 green
- `tests/viewport.test.mjs`: 10 screen sizes, 8 checks each, 80/80 green
- `tests/REGRESSION_MATRIX.md`: 10-item matrix with live statuses

## Status
Offline prototype complete and verified. Live Zoho tenant deferred (environment block); see SUBMISSION.md limitations and the inline swap-in procedure there.
