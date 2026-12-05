/* ============================================================
 * JollyRx — API contract tests vs the mock server (regression
 * matrix Tests 3–6, 10, plus idempotency).
 * Run with the server up:  node tests/api.test.mjs
 * ============================================================ */
const BASE = process.env.BASE_URL || "http://127.0.0.1:8787";
const ENDPOINT = `${BASE}/api/rfqIngest`;

let passed = 0, failed = 0;

async function post(payload) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Zoho-oauthtoken demo-token" },
    body: JSON.stringify(payload),
  });
  return { status: res.status, body: await res.json() };
}

async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (e) {
    failed++;
    console.error(`FAIL  ${name} — ${e.message}`);
  }
}

const assert = {
  eq(actual, expected, label) {
    if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
  },
  ok(value, label) { if (!value) throw new Error(label); },
};

const valid = { node_id: "NODE-GJ-02", buyer_name: "Acme Pharma", email: "procurement@acme.com", target_qty: 50000 };
let inquiryId = null;

await check("3. RFQ happy path → 200 + record", async () => {
  const r = await post(valid);
  assert.eq(r.status, 200, "status");
  assert.eq(r.body.message, "rfq_received", "message");
  assert.ok(r.body.inquiry_id > 0, "inquiry_id");
  inquiryId = r.body.inquiry_id;
});

await check("4a. empty buyer name → 400 missing_fields", async () => {
  const r = await post({ ...valid, buyer_name: "   " });
  assert.eq(r.status, 400, "status");
  assert.eq(r.body.error, "missing_fields", "error");
});

await check("4b. bad email → 400 invalid_email", async () => {
  const r = await post({ ...valid, email: "not-an-email" });
  assert.eq(r.status, 400, "status");
  assert.eq(r.body.error, "invalid_email", "error");
});

await check("4c. qty=0 → 400 invalid_qty", async () => {
  const r = await post({ ...valid, target_qty: 0 });
  assert.eq(r.status, 400, "status");
  assert.eq(r.body.error, "invalid_qty", "error");
});

await check("4d. qty=\"abc\" → 400 invalid_qty", async () => {
  const r = await post({ ...valid, target_qty: "abc" });
  assert.eq(r.status, 400, "status");
  assert.eq(r.body.error, "invalid_qty", "error");
});

await check("4e. missing field → 400 missing_fields", async () => {
  const { target_qty, ...rest } = valid;
  const r = await post(rest);
  assert.eq(r.status, 400, "status");
  assert.eq(r.body.error, "missing_fields", "error");
});

await check("6. nonexistent node ID → 400 unknown_node_id", async () => {
  const r = await post({ ...valid, node_id: "NODE-XX-99" });
  assert.eq(r.status, 400, "status");
  assert.eq(r.body.error, "unknown_node_id", "error");
});

await check("5. duplicate submit within 60s → 409 duplicate_request", async () => {
  const r = await post(valid);
  assert.eq(r.status, 409, "status");
  assert.eq(r.body.error, "duplicate_request", "error");
});

await check("10. missing auth → 401 (mock token gate)", async () => {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(valid),
  });
  assert.eq(res.status, 401, "status");
});

await check("inquiries endpoint exposes record with correct node ID", async () => {
  const res = await fetch(`${BASE}/api/inquiries`);
  const data = await res.json();
  const rec = data.inquiries.find((i) => i.id === inquiryId);
  assert.ok(rec, "record exists");
  assert.eq(rec.node_id, "NODE-GJ-02", "node_id");
  assert.eq(rec.email, valid.email, "email");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
