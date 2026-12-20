/*
  Mind Fitness Ltd – T-shirt shop
  EDIT the price (USD), designs and colours below.
*/
(function () {
  "use strict";

  var PRICE_USD = 15;     // price per tee in US dollars. Converted to the visitor's currency in currency.js.
  var SIZES = ["S", "M", "L", "XL", "XXL"];

  var DESIGNS = [
    { id: "logo",      name: "Mind Fitness Logo Tee",        blurb: "The full brain-and-biceps Mind Fitness logo, front and centre." },
    { id: "strong",    name: "Strong Mind Tee",              blurb: "\u201CStrong Mind\u201D across the chest with the small Mind Fitness mark." },
    { id: "unplugged", name: "The Unplugged Therapist Tee",  blurb: "Tobias's signature title, with the Mind Fitness mark." }
  ];
  var COLOURS = [
    { id: "black", name: "Black",  hex: "#15121b", ink: "#ffffff" },
    { id: "white", name: "White",  hex: "#f4f2f7", ink: "#1a1520" },
    { id: "grey",  name: "Grey",   hex: "#b9b6bf", ink: "#1a1520" },
    { id: "navy",  name: "Navy",   hex: "#1d2c4d", ink: "#ffffff" }
  ];

  var state = { design: DESIGNS[0], colour: COLOURS[0], size: "", qty: 1 };

  var SHIRT_PATH = "M135 28 L62 58 L8 142 L72 176 L102 142 L102 392 Q102 404 114 404 L286 404 Q298 404 298 392 L298 142 L328 176 L392 142 L338 58 L265 28 Q200 88 135 28 Z";
  var FONT = "Playfair Display, Georgia, serif";

  function shirtSVG(design, colour) {
    var ink = colour.ink, art = "";
    if (design.id === "logo") {
      art = '<image href="images/logo.png" x="120" y="108" width="160" height="160" preserveAspectRatio="xMidYMid meet"/>';
    } else if (design.id === "strong") {
      art = '<image href="images/logo.png" x="170" y="106" width="60" height="60" preserveAspectRatio="xMidYMid meet"/>' +
        '<text x="200" y="212" text-anchor="middle" font-size="36" font-weight="700" letter-spacing="2" fill="' + ink + '" font-family="' + FONT + '">STRONG</text>' +
        '<text x="200" y="252" text-anchor="middle" font-size="36" font-weight="700" letter-spacing="6" fill="' + ink + '" font-family="' + FONT + '">MIND</text>';
    } else {
      art = '<image href="images/logo.png" x="170" y="106" width="60" height="60" preserveAspectRatio="xMidYMid meet"/>' +
        '<text x="200" y="204" text-anchor="middle" font-size="19" font-weight="700" letter-spacing="2" fill="' + ink + '" font-family="' + FONT + '">THE UNPLUGGED</text>' +
        '<text x="200" y="240" text-anchor="middle" font-size="30" font-weight="700" letter-spacing="2" fill="' + ink + '" font-family="' + FONT + '">THERAPIST</text>';
    }
    return '<svg viewBox="0 0 400 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + design.name + ' in ' + colour.name + '">' +
      '<defs>' +
        '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>' +
        '<filter id="drop" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-opacity=".25"/></filter>' +
      '</defs>' +
      '<g filter="url(#drop)"><path d="' + SHIRT_PATH + '" fill="' + colour.hex + '"/><path d="' + SHIRT_PATH + '" fill="url(#shade)"/></g>' +
      '<path d="M135 28 Q200 88 265 28" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="6" stroke-linecap="round"/>' +
      art + '</svg>';
  }

  /* ---------- DOM ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var preview = $("preview"), nameEl = $("design-name"), blurbEl = $("design-blurb"), colourName = $("colour-name"),
      designChips = $("design-chips"), swatches = $("swatches"), sizeChips = $("size-chips"),
      qtyOut = $("qty"), totalEl = $("total"), errEl = $("shop-error");

  var C = window.MFCurrency;
  function kesTotal(qty) { return C.kesFromUsd(PRICE_USD * qty); }          // whole KES, used for M-Pesa
  function kesExact(qty) { return PRICE_USD * qty * C.rates.KES; }           // unrounded, used for conversions
  function money(qty) { return window.MindCheckout.money(kesTotal(qty), kesExact(qty)); }

  function update() {
    preview.innerHTML = shirtSVG(state.design, state.colour);
    nameEl.textContent = state.design.name;
    blurbEl.textContent = state.design.blurb;
    colourName.textContent = state.colour.name;
    qtyOut.textContent = state.qty;
    totalEl.textContent = money(state.qty);
    designChips.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.id === state.design.id); });
    swatches.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.id === state.colour.id); });
    sizeChips.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.id === state.size); });
  }

  DESIGNS.forEach(function (d) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.dataset.id = d.id; b.textContent = d.name.replace(" Tee", "");
    b.addEventListener("click", function () { state.design = d; update(); });
    designChips.append(b);
  });
  COLOURS.forEach(function (c) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "swatch"; b.dataset.id = c.id; b.style.background = c.hex;
    b.setAttribute("aria-label", c.name);
    b.addEventListener("click", function () { state.colour = c; update(); });
    swatches.append(b);
  });
  SIZES.forEach(function (s) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.dataset.id = s; b.textContent = s;
    b.addEventListener("click", function () { state.size = s; errEl.textContent = ""; update(); });
    sizeChips.append(b);
  });
  $("qty-minus").addEventListener("click", function () { if (state.qty > 1) { state.qty--; update(); } });
  $("qty-plus").addEventListener("click", function () { if (state.qty < 10) { state.qty++; update(); } });

  $("checkout").addEventListener("click", function () {
    if (!state.size) { errEl.textContent = "Please choose a size."; sizeChips.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    errEl.textContent = "";
    var total = kesTotal(state.qty), totalExact = kesExact(state.qty), totalText = money(state.qty);
    var item = state.design.name + " (" + state.colour.name + ", " + state.size + ")";
    window.MindCheckout.open({
      title: "Order your tee",
      needsPayment: true,
      formName: "order",
      amount: total,
      amountExact: totalExact,
      summary: [
        ["Item", state.design.name],
        ["Colour", state.colour.name],
        ["Size", state.size],
        ["Quantity", state.qty],
        ["Country", C.country().name],
        ["Total", totalText],
        ["Delivery", "Fee confirmed on WhatsApp"]
      ],
      fields: [
        { name: "name", label: "Full name", required: true, autocomplete: "name" },
        { name: "phone", type: "tel", label: "Phone number", required: true, autocomplete: "tel", placeholder: "+254…", inputmode: "tel" },
        { name: "location", label: "Delivery location (area and town)", required: true, autocomplete: "address-level2" }
      ],
      extraRecord: { item: state.design.name, colour: state.colour.name, size: state.size, quantity: String(state.qty) },
      doneText: "We'll verify your payment and confirm delivery on WhatsApp.",
      buildMessage: function (v, pay) {
        return "Hello Mind Fitness, I would like to order:\n\n" +
          state.qty + " × " + item + "\n" +
          "Total: " + totalText + "\n\n" +
          "Country: " + C.country().name + "\n" +
          "Name: " + v.name + "\n" +
          "Phone: " + v.phone + "\n" +
          "Delivery location: " + v.location + "\n" +
          "Paid via: " + pay.method + "\n" +
          "Payment code: " + pay.ref;
      }
    });
  });

  C.onChange(update);
  update();
})();
