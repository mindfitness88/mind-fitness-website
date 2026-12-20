/*
  Mind Fitness Ltd – currency + country handling

  HOW PRICING WORKS
  - Prices are set in Kenyan shillings (KES): consultation 2,000 KES, fitness programs 6,000 KES / month,
    one-on-one sessions 2,000 KES per session.  The T-shirt is set in USD (15 USD).
  - A visitor only sees another currency AFTER they confirm their country (banner at the top of the page).
  - Other currencies are calculated from the KES price, so the amount is always equal to the KES price.

  TO UPDATE EXCHANGE RATES: edit RATES_PER_USD below (units of each currency per 1 USD) and RATES_DATE.
  Rates marked "central bank / market" were checked on 20 Dec 2026; the rest are approximate, so please
  check them before relying on them.
*/
(function () {
  "use strict";

  var RATES_DATE = "20 Dec 2026";
  var TEE_USD = 15;

  var RATES_PER_USD = {
    USD: 1,
    KES: 130.16,   // Central Bank of Kenya, early Dec 2026
    EUR: 0.921,    // from CBK cross rate (141.30 KES per EUR)
    GBP: 0.768,    // from CBK cross rate (169.47 KES per GBP)
    CAD: 1.439,    // market, Dec 2026
    INR: 92.3,     // market, Dec 2026
    AED: 3.6725,   // pegged
    UGX: 3600,     // approximate – check
    TZS: 2450,     // approximate – check
    RWF: 1450,     // approximate – check
    BIF: 2950,     // approximate – check
    ETB: 150,      // approximate – check
    NGN: 1500,     // approximate – check
    GHS: 11.5,     // approximate – check
    ZAR: 17.3,     // approximate – check
    ZMW: 23,       // approximate – check
    EGP: 48,       // approximate – check
    AUD: 1.52      // approximate – check
  };

  var COUNTRIES = [
    ["KE", "Kenya", "KES"], ["UG", "Uganda", "UGX"], ["TZ", "Tanzania", "TZS"], ["RW", "Rwanda", "RWF"],
    ["BI", "Burundi", "BIF"], ["ET", "Ethiopia", "ETB"], ["NG", "Nigeria", "NGN"], ["GH", "Ghana", "GHS"],
    ["ZA", "South Africa", "ZAR"], ["ZM", "Zambia", "ZMW"], ["EG", "Egypt", "EGP"],
    ["US", "United States", "USD"], ["CA", "Canada", "CAD"], ["GB", "United Kingdom", "GBP"],
    ["IE", "Ireland", "EUR"], ["DE", "Germany", "EUR"], ["FR", "France", "EUR"], ["NL", "Netherlands", "EUR"],
    ["IT", "Italy", "EUR"], ["ES", "Spain", "EUR"], ["AU", "Australia", "AUD"], ["IN", "India", "INR"],
    ["AE", "United Arab Emirates", "AED"], ["XX", "Another country (shown in USD)", "USD"]
  ];

  var TZ_GUESS = {
    "Africa/Nairobi": "KE", "Africa/Kampala": "UG", "Africa/Dar_es_Salaam": "TZ", "Africa/Kigali": "RW",
    "Africa/Bujumbura": "BI", "Africa/Addis_Ababa": "ET", "Africa/Lagos": "NG", "Africa/Accra": "GH",
    "Africa/Johannesburg": "ZA", "Africa/Lusaka": "ZM", "Africa/Cairo": "EG",
    "America/New_York": "US", "America/Chicago": "US", "America/Denver": "US", "America/Los_Angeles": "US",
    "America/Toronto": "CA", "America/Vancouver": "CA", "Europe/London": "GB", "Europe/Dublin": "IE",
    "Europe/Berlin": "DE", "Europe/Paris": "FR", "Europe/Amsterdam": "NL", "Europe/Rome": "IT",
    "Europe/Madrid": "ES", "Australia/Sydney": "AU", "Australia/Melbourne": "AU", "Asia/Kolkata": "IN",
    "Asia/Dubai": "AE"
  };

  var STORE_KEY = "mf_country";
  var listeners = [];
  var country = byCode("KE");
  var confirmed = false;

  function byCode(code) {
    for (var i = 0; i < COUNTRIES.length; i++) if (COUNTRIES[i][0] === code) return { code: COUNTRIES[i][0], name: COUNTRIES[i][1], cur: COUNTRIES[i][2] };
    return null;
  }
  function guess() {
    try { return byCode(TZ_GUESS[Intl.DateTimeFormat().resolvedOptions().timeZone]); } catch (e) { return null; }
  }
  function load() {
    try { var c = byCode(localStorage.getItem(STORE_KEY)); if (c) { country = c; confirmed = true; } } catch (e) {}
  }
  function save(code) { try { localStorage.setItem(STORE_KEY, code); } catch (e) {} }

  /* ---------- conversion + formatting ---------- */
  function decimals(cur) { return RATES_PER_USD[cur] >= 50 ? 0 : 2; }
  function fromKES(kes, cur) { return kes / RATES_PER_USD.KES * RATES_PER_USD[cur]; }
  function fmtCode(amount, cur) {
    var d = decimals(cur);
    try {
      return new Intl.NumberFormat("en", { style: "currency", currency: cur, currencyDisplay: "code", minimumFractionDigits: d, maximumFractionDigits: d })
        .format(amount).replace(/\u00a0/g, " ");
    } catch (e) { return cur + " " + Number(amount).toFixed(d); }
  }
  function formatIn(kes, cur) { return fmtCode(cur === "KES" ? Math.round(kes) : fromKES(kes, cur), cur); }
  function format(kes) { return formatIn(kes, country.cur); }
  /* local amount with the KES price beside it, e.g. "RWF 14,100 (KES 2,000)" */
  function both(kes) { return country.cur === "KES" ? format(kes) : format(kes) + " (KES " + Math.round(kes).toLocaleString("en-KE") + ")"; }
  function kesFromUsd(usd) { return Math.round(usd * RATES_PER_USD.KES); }
  function formatUsdItem(usd) { return fmtCode(country.cur === "USD" ? usd : usd * RATES_PER_USD[country.cur], country.cur); }
  function bothUsdItem(usd) { return country.cur === "KES" ? "KES " + kesFromUsd(usd).toLocaleString("en-KE") : formatUsdItem(usd) + (country.cur === "USD" ? "" : " (USD " + usd + ")"); }
  function rateNote() {
    if (country.cur === "KES") return "Prices are in Kenyan shillings (KES).";
    var r = RATES_PER_USD[country.cur] / RATES_PER_USD.KES;
    return "Rate used: 1 KES = " + r.toLocaleString("en", { maximumSignificantDigits: 4 }) + " " + country.cur + " (reference rate, " + RATES_DATE + "). Final amounts are confirmed on WhatsApp.";
  }

  /* ---------- page hooks ---------- */
  function applyToPage() {
    document.querySelectorAll("[data-price-kes]").forEach(function (el) { el.textContent = format(Number(el.getAttribute("data-price-kes"))); });
    document.querySelectorAll("[data-price-usd]").forEach(function (el) { el.textContent = bothUsdItem(Number(el.getAttribute("data-price-usd"))); });
    document.querySelectorAll("[data-rate-note]").forEach(function (el) { el.textContent = rateNote(); });
  }
  function notify() { applyToPage(); listeners.forEach(function (fn) { try { fn(); } catch (e) {} }); renderBar(); }
  function setCountry(code) {
    var c = byCode(code); if (!c) return;
    country = c; confirmed = true; save(code); notify();
  }

  /* ---------- country bar ---------- */
  var bar = null, picking = false;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function select() {
    var s = el("select", "cur-select"); s.setAttribute("aria-label", "Select your country");
    var first = el("option", "", "Select your country…"); first.value = ""; s.append(first);
    COUNTRIES.forEach(function (c) { var o = el("option", "", c[1] + (c[0] === "XX" ? "" : " (" + c[2] + ")")); o.value = c[0]; if (confirmed && c[0] === country.code) o.selected = true; s.append(o); });
    s.addEventListener("change", function () { if (s.value) { picking = false; setCountry(s.value); } });
    return s;
  }
  function btn(text, cls, fn) { var b = el("button", cls, text); b.type = "button"; b.addEventListener("click", fn); return b; }

  function renderBar() {
    if (!bar) return;
    bar.textContent = "";
    var g = guess();
    var inner = el("div", "container cur-inner");
    if (confirmed && !picking) {
      inner.append(el("span", "cur-msg", "🌍 Showing prices for " + country.name + " in " + country.cur + "."),
        btn("Change country", "cur-link", function () { picking = true; renderBar(); }));
    } else if (!confirmed && !picking && g && g.code !== "KE") {
      inner.append(el("span", "cur-msg", "🌍 Prices are in KES. Are you in " + g.name + "? Confirm to see them in " + g.cur + "."),
        btn("Yes, I'm in " + g.name, "cur-yes", function () { setCountry(g.code); }),
        btn("Choose another country", "cur-link", function () { picking = true; renderBar(); }));
    } else if (!confirmed && !picking) {
      inner.append(el("span", "cur-msg", "🌍 Prices are in KES. Outside Kenya? Confirm your country to see local prices."),
        btn("I'm in Kenya", "cur-yes", function () { setCountry("KE"); }),
        btn("Choose another country", "cur-link", function () { picking = true; renderBar(); }));
    } else {
      inner.append(el("span", "cur-msg", "Where are you based?"), select(),
        btn("Cancel", "cur-link", function () { picking = false; renderBar(); }));
    }
    bar.append(inner);
  }
  function mountBar() {
    bar = el("div", "cur-bar"); bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Country and currency");
    var header = document.querySelector("header.site");
    if (header && header.parentNode) header.parentNode.insertBefore(bar, header.nextSibling); else document.body.prepend(bar);
    renderBar();
  }

  load();
  window.MFCurrency = {
    format: format, formatIn: formatIn, both: both, kesFromUsd: kesFromUsd,
    formatUsdItem: formatUsdItem, bothUsdItem: bothUsdItem, rateNote: rateNote,
    teeUsd: TEE_USD, rates: RATES_PER_USD, ratesDate: RATES_DATE,
    country: function () { return country; }, currency: function () { return country.cur; },
    isConfirmed: function () { return confirmed; }, onChange: function (fn) { listeners.push(fn); }, refresh: applyToPage
  };

  function init() { mountBar(); applyToPage(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
