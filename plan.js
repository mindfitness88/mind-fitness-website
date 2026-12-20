/*
  Mind Fitness Ltd – fitness program plans and pricing

  EDIT PRICES HERE (all in Kenyan shillings). Other currencies are calculated automatically
  from these amounts once the visitor confirms their country (see currency.js).
*/
(function () {
  "use strict";

  var PRICES = {
    custom: { label: "Customised program", kes: 6000, unit: "per month", blurb: "A fitness program built around you, with regular check-ins." },
    one2one: { label: "One-on-one sessions", kes: 2000, unit: "per session", blurb: "Personal training sessions with a coach. Choose how many sessions a month." }
  };
  var PERIODS = [
    { id: "monthly", label: "Monthly", months: 1 },
    { id: "quarterly", label: "Quarterly", months: 3, note: "3 months" },
    { id: "semi", label: "Semi-annual", months: 6, note: "6 months" },
    { id: "yearly", label: "Yearly", months: 12, note: "12 months" }
  ];

  var state = { type: "custom", period: "monthly", sessions: 4 };
  var mount = document.getElementById("plan-mount");

  function period() { return PERIODS.filter(function (p) { return p.id === state.period; })[0]; }
  function perMonthKES() { return state.type === "custom" ? PRICES.custom.kes : PRICES.one2one.kes * state.sessions; }
  function totalKES(p) { return perMonthKES() * p.months; }

  /* used by the sign-up form in checkout.js */
  window.MFPlan = {
    get: function () {
      var p = period(), C = window.MFCurrency;
      return {
        type: PRICES[state.type].label, period: p.label, months: p.months,
        sessions: state.type === "one2one" ? state.sessions : null,
        kesTotal: totalKES(p), totalText: C.both(totalKES(p))
      };
    }
  };

  if (!mount || !window.MFCurrency) return;
  var C = window.MFCurrency;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var card = el("div", "plan-card");
  card.append(el("h3", "", "Plans and pricing"),
    el("p", "plan-sub", "Customised physical fitness training, one-on-one or virtual. Subscribe monthly, quarterly, semi-annually or yearly."));

  /* type choice */
  var typeWrap = el("div", "plan-types"); typeWrap.setAttribute("role", "radiogroup"); typeWrap.setAttribute("aria-label", "Program type");
  var typePrice = {};
  Object.keys(PRICES).forEach(function (key) {
    var p = PRICES[key];
    var input = el("input"); input.type = "radio"; input.name = "plan-type"; input.value = key; input.checked = state.type === key;
    var price = el("span", "plan-type-price"); typePrice[key] = price;
    var lab = el("label", "plan-type" + (state.type === key ? " sel" : ""));
    lab.append(input, el("strong", "", p.label), price, el("span", "plan-type-blurb", p.blurb));
    input.addEventListener("change", function () { state.type = key; sync(); });
    typeWrap.append(lab);
  });
  card.append(typeWrap);

  /* sessions per month (one-on-one only) */
  var sessRow = el("div", "plan-sessions");
  var sessLabel = el("label", "", "Sessions per month"); sessLabel.setAttribute("for", "plan-sessions");
  var sessSel = el("select"); sessSel.id = "plan-sessions";
  for (var i = 1; i <= 12; i++) { var o = el("option", "", String(i)); o.value = i; if (i === state.sessions) o.selected = true; sessSel.append(o); }
  sessSel.addEventListener("change", function () { state.sessions = Number(sessSel.value); sync(); });
  sessRow.append(sessLabel, sessSel);
  card.append(sessRow);

  /* billing period list */
  card.append(el("p", "plan-label", "Choose how long to subscribe for"));
  var perWrap = el("div", "plan-periods"); perWrap.setAttribute("role", "radiogroup"); perWrap.setAttribute("aria-label", "Billing period");
  var perPrice = {};
  PERIODS.forEach(function (p) {
    var input = el("input"); input.type = "radio"; input.name = "plan-period"; input.value = p.id; input.checked = state.period === p.id;
    var price = el("span", "plan-period-price"); perPrice[p.id] = price;
    var lab = el("label", "plan-period" + (state.period === p.id ? " sel" : ""));
    lab.append(input, el("span", "plan-period-name", p.label + (p.note ? " · " + p.note : "")), price);
    input.addEventListener("change", function () { state.period = p.id; sync(); });
    perWrap.append(lab);
  });
  card.append(perWrap);

  /* total + notes */
  var totalBox = el("div", "plan-total");
  var totalLabel = el("span", "plan-total-label");
  var totalAmt = el("strong", "plan-total-amt");
  totalBox.append(totalLabel, totalAmt);
  var breakdown = el("p", "plan-break");
  var rate = el("p", "plan-rate");
  var cta = el("a", "btn btn-teal", "🏋️ Begin Fitness Program");
  cta.href = "https://wa.me/254729694865?text=Hi%2C%20I%20would%20like%20to%20begin%20the%20Mind%20Fitness%20program";
  cta.setAttribute("data-action", "program");
  card.append(totalBox, breakdown, rate, cta);
  mount.append(card);

  function sync() {
    var p = period();
    typePrice.custom.textContent = C.format(PRICES.custom.kes) + " " + PRICES.custom.unit;
    typePrice.one2one.textContent = C.format(PRICES.one2one.kes) + " " + PRICES.one2one.unit;
    typeWrap.querySelectorAll(".plan-type").forEach(function (l) { l.classList.toggle("sel", l.querySelector("input").checked); });
    perWrap.querySelectorAll(".plan-period").forEach(function (l) { l.classList.toggle("sel", l.querySelector("input").checked); });
    sessRow.style.display = state.type === "one2one" ? "" : "none";
    PERIODS.forEach(function (x) { perPrice[x.id].textContent = C.format(totalKES(x)); });
    totalLabel.textContent = "Your total · " + PRICES[state.type].label + " · " + p.label.toLowerCase();
    totalAmt.textContent = C.format(totalKES(p));
    breakdown.textContent = state.type === "custom"
      ? C.format(PRICES.custom.kes) + " × " + p.months + (p.months === 1 ? " month" : " months")
      : C.format(PRICES.one2one.kes) + " × " + state.sessions + " sessions × " + p.months + (p.months === 1 ? " month" : " months");
    if (C.currency() !== "KES") breakdown.textContent += " · KES " + totalKES(p).toLocaleString("en-KE") + " in Kenyan shillings";
    rate.textContent = C.rateNote();
  }
  C.onChange(sync);
  sync();
})();
