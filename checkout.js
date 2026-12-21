/*
  Mind Fitness Ltd – shared checkout
  Used by the home page (consultation booking + program sign-up) and the shop.

  EDIT THE CONFIG BELOW to change phone numbers, the consultation price, the days and times offered,
  or the counselling services and their prices. (Fitness program prices are in plan.js.
  Exchange rates are in currency.js.)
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
      priceKES: 2000                       // consultation price in KES. Other currencies are calculated in currency.js.
    },
    // Booking times: the visitor picks a day (starting tomorrow, Monday to Sunday), then a time of day.
    availability: { days: 7, parts: ["Afternoon", "Evening"] },
    /*
      Counselling services. Prices are in KES (kes: null means "quote on WhatsApp").
      Each service has one or more options. Sessions are 60 minutes unless an option says otherwise.
    */
    services: [
      { id: "individual", icon: "🧠", name: "Individual Psychotherapy",
        desc: "One-on-one therapy for anxiety, depression, trauma, stress, relationship concerns and personal growth.",
        options: [ { label: "One-on-one session (in person)", kes: 5000, duration: "60 min" } ] },
      { id: "sports", icon: "🎯", name: "Sports and Performance Psychology",
        desc: "Mental skills training for athletes and teams including confidence, focus, emotional regulation and performance under pressure.",
        options: [ { label: "Performance session", kes: 5000, duration: "60 min" } ] },
      { id: "child", icon: "👪", name: "Child and Adolescent Mental Health",
        desc: "Therapeutic support for children and teenagers navigating emotional, behavioural and developmental challenges.",
        options: [ { label: "Child or teen session", kes: 5000, duration: "60 min" } ] },
      { id: "corporate", icon: "💼", name: "Corporate Wellness Programs",
        desc: "Employee Assistance Programs, resilience training, leadership development and mental health awareness for organizations.",
        options: [
          { label: "In-person staff talk", kes: 20000, duration: "Up to 90 min" },
          { label: "In-person extended session", kes: 30000, duration: "Over 90 min, up to 2 hours" },
          { label: "Virtual staff talk", kes: 15000, duration: "Length agreed with you" },
          { label: "Request a quote (EAP or ongoing programs)", kes: null, duration: "Tailored to your team" }
        ] },
      { id: "couples", icon: "👥", name: "Couples and Family Therapy",
        desc: "Strengthening relationships, improving communication and resolving conflict within families and partnerships.",
        options: [ { label: "Couple or family session", kes: 8000, duration: "60 min" } ] },
      { id: "mens", icon: "😎", name: "Men's Mental Health",
        desc: "A safe, judgement-free space for men to address emotional wellbeing, stress, identity and life transitions.",
        options: [ { label: "Men's session", kes: 5000, duration: "60 min" } ] },
      { id: "assessments", icon: "📋", name: "Psychological Assessments",
        desc: "Comprehensive psychological evaluations and diagnostic assessments for clinical, academic and occupational purposes.",
        options: [ { label: "Assessment session", kes: 10000, duration: "60 min" } ] },
      { id: "telehealth", icon: "💻", name: "Online Telehealth Sessions",
        desc: "Secure, confidential online counselling sessions available from anywhere in the world.",
        options: [ { label: "Online session", kes: 4000, duration: "60 min" } ] }
    ]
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
  /* Next days from tomorrow, e.g. "Monday 22 Dec (tomorrow)". The visitor then picks Afternoon or Evening. */
  function dayOptions() {
    var out = [], now = new Date();
    for (var i = 1; i <= CONFIG.availability.days; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      out.push(DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + (i === 1 ? " (tomorrow)" : ""));
    }
    return out;
  }
  function findService(key) {
    var list = CONFIG.services;
    for (var i = 0; i < list.length; i++) if (list[i].id === key || list[i].name === key) return list[i];
    return null;
  }
  function optionFor(v) {
    var svc = v && v.service ? findService(v.service) : null;
    if (!svc) return null;
    for (var i = 0; i < svc.options.length; i++) if (svc.options[i].label === v.option) return svc.options[i];
    return svc.options.length === 1 ? svc.options[0] : null;
  }
  function fromText(svc) {
    var C = window.MFCurrency, priced = svc.options.filter(function (o) { return o.kes != null; });
    if (!priced.length) return "Quote on WhatsApp";
    var min = Math.min.apply(null, priced.map(function (o) { return o.kes; }));
    var base = C ? C.format(min) : "KES " + min.toLocaleString("en-KE");
    return svc.options.length === 1 ? base + " · " + svc.options[0].duration : "From " + base;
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
  function servicesField(f, values) {
    var wrap = h("div", { class: "mf-field" });
    wrap.append(h("p", { class: "mf-label", text: f.label + " *" }));
    var group = h("div", { class: "mf-services", role: "radiogroup", "aria-label": f.label });
    var summary = h("p", { class: "mf-selected", "aria-live": "polite" });
    var C = window.MFCurrency;
    var sel = { svc: values && values.service ? findService(values.service) : null, opt: null };
    if (sel.svc) {
      sel.opt = sel.svc.options.length === 1 ? sel.svc.options[0] : (sel.svc.options.filter(function (o) { return o.label === (values && values.option); })[0] || null);
    }
    function priceOf(o) { return o.kes == null ? "Quote on WhatsApp" : (C ? C.format(o.kes) : "KES " + o.kes.toLocaleString("en-KE")); }
    function render(focusKey) {
      group.textContent = "";
      CONFIG.services.forEach(function (svc) {
        var on = sel.svc === svc;
        var input = h("input", { type: "radio", name: "service", value: svc.id });
        input.checked = on;
        input.addEventListener("change", function () {
          sel.svc = svc; sel.opt = svc.options.length === 1 ? svc.options[0] : null;
          render(svc.id);
        });
        var head = h("label", { class: "mf-svc" }, input,
          h("span", { class: "ico", text: svc.icon }),
          h("span", { class: "txt" }, h("strong", { text: svc.name }), h("span", { class: "price", text: fromText(svc) })));
        var wrapEl = h("div", { class: "mf-svc-wrap" + (on ? " sel" : "") }, head);
        if (on) {
          var more = h("div", { class: "mf-svc-more" }, h("p", { class: "desc", text: svc.desc }));
          if (svc.options.length > 1) {
            more.append(h("p", { class: "mf-label", text: "Choose an option" }));
            svc.options.forEach(function (o, i) {
              var oi = h("input", { type: "radio", name: "option", value: String(i) });
              oi.checked = sel.opt === o;
              oi.addEventListener("change", function () { sel.opt = o; render(); });
              more.append(h("label", { class: "mf-opt" + (sel.opt === o ? " sel" : "") }, oi,
                h("span", { class: "txt" }, h("strong", { text: o.label }), h("span", { class: "price", text: priceOf(o) + " · " + o.duration }))));
            });
          }
          wrapEl.append(more);
        }
        group.append(wrapEl);
      });
      if (sel.svc && sel.opt) {
        summary.textContent = "Selected: " + sel.svc.name + " · " + sel.opt.label + " · " + (sel.opt.kes == null ? "Quote on WhatsApp" : money(sel.opt.kes)) + " · " + sel.opt.duration;
        summary.style.display = "";
      } else { summary.textContent = ""; summary.style.display = "none"; }
      if (focusKey) { var c = group.querySelector('input[name="service"]:checked'); if (c) c.focus(); }
    }
    render();
    wrap.append(group, summary);
    return wrap;
  }

  function fieldEl(f, values) {
    if (f.type === "services") return servicesField(f, values);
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
      if (f.type === "services") {
        var s = form.querySelector('input[name="service"]:checked'), o = form.querySelector('input[name="option"]:checked');
        var svc = s ? findService(s.value) : null, opt = null;
        if (svc) opt = svc.options.length === 1 ? svc.options[0] : (o ? svc.options[Number(o.value)] : null);
        out.service = svc ? svc.name : ""; out.option = opt ? opt.label : "";
        return;
      }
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
      if (f.type === "services") {
        if (!v.service) return "Please choose a service.";
        if (!v.option) return "Please choose an option for " + v.service + ".";
        continue;
      }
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
    var state = { step: 0, values: Object.assign({}, opts.initial || {}), method: "mpesa", ref: "", saved: null, text: "" };
    var steps = opts.needsPayment ? ["Details", "Payment", "Done"] : ["Details", "Done"];
    /* Amount to pay in KES for the current selection. null means no online payment (quote or confirmed on WhatsApp). */
    function amountOf() { return opts.getAmount ? opts.getAmount(state.values) : (opts.amount || null); }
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
        if (opts.needsPayment && amountOf() != null) { steps = ["Details", "Payment", "Done"]; state.step = 1; render(); }
        else { steps = ["Details", "Done"]; finish(); }
      });
      body.append(form);
    }

    function renderPayment() {
      var amt = amountOf(), exactAmt = opts.amountExact || amt;
      var amountLine = amt ? "Amount to pay: " + money(amt, exactAmt) : "We'll confirm the amount with you on WhatsApp.";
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
        if (amt) {
          var C = window.MFCurrency, exact = exactAmt;
          panel.append(h("p", { text: state.method === "mpesa"
            ? "Send exactly KES " + Math.round(amt).toLocaleString("en-KE") + "."
            : state.method === "momo"
              ? "Send the equivalent in Rwandan francs: " + C.formatIn(exact, "RWF") + " (equal to KES " + Math.round(amt).toLocaleString("en-KE") + "). If unsure, message us on WhatsApp first."
              : "Send the equivalent in US dollars: " + C.formatIn(exact, "USD") + " (equal to KES " + Math.round(amt).toLocaleString("en-KE") + "). If unsure, message us on WhatsApp first." }));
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
      var amt = amountOf(), exactAmt = opts.amountExact || amt;
      var pay = (opts.needsPayment && amt != null) ? { method: CONFIG.payments[state.method].label, ref: state.ref } : null;
      state.text = opts.buildMessage(state.values, pay);
      var extra = typeof opts.extraRecord === "function" ? opts.extraRecord(state.values) : (opts.extraRecord || {});
      var record = Object.assign({}, state.values, extra);
      if (pay) { record.payment_method = pay.method; record.payment_reference = pay.ref; }
      if (amt) record.amount_kes = String(amt);
      if (window.MFCurrency) {
        record.country = countryName(); record.currency = window.MFCurrency.currency();
        if (amt) record.amount_local = window.MFCurrency.formatIn(exactAmt, window.MFCurrency.currency());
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
        { name: "day", type: "select", label: "Choose a day", required: true, error: "Please choose a day.", options: dayOptions() },
        { name: "part", type: "choice", label: "Choose a time of day", required: true, error: "Please choose afternoon or evening.", options: CONFIG.availability.parts },
        { name: "name", label: "Full name", required: true, autocomplete: "name" },
        { name: "phone", type: "tel", label: "WhatsApp number", required: true, autocomplete: "tel", placeholder: "+254…", inputmode: "tel" },
        { name: "email", type: "email", label: "Email (optional)", autocomplete: "email" }
      ],
      extraRecord: function (v) { return { slot: v.day + " · " + v.part.toLowerCase() }; },
      doneText: "We'll verify your payment and confirm your appointment on WhatsApp.",
      buildMessage: function (v, pay) {
        return "Hello Mind Fitness, I would like to book a 20-minute consultation.\n\n" +
          "Day: " + v.day + "\n" +
          "Time of day: " + v.part + "\n" +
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

  function counselling(preId) {
    var pre = preId ? findService(preId) : null;
    open({
      title: "Book a counselling session",
      needsPayment: true,
      formName: "counselling",
      initial: pre ? { service: pre.name } : {},
      getAmount: function (v) { var o = optionFor(v); return o ? o.kes : null; },
      summary: [["Country", countryName()], ["Prices", window.MFCurrency && window.MFCurrency.currency() !== "KES" ? "Shown in " + window.MFCurrency.currency() + " with the KES price" : "Kenyan shillings (KES)"]],
      fields: [
        { name: "service", type: "services", label: "Choose a service", required: true },
        { name: "day", type: "select", label: "Choose a day", required: true, error: "Please choose a day.", options: dayOptions() },
        { name: "part", type: "choice", label: "Choose a time of day", required: true, error: "Please choose afternoon or evening.", options: CONFIG.availability.parts },
        { name: "name", label: "Full name", required: true, autocomplete: "name" },
        { name: "phone", type: "tel", label: "WhatsApp number", required: true, autocomplete: "tel", placeholder: "+254…", inputmode: "tel" },
        { name: "email", type: "email", label: "Email (optional)", autocomplete: "email" }
      ],
      extraRecord: function (v) { var o = optionFor(v); return { duration: o ? o.duration : "", price: o ? (o.kes == null ? "Quote" : money(o.kes)) : "" }; },
      doneText: "We'll confirm your session on WhatsApp.",
      buildMessage: function (v, pay) {
        var o = optionFor(v) || {};
        return "Hello Mind Fitness, I would like to book a counselling session.\n\n" +
          "Service: " + v.service + "\n" +
          "Option: " + v.option + "\n" +
          "Duration: " + (o.duration || "") + "\n" +
          "Price: " + (o.kes == null ? "Quote requested" : money(o.kes)) + "\n" +
          "Day: " + v.day + "\n" +
          "Time of day: " + v.part + "\n" +
          "Name: " + v.name + "\n" +
          "Phone: " + v.phone + "\n" +
          "Country: " + countryName() + "\n" +
          (v.email ? "Email: " + v.email + "\n" : "") +
          (pay ? "Paid via: " + pay.method + "\nPayment code: " + pay.ref + "\n" : "Payment: to be confirmed on WhatsApp\n");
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
    else if (a === "counselling") { e.preventDefault(); counselling(t.getAttribute("data-service")); }
    else if (a === "program") { e.preventDefault(); program(); }
  });

  window.MindCheckout = { open: open, close: close, money: money, waLink: waLink, config: CONFIG, fromText: fromText };
})();
