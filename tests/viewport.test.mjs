/* ============================================================
 * JollyRx — viewport test suite (regression Tests 7–8, every
 * screen class). Drives real Chrome via puppeteer-core against
 * the local demo server. Saves screenshots per viewport.
 *
 * Run:  node tests/viewport.test.mjs
 * ============================================================ */
import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE = "http://127.0.0.1:8787";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "screenshots");
mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { name: "desktop-1920",  width: 1920, height: 1080 },
  { name: "desktop-1440",  width: 1440, height: 900 },
  { name: "laptop-1366",   width: 1366, height: 768 },
  { name: "tablet-land-1024", width: 1024, height: 768 },
  { name: "tablet-port-768",  width: 768,  height: 1024 },
  { name: "mobile-430",     width: 430,  height: 932 },
  { name: "mobile-390",     width: 390,  height: 844 },
  { name: "mobile-375",     width: 375,  height: 667 },
  { name: "mobile-360",     width: 360,  height: 800 },
  { name: "mobile-320",     width: 320,  height: 568 },
];

let pass = 0, fail = 0;
const failures = [];

function record(ok, label, detail) {
  if (ok) { pass++; console.log(`  PASS  ${label}`); }
  else { fail++; failures.push(`${label}: ${detail}`); console.error(`  FAIL  ${label} — ${detail}`); }
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"],
});

for (const vp of VIEWPORTS) {
  const page = await browser.newPage();
  await page.setViewport({ width: vp.width, height: vp.height });
  console.log(`\n=== ${vp.name} (${vp.width}×${vp.height}) ===`);
  await page.goto(BASE, { waitUntil: "networkidle0", timeout: 20000 });

  /* --- overflow check --- */
  const overflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
  }));
  record(overflow.scrollW <= overflow.innerW, "no horizontal overflow",
    `scrollWidth ${overflow.scrollW} > innerWidth ${overflow.innerW}`);
  await page.screenshot({ path: path.join(OUT, `${vp.name}-base.png`) });

  /* --- retail chrome must be hidden (Matrix Test 7) --- */
  const chromeHidden = await page.evaluate(() => {
    const hide = (sel) => {
      const el = document.querySelector(sel);
      return el ? getComputedStyle(el).display === "none" : false;
    };
    return { price: hide(".price"), cart: hide(".add-to-cart") };
  });
  record(chromeHidden.price, "price hidden", `display=${chromeHidden.price}`);
  record(chromeHidden.cart, "cart button hidden", `display=${chromeHidden.cart}`);

  /* --- RFQ button present + visible --- */
  const btnVisible = await page.evaluate(() => {
    const b = document.querySelector(".jollyrx-rfq-btn");
    if (!b) return { exists: false };
    const r = b.getBoundingClientRect();
    return { exists: true, within: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth };
  });
  record(btnVisible.exists && btnVisible.within, "RFQ button visible in viewport",
    JSON.stringify(btnVisible));

  /* --- open modal, check it fits within viewport --- */
  await page.click(".jollyrx-rfq-btn");
  await page.waitForSelector(".jollyrx-modal", { visible: true, timeout: 5000 });
  const modalFit = await page.evaluate(() => {
    const m = document.querySelector(".jollyrx-modal").getBoundingClientRect();
    const inputs = [...document.querySelectorAll(".jollyrx-form-group input")].map((i) => {
      const r = i.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
    });
    return {
      fits: m.top >= 0 && m.left >= 0 && m.bottom <= innerHeight && m.right <= innerWidth,
      inputsVisible: inputs.every(Boolean),
    };
  });
  record(modalFit.fits, "modal fully inside viewport", JSON.stringify(modalFit));
  record(modalFit.inputsVisible, "all modal inputs usable", JSON.stringify(modalFit));
  await page.screenshot({ path: path.join(OUT, `${vp.name}-modal.png`) });

  /* --- end-to-end RFQ submit (unique email per run+viewport, so the
        60s idempotency gate never misattributes a retry as a failure) --- */
  const uniq = `vp-${vp.name.replace(/[^a-z0-9]/gi, "")}-${Date.now()}@test.local`;
  await page.type('input[name="buyer_name"]', "Viewport Test Co");
  await page.type('input[name="email"]', uniq);
  await page.type('input[name="qty"]', "5000");
  await page.click(".jollyrx-submit");
  const toastOk = await page.waitForSelector(".jollyrx-toast", { visible: true, timeout: 8000 })
    .then(() => true)
    .catch(() => false);
  record(toastOk, "RFQ submitted → success toast", "toast not shown");
  await page.screenshot({ path: path.join(OUT, `${vp.name}-toast.png`) });

  /* modal should have closed after success */
  const overlayGone = await page.evaluate(() => !document.querySelector(".jollyrx-modal-overlay"));
  await new Promise((r) => setTimeout(r, 400));
  record(overlayGone, "modal auto-closed after success", "overlay still present");

  await page.close();
}

await browser.close();
console.log(`\n==== ${pass} passed, ${fail} failed ====`);
if (failures.length) {
  console.error("Failures:\n" + failures.map((f) => " - " + f).join("\n"));
  process.exit(1);
}
