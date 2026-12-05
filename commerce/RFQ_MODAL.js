/* ============================================================
 * JollyRx — RFQ Modal (Graphify N4)
 * Namespaced (jollyrx-*). One block, one responsibility.
 * ============================================================ */
(function () {
  "use strict";

  /* Endpoint/token resolution: window.JOLLYRX_CONFIG may override these
     (used by the local demo/mock server). Fill the defaults after publishing
     rfqIngest (Creator → Extensions → REST API). */
  var cfg = window.JOLLYRX_CONFIG || {};
  var ENDPOINT = cfg.endpoint || "https://creator.zoho.com/api/v2/<ORG>/<APP>/function/rfqIngest";
  var AUTH_TOKEN = cfg.token || "<PUBLISHED_TOKEN>";

  var NS = "jollyrx";
  var overlay = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function openModal(nodeId) {
    if (overlay) return;
    overlay = el("div", NS + "-modal-overlay");

    var box = el("div", NS + "-modal");
    box.appendChild(el("h3", null, "Request Quote"));
    box.appendChild(el("div", NS + "-node", "Node: " + nodeId));

    var groups = [
      ["buyer_name", "Buyer Name", "text", "e.g. Acme Pharma"],
      ["email", "Business Email", "email", "you@company.com"],
      ["qty", "Target Quantity", "number", "e.g. 50000"]
    ];
    var inputs = {};
    groups.forEach(function (g) {
      var grp = el("div", NS + "-form-group");
      grp.appendChild(el("label", null, g[1]));
      var input = el("input");
      input.type = g[2];
      input.name = g[0];
      input.placeholder = g[3];
      input.required = true;
      grp.appendChild(input);
      grp.appendChild(el("div", NS + "-error", ""));
      box.appendChild(grp);
      inputs[g[0]] = input;
    });

    var actions = el("div", NS + "-modal-actions");
    var submit = el("button", NS + "-submit", "Send RFQ");
    var cancel = el("button", NS + "-cancel", "Cancel");
    actions.appendChild(submit);
    actions.appendChild(cancel);
    box.appendChild(actions);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    function close() {
      if (overlay) { overlay.remove(); overlay = null; }
    }
    cancel.addEventListener("click", close);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });

    submit.addEventListener("click", function () {
      var ok = validate(inputs);
      if (!ok) return;
      submit.disabled = true; /* disable double-submit */
      submit.textContent = "Sending…";
      postRfq(nodeId, inputs, function (err) {
        submit.disabled = false;
        submit.textContent = "Send RFQ";
        if (err) {
          showError(box, err);
          return;
        }
        toast("RFQ received — we'll get back to you.");
        close();
      });
    });
  }

  function validate(inputs) {
    var valid = true;
    var name = inputs.buyer_name.value.trim();
    var email = inputs.email.value.trim();
    var qty = inputs.qty.value.trim();

    setError(inputs.buyer_name, name ? "" : "Name is required.");
    setError(inputs.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "Enter a valid email.");
    setError(inputs.qty, (/^\d+$/.test(qty) && Number(qty) > 0) ? "" : "Quantity must be a positive number.");

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d+$/.test(qty) || Number(qty) <= 0) valid = false;
    return valid;
  }

  function setError(input, msg) {
    input.parentNode.querySelector("." + NS + "-error").textContent = msg;
    input.style.borderColor = msg ? "#d32f2f" : "";
  }

  function showError(box, msg) {
    var err = box.querySelector("." + NS + "-error");
    if (err) { err.textContent = msg; }
    else { toast(msg); }
  }

  function toast(msg) {
    var t = el("div", NS + "-toast", msg);
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3500);
  }

  function postRfq(nodeId, inputs, cb) {
    var payload = {
      node_id: nodeId,
      buyer_name: inputs.buyer_name.value.trim(),
      email: inputs.email.value.trim(),
      target_qty: Number(inputs.qty.value.trim())
    };
    fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Zoho-oauthtoken " + AUTH_TOKEN
      },
      body: JSON.stringify(payload)
    })
      .then(function (res) { return res.json().catch(function () { return { status: res.status }; }); })
      .then(function (data) {
        if (!data || data.status !== 200) {
          console.error("[jollyrx] RFQ rejected:", data);
          cb((data && data.error) || "Request failed (" + (data && data.status) + ").");
        } else {
          cb(null);
        }
      })
      .catch(function (err) {
        console.error("[jollyrx] RFQ network error:", err);
        cb("Network error — please try again.");
      });
  }

  function init() {
    /* Attach RFQ button to every product page (list & detail).
       Product blocks are themed; we hook on a common container. */
    document.querySelectorAll(".product, .product-item, .product-detail").forEach(function (p) {
      if (p.querySelector("." + NS + "-rfq-btn")) return;
      var nodeId = (p.getAttribute("data-node-id")) ||
        (p.querySelector("h1, h2, h3") || {}).textContent || "";
      nodeId = nodeId.trim();
      if (!nodeId) return;
      var btn = el("button", NS + "-rfq-btn", "Request Quote (RFQ)");
      btn.type = "button";
      btn.addEventListener("click", function () { openModal(nodeId); });
      p.appendChild(btn);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
