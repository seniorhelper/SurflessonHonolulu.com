/* Lesson price picker. Rates come from the table on this page. Age floors block a choice that the listing does not allow. */
(function () {
  "use strict";
  var OPS = [
    { name: "Big Wave Dave", note: "1.5 hours. Rates on its own page. Ask about tax.",
      group: { p: 129, min: 9 }, semi: { p: 149, min: 9 }, solo: { p: 179, min: 4 }, swim: "Ask about its swimming rule." },
    { name: "Hans Hedemann (reseller listing)", note: "2 hours. Listing says taxes and fees are included.",
      group: { p: 104.71, min: 13 }, semi: { p: 146.60, min: 14 }, solo: { p: 183.25, min: 5 }, swim: "The listing says guests must be able to swim." }
  ];
  var KIND = { group: "Everyone in the group class", semi: "Everyone semi-private", solo: "Everyone private" };
  var box = document.querySelector(".calc"); if (!box) { return; }
  var ages = box.querySelector(".ages"), add = box.querySelector(".add"), out = box.querySelector(".out"), swim = box.querySelector("[name=swim]");
  function money(v) { return "$" + v.toFixed(2).replace(/\.00$/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function el(t, c, x) { var e = document.createElement(t); if (c) { e.className = c; } if (x) { e.textContent = x; } return e; }
  function plan(op, list, k) {
    var low = list.filter(function (a) { return a < op[k].min; });
    if (k === "semi" && list.length < 2) { return { no: "Needs two people" }; }
    if (low.length) { return { no: "Not for age " + low.join(", "), why: "Listed minimum age is " + op[k].min + "." }; }
    return { total: op[k].p * list.length, why: list.length + " x " + money(op[k].p) };
  }
  function mix(op, list) {
    var g = list.filter(function (a) { return a >= op.group.min; }), s = list.filter(function (a) { return a < op.group.min && a >= op.solo.min; });
    if (!g.length || !s.length || g.length + s.length !== list.length) { return null; }
    return { total: g.length * op.group.p + s.length * op.solo.p, why: g.length + " in the group class, " + s.length + " private (too young for the group)" };
  }
  function line(name, r, best) {
    var d = el("div", "opt" + (r.no ? " no" : "") + (best ? " best" : "")); d.appendChild(el("span", "", name)); d.appendChild(el("b", "", r.no || money(r.total)));
    if (r.why) { d.appendChild(el("small", "", r.why)); } return d;
  }
  function run() {
    var bad = 0, list = [];
    ages.querySelectorAll("input").forEach(function (i) { var v = parseInt(i.value, 10); if (v >= 1 && v <= 99) { list.push(v); } else { bad++; } });
    out.textContent = "";
    if (bad || !list.length) { out.appendChild(el("p", "", "Type an age from 1 to 99 for each surfer.")); return; }
    OPS.forEach(function (op) {
      var w = el("div"), rows = ["group", "semi", "solo"].map(function (k) { return [KIND[k], plan(op, list, k)]; }), m = mix(op, list), low = null;
      if (m) { rows.splice(1, 0, ["Split the family", m]); }
      rows.forEach(function (r) { if (!r[1].no && (low === null || r[1].total < low)) { low = r[1].total; } });
      w.appendChild(el("h3", "", op.name)); w.appendChild(el("p", "fig", op.note));
      rows.forEach(function (r) { w.appendChild(line(r[0], r[1], !r[1].no && r[1].total === low)); });
      if (!swim.checked) { w.appendChild(el("p", "warn", op.swim + " Tell the school that someone in your party cannot swim before you pay.")); }
      out.appendChild(w);
    });
  }
  function row(v) {
    var l = el("label", "age", "Surfer"), i = el("input"), x = el("button", "", "\u00d7"); i.type = "number"; i.min = 1; i.max = 99; i.inputMode = "numeric"; i.value = v;
    x.type = "button"; x.addEventListener("click", function (e) { e.preventDefault(); if (ages.querySelectorAll(".age").length > 1) { l.remove(); names(); run(); add.focus(); } });
    l.appendChild(i); l.appendChild(x); ages.insertBefore(l, add); return i;
  }
  function names() { var a = ages.querySelectorAll(".age"); a.forEach(function (l, n) { l.firstChild.textContent = "Surfer " + (n + 1); l.querySelector("button").setAttribute("aria-label", "Remove surfer " + (n + 1)); l.querySelector("button").hidden = a.length < 2; }); add.hidden = a.length >= 8; }
  add.addEventListener("click", function () { var i = row(30); names(); run(); i.focus(); i.select(); });
  box.addEventListener("input", run);
  row(35); row(33); row(11); row(8); names(); run(); box.classList.add("ready");
})();
