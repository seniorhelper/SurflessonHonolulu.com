(function () {
  "use strict";
  var b = document.querySelector(".menu"), n = document.getElementById("nav");
  if (b && n) {
    var set = function (o) { n.classList.toggle("open", o); b.setAttribute("aria-expanded", String(o)); b.setAttribute("aria-label", o ? "Close menu" : "Open menu"); };
    b.addEventListener("click", function () { set(!n.classList.contains("open")); });
    n.addEventListener("click", function (e) { if (e.target.closest("a")) { set(false); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && n.classList.contains("open")) { set(false); b.focus(); } });
    document.addEventListener("click", function (e) { if (n.classList.contains("open") && !e.target.closest(".top")) { set(false); } });
  }
  /* Email links are put together in the browser, so the address is never in the page source. */
  document.querySelectorAll("a.eml").forEach(function (a) {
    var s = a.getAttribute("data-s"); a.href = "mailto:" + atob(a.getAttribute("data-a")) + String.fromCharCode(64) + atob(a.getAttribute("data-b")) + (s ? "?subject=" + encodeURIComponent(s) : "");
  });
  document.querySelectorAll("[data-print]").forEach(function (p) { p.addEventListener("click", function () { window.print(); }); });
  document.querySelectorAll("form[data-lead]").forEach(function (f) {
    var busy = false, note = f.querySelector(".msg"), btn = f.querySelector("[type=submit]"), label = btn.textContent;
    f.addEventListener("submit", function (e) {
      e.preventDefault(); if (busy) { return; }
      busy = true; btn.disabled = true; btn.textContent = "Sending"; note.className = "msg"; note.textContent = "";
      var old = f.querySelector(".lead-rescue"); if (old) { old.remove(); }
      fetch(f.action, { method: "POST", body: new FormData(f), headers: { Accept: "application/json" } }).then(function (r) {
        return r.json().then(function (j) { if (!r.ok || !(j.ok || j.success === "true" || j.success === true)) { throw new Error("send"); } });
      }).then(function () {
        if (window.gtag) { gtag("event", "generate_lead", { form_id: f.id }); }
        var d = document.createElement("div"); d.className = "sent"; d.setAttribute("role", "status"); d.tabIndex = -1; d.textContent = f.getAttribute("data-done"); f.replaceWith(d); d.focus();
      }).catch(function () {
        busy = false; btn.disabled = false; btn.textContent = label; note.className = "msg err"; note.textContent = "That did not send. Your message is still here, so you can try again.";
        var rt = f.querySelector(".lead-rescue a[href^='tel:']"); if (rt) { rt.href = "tel:+18004818638"; rt.textContent = "call 1-800-481-8638"; }
      });
    });
  });
})();
