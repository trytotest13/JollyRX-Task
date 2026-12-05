/* ============================================================
 * JollyRx — local mock server (Graphify N7/N8)
 *
 * Serves the storefront demo and mirrors the Deluge rfqIngest()
 * contract EXACTLY (same status codes + error strings):
 *   200 rfq_received | 400 missing_fields / invalid_email /
 *   invalid_qty / unknown_node_id | 409 duplicate_request
 *
 * Run:  node server.mjs        (default port 8787)
 * ============================================================ */
import http from "node:http";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.PORT || 8787);
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const TOKEN = process.env.JOLLYRX_TOKEN || "demo-token";

/* ---- /code: walkthrough page showing the real artifacts (for the recording) ---- */
const CODE_FILES = [
  ["creator/DELUGE_NODE_ID.txt", "Deluge — auto Node ID workflow (Graphify N2)"],
  ["creator/DELUGE_RFQ_INGEST.txt", "Deluge — rfqIngest REST function (Graphify N5)"],
  ["commerce/THEME.css", "Theme CSS — hide retail chrome + RFQ modal styles (Graphify N4)"],
  ["commerce/RFQ_MODAL.js", "Storefront JS — RFQ modal + validation + POST (Graphify N4)"],
];

function codePage() {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let body = "";
  for (const [file, label] of CODE_FILES) {
    let src;
    try { src = readFileSync(path.join(ROOT, file), "utf8"); }
    catch { src = "// missing: " + file; }
    body += `<h2>${label}<br><small>${file}</small></h2><pre><code>${esc(src)}</code></pre>`;
  }
  return `<!doctype html><html><head><meta charset="utf-8"><title>JollyRx — code walkthrough</title>
<style>body{font-family:ui-monospace,Consolas,monospace;background:#0f172a;color:#e2e8f0;padding:24px;max-width:1000px;margin:auto}
h1{color:#5eead4}h2{color:#5eead4;margin:32px 0 8px;font-size:15px}h2 small{color:#94a3b8;font-weight:400}
pre{background:#1e293b;padding:16px;border-radius:8px;overflow:auto;font-size:12px;line-height:1.5;border:1px solid #334155}</style>
</head><body><h1>JollyRx — code walkthrough (Graphify N2 / N4 / N5)</h1>
<p>Every artifact below ships in this repo and runs unmodified against live Zoho (paste into Creator / Commerce theme editor per ZOHO_RUNBOOK.md).</p>
${body}</body></html>`;
}

/* ---- masked catalog (public-only fields; mirrors creator/DUMMY_DATA.md) ---- */
const NODES = new Map([
  ["NODE-BD-01", { id: 1, molecule: "Paracetamol 500mg", dosage: "Tablet", cert: "WHO-GMP", moq: 100000 }],
  ["NODE-GJ-02", { id: 2, molecule: "Amoxicillin", dosage: "Capsule", cert: "Schedule M", moq: 250000 }],
  ["NODE-MH-03", { id: 3, molecule: "Ceftriaxone 1g", dosage: "Injectable", cert: "WHO-GMP", moq: 50000 }],
]);

let seq = 0;
const inquiries = []; // {id, node_id, buyer_name, email, target_qty, created_at}

const STATIC = {
  "/": { file: "demo/products.html", type: "text/html; charset=utf-8" },
  "/demo/products.html": { file: "demo/products.html", type: "text/html; charset=utf-8" },
  "/commerce/THEME.css": { file: "commerce/THEME.css", type: "text/css; charset=utf-8" },
  "/commerce/RFQ_MODAL.js": { file: "commerce/RFQ_MODAL.js", type: "text/javascript; charset=utf-8" },
};

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on("end", () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch { reject(new Error("bad_json")); }
    });
    req.on("error", reject);
  });
}

function validate(payload) {
  if (payload.node_id == null || payload.buyer_name == null || payload.email == null || payload.target_qty == null) {
    return { status: 400, error: "missing_fields" };
  }
  const email = String(payload.email).trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: 400, error: "invalid_email" };
  }
  const qty = Number(payload.target_qty);
  if (!Number.isFinite(qty) || qty <= 0) {
    return { status: 400, error: "invalid_qty" };
  }
  if (!NODES.has(String(payload.node_id).trim())) {
    return { status: 400, error: "unknown_node_id" };
  }
  return { ok: true, email, qty };
}

function isDuplicate(email, nodeId) {
  const now = Date.now();
  return inquiries.some((i) =>
    i.email === email && i.node_id === nodeId && (now - i.created_at) < 60000
  );
}

async function handleApi(req, res) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    });
    return res.end();
  }

  if (req.method === "GET" && req.url === "/api/inquiries") {
    return json(res, 200, { inquiries });
  }
  if (req.method === "GET" && req.url === "/api/health") {
    return json(res, 200, { status: "ok", nodes: NODES.size });
  }

  if (req.method === "POST" && req.url === "/api/rfqIngest") {
    const auth = req.headers.authorization || "";
    if (auth !== "Zoho-oauthtoken " + TOKEN) {
      return json(res, 401, { status: 401, error: "unauthorized" });
    }
    let payload;
    try { payload = await readBody(req); }
    catch { return json(res, 400, { status: 400, error: "bad_json" }); }

    const v = validate(payload);
    if (!v.ok) return json(res, v.status, { status: v.status, error: v.error });

    const nodeId = String(payload.node_id).trim();
    const buyerName = String(payload.buyer_name).trim();
    if (!buyerName) return json(res, 400, { status: 400, error: "missing_fields" });

    if (isDuplicate(v.email, nodeId)) {
      return json(res, 409, { status: 409, error: "duplicate_request" });
    }

    const record = {
      id: ++seq,
      node_id: nodeId,
      buyer_name: buyerName,
      email: v.email,
      target_qty: v.qty,
      created_at: Date.now(),
    };
    inquiries.push(record);
    return json(res, 200, { status: 200, message: "rfq_received", inquiry_id: record.id });
  }

  return json(res, 404, { status: 404, error: "not_found" });
}

const server = http.createServer(async (req, res) => {
  if (req.url.startsWith("/api/")) return handleApi(req, res);

  if (req.url === "/code") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(codePage());
  }

  const spec = STATIC[req.url];
  if (!spec) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("404 Not Found");
  }
  try {
    const content = await readFile(path.join(ROOT, spec.file));
    res.writeHead(200, { "Content-Type": spec.type });
    res.end(content);
  } catch {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("500 read error");
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`JollyRx demo: http://127.0.0.1:${PORT}`);
  console.log(`Mock RFQ API: http://127.0.0.1:${PORT}/api/rfqIngest`);
});
