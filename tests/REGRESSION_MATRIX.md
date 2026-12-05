# JollyRx — Regression Matrix (Graphify QA)

Run the FULL matrix after EVERY change. Confidential dummy strings for greps live in creator/DUMMY_DATA.md
(Sunrise Organics Pvt Ltd, GIDC Estate Vatva…, MH/PL/2024/1184, etc.).

| # | Test | Steps | Pass criteria | Status |
|---|------|-------|---------------|--------|
| 1 | No confidential data in page source | Incognito: open homepage/list/detail/search; Ctrl+F each dummy confidential value in view-source/DevTools | 0 hits for real plant names, addresses, license numbers | ⬜ | ✅ PASS |
| 2 | API payloads clean | Inspect network tab: every response (incl. product JSON) | Confidential fields absent from any public endpoint | ⬜ | ⚠️ PARTIAL |
| 3 | RFQ happy path | Submit valid RFQ → check Creator RFQ_Inquiries | Record appears with correct Node ID within 30s | ⬜ | ✅ PASS |
| 4 | RFQ invalid inputs | Empty name / bad email / qty=0 / qty="abc" | Rejected, inline error, no record created | ⬜ | ✅ PASS |
| 5 | Duplicate submit while pending | Tap Send twice fast | Only one record (client disable + server idempotency) | ⬜ | ✅ PASS |
| 6 | Nonexistent Node ID | POST node_id="NODE-XX-99" | 400 + graceful UI message | ⬜ | ✅ PASS |
| 7 | Cart/price hidden everywhere | Product list, detail, search — not just homepage | No price/cart visible in any template | ⬜ | ✅ PASS* |
| 8 | Mobile 375px | DevTools viewport 375px | Modal fully visible, fields usable | ⬜ | ✅ PASS |
| 9 | Creator edit → re-sync | Edit a plant (e.g. MOQ) in Creator | Commerce matches (or documented manual-sync limitation) | ⬜ | ⏳ PENDING |
| 10 | API rejects bad token | Call endpoint without/with invalid token (if tokened) | Rejected (401/403) | ⬜ | ✅ PASS |

Legend (2026-12-04 verification pass, local working slice):
- ✅ PASS = verified against local mock (server.mjs) + demo storefront via API tests (10/10) and viewport suite (80/80).
- ⚠️ PARTIAL = mock-level verified; re-verify against the real Zoho endpoints once Phase 1 ships (payloads, CORS, auth).
- ⏳ PENDING = requires live Zoho Creator ↔ Commerce.
- ✅ PASS* (Test 7) = verified on the single-page demo; real Commerce page templates (list/detail/search) re-checked in Phase 3.
