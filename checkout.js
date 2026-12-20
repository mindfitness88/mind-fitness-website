/*
  Mind Fitness Ltd – shared checkout
  Used by the home page (consultation booking + program sign-up) and the shop.

  EDIT THE CONFIG BELOW to change phone numbers, the consultation price or the two booking time options.
  (Fitness program prices are in plan.js. Exchange rates are in currency.js.)
*/
(function () {
  "use strict";

  var CONFIG = {
    whatsapp: "254729694865",              // WhatsApp number, digits only (no +)
    payments: {
      mpesa:  { label: "M-Pesa", icon: "📱", number: "+254 729 694 865", steps: "Open M-Pesa, choose Send Money and enter the number below." },
      momo:   { label: "MoMo",   icon: "📲", number: "+250 792 865 658", steps: "Open your MoMo app or menu, choose Send Money and enter the number below." },
      paypal: { label: "PayPal", icon: "💳", email: "mindfitness88@gmail.com", steps: "Log in to PayPal, choose Send and enter the email below." }
    },
    consultation: {
      priceKES: 2000,                      // consultation price in KES. Other currencies are calculated in currency.js.
      // The two time options offered at booking. weekday: 0 = Sunday ... 6 = Saturday
      slots: [ { weekday: 1, part: "Afternoon" }, { weekday: 2, part: "Morning" } ]
    }
  };
  window.MF_CONFIG = CONFIG;

  /* ---------- helpers ---------- */
  function h(tag, props) {
    var el = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.indexOf("on") === 0 && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  /* Shows the visitor's confirmed currency with the KES price beside it, e.g. "RWF 13,900 (KES 2,000)".
     `exact` (optional) is the unrounded KES value used for the conversion. */
  function money(kes, exact) {
    var C = window.MFCurrency, k = "KES " + Math.round(kes).toLocaleString("en-KE");
    if (!C || C.currency() === "KES") return k;
    return C.formatIn(exact || kes, C.currency()) + " (" + k + ")";
  }
  function countryName() { return window.MFCurrency ? window.MFCurrency.country().name : "Kenya"; }
  function waLink(text) { return "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(text); }

  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function slotOptions() {
    var now = new Date();
    return CONFIG.consultation.slots.map(function (s) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var diff = (s.weekday - d.getDay() + 7) % 7;
      if (diff === 0) diff = 7;
      d.setDate(d.getDate() + diff);
      return DAYS[s.weekday] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + " · " + s.part.toLowerCase();
    });
  }

  function copyText(text, btn) {
    var label = btn.textContent;
    function ok() { btn.textContent = "Copied ✓"; setTimeout(function () { btn.textContent = label; }, 1600); }
    function fallback() {
      var ta = h("textarea", { style: "position:fixed;opacity:0" });
      ta.value = text; document.body.append(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) {}
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
    else fallback();
  }

  /* Records the request in Netlify Forms (visible in your Netlify dashboard under Forms). */
  function recordSubmission(formName, data) {
    var body = new URLSearchParams(Object.assign({ "form-name": formName }, data)).toString();
    return fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body })
      .then(function (r) { return r.ok; })
      .catch(function () { return false; });
  }

  /* ---------- form fields ---------- */
  function fieldEl(f, values) {
    var wrap = h("div", { class: "mf-field" });
    var id = "mf-" + f.name;
    var title = f.label + (f.required ? " *" : "");
    if (f.type === "choice") {
      wrap.append(h("p", { class: "mf-label", text: title }));
      var group = h("div", { class: "mf-choices", role: "radiogroup", "aria-label": f.label });
      f.options.forEach(function (opt, i) {
        var input = h("input", { type: "radio", name: f.name, id: id + "-" + i, value: opt });
        var lab = h("label", { class: "mf-choice", for: id + "-" + i }, input, h("span", { text: opt }));
        if (values && values[f.name] === opt) { input.checked = true; lab.classList.add("sel"); }
        input.addEventListener("change", function () {
          group.querySelectorAll(".mf-choice").forEach(function (l) { l.classList.remove("sel"); });
          lab.classList.add("sel");
        });
        group.append(lab);
      });
      wrap.append(group);
      return wrap;
    }
    wrap.append(h("label", { class: "mf-label", for: id, text: title }));
    var input;
    if (f.type === "textarea") {
      input = h("textarea", { id: id, name: f.name, rows: 3, placeholder: f.placeholder || "" });
    } else if (f.type === "select") {
      input = h("select", { id: id, name: f.name }, h("option", { value: "", text: "Choose…" }));
      f.options.forEach(function (o) { input.append(h("option", { value: o, text: o })); });
    } else {
      input = h("input", { id: id, name: f.name, type: f.type || "text", placeholder: f.placeholder || "", autocomplete: f.autocomplete || "off", inputmode: f.inputmode });
    }
    if (values && values[f.name]) input.value = values[f.name];
    wrap.append(input);
    return wrap;
  }
  function readValues(form, fields) {
    var out = {};
    fields.forEach(function (f) {
      if (f.type === "choice") {
        var c = form.querySelector('input[name="' + f.name + '"]:checked');
        out[f.name] = c ? c.value : "";
      } else {
        out[f.name] = (form.elements[f.name].value || "").trim();
      }
    });
    return out;
  }
  function validate(fields, v) {
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i], val = v[f.name];
      if (f.required && !val) return f.error || ((f.type === "choice" || f.type === "select" ? "Please choose: " : "Please fill in: ") + f.label.toLowerCase() + ".");
      if (val && f.type === "tel" && val.replace(/\D/g, "").length < 9) return "Please enter a valid phone number.";
      if (val && f.type === "email" && !/^\S+@\S+\.\S+$/.test(val)) return "Please enter a valid email address.";
    }
    return "";
  }
  function summaryEl(rows) {
    var dl = h("dl", { class: "mf-summary" });
    rows.forEach(function (r) { dl.append(h("div", {}, h("dt", { text: r[0] }), h("dd", { text: String(r[1]) }))); });
    return dl;
  }

  /* ---------- modal ---------- */
  var current = null;
  function close() {
    if (!current) return;
    current.overlay.remove();
    document.body.classList.remove("mf-lock");
    document.removeEventListener("keydown", current.onKey);
    current = null;
  }

  /*
    opts: {
      title, summary: [[label, value]], fields: [...], needsPayment: bool, amount: number|null,
      formName, submitLabel, buildMessage(values, pay), extraRecord: {...}, doneText
    }
  */
  function open(opts) {
    close();
    var state = { step: 0, values: {}, method: "mpesa", ref: "", saved: null, text: "" };
    var steps = opts.needsPayment ? ["Details", "Payment", "Done"] : ["Details", "Done"];
    var body = h("div", { class: "mf-body" });
    var stepsBar = h("ol", { class: "mf-steps" });
    var modal = h("div", { class: "mf-modal" },
      h("button", { class: "mf-close", type: "button", "aria-label": "Close", text: "×", onclick: close }),
      h("h2", { class: "mf-title", text: opts.title }), stepsBar, body);
    var overlay = h("div", { class: "mf-overlay", role: "dialog", "aria-modal": "true", "aria-label": opts.title }, modal);
    overlay.addEventListener("mousedown", function (e) { if (e.target === overlay) close(); });
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    document.body.append(overlay);
    document.body.classList.add("mf-lock");
    current = { overlay: overlay, onKey: onKey };

    function render() {
      stepsBar.textContent = "";
      steps.forEach(function (s, i) {
        stepsBar.append(h("li", { class: i === state.step ? "on" : (i < state.step ? "done" : ""), text: s }));
      });
      body.textContent = "";
      var name = steps[state.step];
      if (name === "Details") renderDetails();
      else if (name === "Payment") renderPayment();
      else renderDone();
      overlay.scrollTop = 0;
    }

    function renderDetails() {
      if (opts.summary) body.append(summaryEl(opts.summary));
      var form = h("form", { class: "mf-form", novalidate: true });
      var err = h("p", { class: "mf-error", role: "alert" });
      opts.fields.forEach(function (f) { form.append(fieldEl(f, state.values)); });
      form.append(err, h("button", { class: "btn btn-primary mf-wide", type: "submit", text: opts.needsPayment ? "Continue to payment" : (opts.submitLabel || "Submit") }));
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = readValues(form, opts.fields);
        var msg = validate(opts.fields, v);
        if (msg) { err.textContent = msg; return; }
        state.values = v;
        if (opts.needsPayment) { state.step = 1; render(); } else { finish(); }
      });
      body.append(form);
    }

    function renderPayment() {
      var amountLine = opts.amount ? "Amount to pay: " + money(opts.amount, opts.amountExact) : "We'll confirm the amount with you on WhatsApp.";
      body.append(
        h("p", { class: "mf-lead", text: "Choose how you'd like to pay. Pay first, then enter your payment code to confirm." }),
        h("p", { class: "mf-amount", text: amountLine })
      );
      var methods = h("div", { class: "mf-methods", role: "radiogroup", "aria-label": "Payment method" });
      var panel = h("div", { class: "mf-pay-panel" });
      var err = h("p", { class: "mf-error", role: "alert" });
      var refInput = h("input", { type: "text", id: "mf-ref", autocomplete: "off", value: state.ref });
      refInput.addEventListener("input", function () { state.ref = refInput.value; });
      var refLabel = h("label", { class: "mf-label", for: "mf-ref" });

      Object.keys(CONFIG.payments).forEach(function (key) {
        var p = CONFIG.payments[key];
        var input = h("input", { type: "radio", name: "mf-method", value: key });
        var lab = h("label", { class: "mf-method" + (state.method === key ? " sel" : "") }, input, h("span", { class: "ico", text: p.icon }), h("span", { text: p.label }));
        input.checked = state.method === key;
        input.addEventListener("change", function () {
          state.method = key;
          methods.querySelectorAll(".mf-method").forEach(function (l) { l.classList.remove("sel"); });
          lab.classList.add("sel");
          fillPanel();
        });
        methods.append(lab);
      });

      function fillPanel() {
        var p = CONFIG.payments[state.method];
        var target = p.number || p.email;
        panel.textContent = "";
        panel.append(h("p", { text: p.steps }));
        var copyBtn = h("button", { class: "mf-copy", type: "button", text: "Copy" });
        copyBtn.addEventListener("click", function () { copyText(p.number ? p.number.replace(/\s/g, "") : p.email, copyBtn); });
        panel.append(h("div", { class: "mf-copy-row" }, h("strong", { text: target }), copyBtn));
        if (opts.amount) {
          var C = window.MFCurrency, exact = opts.amountExact || opts.amount;
          panel.append(h("p", { text: state.method === "mpesa"
            ? "Send exactly KES " + Math.round(opts.amount).toLocaleString("en-KE") + "."
            : state.method === "momo"
              ? "Send the equivalent in Rwandan francs: " + C.formatIn(exact, "RWF") + " (equal to KES " + Math.round(opts.amount).toLocaleString("en-KE") + "). If unsure, message us on WhatsApp first."
              : "Send the equivalent in US dollars: " + C.formatIn(exact, "USD") + " (equal to KES " + Math.round(opts.amount).toLocaleString("en-KE") + "). If unsure, message us on WhatsApp first." }));
        }
        panel.append(h("p", { text: "You will receive a confirmation message. Copy the code from it into the box below." }));
        refLabel.textContent = { mpesa: "M-Pesa confirmation code *", momo: "MoMo transaction ID *", paypal: "PayPal transaction ID *" }[state.method];
      }
      fillPanel();

      var payBtn = h("button", { class: "btn btn-primary mf-wide", type: "button", text: "I've paid – confirm" });
      payBtn.addEventListener("click", function () {
        var ref = refInput.value.trim();
        if (ref.length < 6) { err.textContent = "Please enter the payment code from your confirmation message."; return; }
        state.ref = ref;
        finish();
      });
      var back = h("button", { class: "mf-back", type: "button", text: "← Back to details", onclick: function () { state.step = 0; render(); } });
      body.append(methods, panel, h("div", { class: "mf-ref" }, refLabel, refInput), err, payBtn, back);
    }

    function finish() {
      state.step = steps.length - 1;
      var pay = opts.needsPayment ? { method: CONFIG.payments[state.method].label, ref: state.ref } : null;
      state.text = opts.buildMessage(state.values, pay);
      var record = Object.assign({}, state.values, opts.extraRecord || {});
      if (pay) { record.payment_method = pay.method; record.payment_reference = pay.ref; }
      if (opts.amount) record.amount_kes = String(opts.amount);
      if (window.MFCurrency) {
        record.country = countryName(); record.currency = window.MFCurrency.currency();
        if (opts.amount) record.amount_local = window.MFCurrency.formatIn(opts.amountExact || opts.amount, window.MFCurrency.currency());
      }
      state.saved = null;
      render();
      recordSubmission(opts.formName, record).then(function (ok) {
        state.saved = ok;
        if (current && current.overlay.isConnected) render();
      });
    }

    function renderDone() {
      var saved = state.saved;
      var warn = saved === false;
      var msg;
      if (saved === null) msg = "Saving your details…";
      else if (warn) msg = "Please tap the button below to send your details to us on WhatsApp. That is how we receive your request, so please don't skip it.";
      else msg = "We've received your details. " + (opts.doneText || "") + " Tap below to also send them on WhatsApp so we can respond faster.";
      var wrap = h("div", { class: "mf-done" },
        h("div", { class: "mf-tick" + (warn ? " warn" : ""), text: warn ? "!" : "✓" }),
        h("h3", { text: warn ? "One last step" : "Almost done" }),
        h("p", { text: msg }),
        h("a", { class: "btn btn-wa mf-wide", href: waLink(state.text), target: "_blank", rel: "noopener", text: "Send on WhatsApp" }),
        h("button", { class: "mf-back", type: "button", text: "Close", onclick: close })
      );
      body.append(wrap);
    }

    render();
  }

  /* ---------- the two home-page flows ---------- */
  function book() {
    var c = CONFIG.consultation;
    open({
      title: "Book a 20-minute consultation",
      needsPayment: true,
      formName: "booking",
      amount: c.priceKES,
      summary: [["Session", "20-minute counselling consultation"], ["Country", countryName()], ["Price", c.priceKES ? money(c.priceKES) : "Confirmed on WhatsApp"]],
      fields: [
        { name: "slot", type: "choice", label: "Choose a time", required: true, error: "Please choose one of the two times.", options: slotOptions() },
        { name: "name", label: "Full name", required: true, autocomplete: "name" },
        { name: "phone", type: "tel", label: "WhatsApp number", required: true, autocomplete: "tel", placeholder: "+254…", inputmode: "tel" },
        { name: "email", type: "email", label: "Email (optional)", autocomplete: "email" }
      ],
      doneText: "We'll verify your payment and confirm your appointment on WhatsApp.",
      buildMessage: function (v, pay) {
        return "Hello Mind Fitness, I would like to book a 20-minute consultation.\n\n" +
          "Time: " + v.slot + "\n" +
          "Name: " + v.name + "\n" +
          "Phone: " + v.phone + "\n" +
          "Country: " + countryName() + "\n" +
          (v.email ? "Email: " + v.email + "\n" : "") +
          "Paid via: " + pay.method + "\n" +
          "Payment code: " + pay.ref + "\n" +
          (c.priceKES ? "Amount: " + money(c.priceKES) + "\n" : "");
      }
    });
  }

  function program() {
    var plan = window.MFPlan ? window.MFPlan.get() : null;
    var planRows = plan ? [
      ["Program", plan.type],
      ["Subscription", plan.period + " (" + plan.months + (plan.months === 1 ? " month)" : " months)")],
      plan.sessions ? ["Sessions per month", plan.sessions] : null,
      ["Country", countryName()],
      ["Total", money(plan.kesTotal)]
    ].filter(Boolean) : [];
    open({
      title: "Begin the Mind Fitness program",
      needsPayment: false,
      formName: "program",
      submitLabel: "Submit my details",
      summary: planRows.concat([["Next step", "Share a few details and we'll reply on WhatsApp to confirm your plan."]]),
      extraRecord: plan ? { plan: plan.type, billing: plan.period, sessions_per_month: plan.sessions ? String(plan.sessions) : "", total_kes: String(plan.kesTotal), total_local: money(plan.kesTotal) } : {},
      fields: [
        { name: "name", label: "Full name", required: true, autocomplete: "name" },
        { name: "phone", type: "tel", label: "WhatsApp number", required: true, autocomplete: "tel", placeholder: "+254…", inputmode: "tel" },
        { name: "goal", type: "select", label: "What are you aiming for?", required: true, error: "Please choose what you are aiming for.",
          options: ["Resilience and stress management", "Confidence and focus", "Athletic or sports performance", "Team or corporate program", "Not sure yet"] }
      ],
      doneText: "We'll reply on WhatsApp with the next steps.",
      buildMessage: function (v) {
        return "Hello Mind Fitness, I would like to begin the Mind Fitness program.\n\n" +
          (plan ? "Program: " + plan.type + "\n" +
            "Subscription: " + plan.period + " (" + plan.months + (plan.months === 1 ? " month" : " months") + ")\n" +
            (plan.sessions ? "Sessions per month: " + plan.sessions + "\n" : "") +
            "Total: " + money(plan.kesTotal) + "\n" : "") +
          "Country: " + countryName() + "\n" +
          "Name: " + v.name + "\nPhone: " + v.phone + "\nGoal: " + v.goal;
      }
    });
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-action]");
    if (!t) return;
    var a = t.getAttribute("data-action");
    if (a === "book") { e.preventDefault(); book(); }
    else if (a === "program") { e.preventDefault(); program(); }
  });

  window.MindCheckout = { open: open, close: close, money: money, waLink: waLink, config: CONFIG };
})();
