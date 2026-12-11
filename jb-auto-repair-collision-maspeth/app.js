(function () {
  "use strict";
  var S = window.SHOP || { hours: {} };
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  /* lead tracking (GA4 when connected) */
  function lead(method) { if (window.gtag) gtag("event", "generate_lead", { method: method, page_path: location.pathname }); }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a"); if (!a) return;
    var h = a.getAttribute("href") || "";
    if (h.indexOf("tel:") === 0) lead("call");
    else if (h.indexOf("sms:") === 0) lead("text");
  });

  /* header shadow */
  var hdr = document.querySelector("header.top");
  function onScroll() { if (hdr) hdr.classList.toggle("scrolled", window.scrollY > 10); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* reveal on scroll */
  var rv = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("in"); });

  /* shop-local time (New York) */
  function nyNow() {
    var p = {}; new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { day: DAYS.indexOf(p.weekday), min: (+p.hour) * 60 + (+p.minute) };
  }
  function toMin(t) { var a = t.split(":"); return (+a[0]) * 60 + (+a[1]); }
  function fmt(t) { var m = toMin(t), h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return h + (mm ? ":" + String(mm).padStart(2, "0") : "") + ap; }

  var hasHours = Object.keys(S.hours).some(function (k) { return S.hours[k]; });
  var now = nyNow();
  document.querySelectorAll("[data-status]").forEach(function (el) {
    if (!hasHours) { el.hidden = true; return; }
    var t = S.hours[now.day], open = t && now.min >= toMin(t[0]) && now.min < toMin(t[1]);
    var txt;
    if (open) txt = "<b>Open now</b>&nbsp;· until " + fmt(t[1]);
    else {
      var nx = null;
      for (var i = 0; i < 8 && !nx; i++) {
        var d = (now.day + i) % 7, h = S.hours[d];
        if (h && (i > 0 || now.min < toMin(h[0]))) nx = (i === 0 ? "today " : i === 1 ? "tomorrow " : DAYS[d] + " ") + fmt(h[0]);
      }
      txt = "<b>Closed</b>" + (nx ? "&nbsp;· opens " + nx : "");
    }
    el.className = "status " + (open ? "open" : "closed"); el.innerHTML = "<i></i>" + txt;
  });
  document.querySelectorAll(".hours tr[data-day]").forEach(function (tr) {
    if (+tr.getAttribute("data-day") === now.day) tr.classList.add("today");
  });

  /* booking wizard */
  var W = document.getElementById("wizard");
  if (W) {
    var st = { step: 0, service: "", date: null, time: "" };
    var panes = W.querySelectorAll(".pane"), bars = W.querySelectorAll(".prog i");
    function go(n) {
      st.step = n;
      panes.forEach(function (p, i) { p.classList.toggle("on", i === n); });
      bars.forEach(function (b, i) { b.classList.toggle("on", i <= n); });
      var f = panes[n].querySelector("button,input"); if (f && n > 0) f.focus({ preventScroll: true });
    }
    function press(group, btn) { group.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); }); }

    var svcBtns = [].slice.call(W.querySelectorAll("[data-svc]"));
    svcBtns.forEach(function (b) { b.addEventListener("click", function () { st.service = b.getAttribute("data-svc"); press(svcBtns, b); setTimeout(function () { go(1); }, 180); }); });

    var daysEl = W.querySelector(".days"), slotsEl = W.querySelector(".slots"), next2 = W.querySelector("[data-next2]");
    var nyFmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", day: "numeric", month: "short" });
    for (var i = 0; i < 7; i++) {
      var parts = {}; nyFmt.formatToParts(new Date(Date.now() + i * 864e5)).forEach(function (x) { parts[x.type] = x.value; });
      var dow = DAYS.indexOf(parts.weekday), h = S.hours[dow];
      var d = { getDate: function () { return parts.day; } };
      var b = document.createElement("button"); b.type = "button"; b.className = "day";
      b.innerHTML = "<small>" + (i === 0 ? "Today" : DAYS[dow]) + "</small><b>" + d.getDate() + "</b>";
      b.dataset.dow = dow; b.dataset.label = (i === 0 ? "Today" : i === 1 ? "Tomorrow" : parts.weekday + ", " + parts.month + " " + parts.day);
      if (!h && hasHours) { b.disabled = true; b.title = "Closed"; }
      daysEl.appendChild(b);
    }
    var dayBtns = [].slice.call(daysEl.children);
    function renderSlots(dow, isToday) {
      slotsEl.innerHTML = ""; st.time = ""; next2.disabled = true;
      var h = S.hours[dow] || ["09:00", "17:00"], s = toMin(h[0]), e = toMin(h[1]) - 60, cur = nyNow().min;
      var made = 0;
      for (var m = s; m <= e; m += 60) {
        if (isToday && m <= cur + 60) continue;
        var t = String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
        var sb = document.createElement("button"); sb.type = "button"; sb.className = "slot"; sb.textContent = fmt(t); sb.setAttribute("aria-pressed", "false");
        slotsEl.appendChild(sb); made++;
      }
      if (!made) slotsEl.innerHTML = '<p class="hint">No times left today. Pick another day.</p>';
      var sl = [].slice.call(slotsEl.querySelectorAll(".slot"));
      sl.forEach(function (x) { x.addEventListener("click", function () { press(sl, x); st.time = x.textContent; next2.disabled = false; }); });
    }
    dayBtns.forEach(function (b, idx) {
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () { press(dayBtns, b); st.date = b.dataset.label; renderSlots(+b.dataset.dow, idx === 0); });
    });
    var first = dayBtns.filter(function (b) { return !b.disabled; })[0]; if (first) first.click();

    W.querySelectorAll("[data-back]").forEach(function (b) { b.addEventListener("click", function () { go(st.step - 1); }); });
    next2.addEventListener("click", function () { go(2); });
    W.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target; if (!f.reportValidity()) return;
      var sum = W.querySelector(".summary");
      sum.innerHTML = "";
      [["Service", st.service], ["When", st.date + ", " + st.time], ["Name", f.name.value], ["Phone", f.phone.value], ["Car", f.car.value || "Not given"]]
        .forEach(function (r) { var d = document.createElement("div"); d.innerHTML = "<span></span><b></b>"; d.firstChild.textContent = r[0]; d.lastChild.textContent = r[1]; sum.appendChild(d); });
      lead("booking"); go(3);
    });
  }

  /* standalone contact form (demo) */
  document.querySelectorAll("form.lead-form").forEach(function (f) {
    f.addEventListener("submit", function (e) { e.preventDefault(); if (!f.reportValidity()) return; lead("form"); f.hidden = true; var ok = document.getElementById("sent"); if (ok) ok.hidden = false; });
  });

  var y = document.getElementById("yr"); if (y) y.textContent = new Date().getFullYear();
})();
