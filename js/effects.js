/* Visual micro-interaction layer (v20261221d).
 * Pure presentation: sliding segmented indicators, pointer spotlight,
 * dark tooltips, export button busy/success states + confetti.
 * Never changes app state; safe to fail silently. */
(function () {
  "use strict";
  if (typeof document === "undefined") return;

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isTouchPrimary = window.matchMedia && window.matchMedia("(hover: none), (pointer: coarse)").matches;

  /* ---------- Sliding segmented pill indicators ---------- */
  var groups = [];
  function setupSegment(container, activeSelector) {
    if (!container) return;
    var ind = document.createElement("span");
    ind.className = "fx-seg-indicator";
    ind.setAttribute("aria-hidden", "true");
    container.insertBefore(ind, container.firstChild);
    var g = { el: container, ind: ind, active: activeSelector };
    groups.push(g);
    if (window.MutationObserver) {
      new MutationObserver(function () { placeSegment(g); }).observe(container, {
        attributes: true, attributeFilter: ["class"], subtree: true, childList: true
      });
    }
    container.addEventListener("click", function () { requestAnimationFrame(function () { placeSegment(g); }); });
    placeSegment(g);
    requestAnimationFrame(function () { container.classList.add("fx-seg-ready"); });
  }
  function placeSegment(g) {
    var act = g.el.querySelector(g.active);
    if (!act || !act.offsetWidth) { g.ind.style.opacity = "0"; return; }
    g.ind.style.opacity = "";
    g.ind.style.setProperty("--fx-x", Math.round(act.offsetLeft) + "px");
    g.ind.style.setProperty("--fx-y", Math.round(act.offsetTop) + "px");
    g.ind.style.setProperty("--fx-w", Math.round(act.offsetWidth) + "px");
    g.ind.style.setProperty("--fx-h", Math.round(act.offsetHeight) + "px");
  }
  function placeAll() { groups.forEach(placeSegment); }

  /* ---------- Pointer spotlight on cards ---------- */
  function setupSpotlight() {
    if (isTouchPrimary) return;
    var cards = document.querySelectorAll(".card");
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        card.classList.add("fx-spot");
        card.addEventListener("pointermove", function (e) {
          if (e.pointerType === "touch") return;
          var r = card.getBoundingClientRect();
          card.style.setProperty("--fx-mx", (e.clientX - r.left) + "px");
          card.style.setProperty("--fx-my", (e.clientY - r.top) + "px");
        }, { passive: true });
      })(cards[i]);
    }
  }

  /* ---------- Dark tooltip bubbles for [title] ---------- */
  var tip = null, tipTarget = null, tipTimer = null;
  function showTip(target) {
    var text = target.getAttribute("data-fx-title") || target.getAttribute("title");
    if (!text) return;
    if (target.hasAttribute("title")) {
      target.setAttribute("data-fx-title", target.getAttribute("title"));
      target.removeAttribute("title");
    }
    if (!tip) {
      tip = document.createElement("div");
      tip.className = "fx-tooltip";
      tip.setAttribute("role", "tooltip");
      document.body.appendChild(tip);
    }
    tipTarget = target;
    tip.textContent = text;
    tip.classList.remove("is-visible");
    var r = target.getBoundingClientRect();
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var place = "top";
    var top = r.top - th - 9;
    if (top < 6) { place = "bottom"; top = r.bottom + 9; }
    var left = r.left + r.width / 2 - tw / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
    tip.style.left = Math.round(left) + "px";
    tip.style.top = Math.round(top) + "px";
    tip.style.setProperty("--fx-caret", Math.round(r.left + r.width / 2 - left) + "px");
    tip.setAttribute("data-place", place);
    requestAnimationFrame(function () { if (tipTarget === target) tip.classList.add("is-visible"); });
  }
  function hideTip() {
    clearTimeout(tipTimer);
    tipTarget = null;
    if (tip) tip.classList.remove("is-visible");
  }
  function setupTooltips() {
    if (isTouchPrimary) return;
    document.addEventListener("pointerover", function (e) {
      if (e.pointerType === "touch") return;
      var t = e.target.closest && e.target.closest("[title], [data-fx-title]");
      if (!t || t === tipTarget) return;
      clearTimeout(tipTimer);
      tipTimer = setTimeout(function () { showTip(t); }, 350);
    });
    document.addEventListener("pointerout", function (e) {
      var t = e.target.closest && e.target.closest("[title], [data-fx-title]");
      if (t && (!e.relatedTarget || !t.contains(e.relatedTarget))) hideTip();
    });
    document.addEventListener("focusin", function (e) {
      var t = e.target.closest && e.target.closest("[title], [data-fx-title]");
      if (t && t.matches(":focus-visible")) showTip(t);
    });
    document.addEventListener("focusout", hideTip);
    document.addEventListener("pointerdown", hideTip, { passive: true });
    window.addEventListener("scroll", hideTip, { passive: true, capture: true });
  }

  /* ---------- Inspector tab content cross-fade ---------- */
  function setupPanelFade() {
    var tabs = document.getElementById("inspectorTabs");
    if (!tabs) return;
    tabs.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest("[data-tab]");
      if (!btn) return;
      requestAnimationFrame(function () {
        var panel = document.querySelector('.tab-panel[data-panel="' + btn.getAttribute("data-tab") + '"]');
        if (!panel) return;
        panel.classList.remove("fx-enter");
        void panel.offsetWidth;
        panel.classList.add("fx-enter");
      });
    });
  }

  /* ---------- Slot status pill bump ---------- */
  function setupSlotBump() {
    var txt = document.getElementById("slotStatusText");
    var pill = document.getElementById("slotStatusPill");
    if (!txt || !pill || !window.MutationObserver) return;
    var last = txt.textContent;
    new MutationObserver(function () {
      if (txt.textContent === last) return;
      last = txt.textContent;
      pill.classList.remove("slot-bump");
      void pill.offsetWidth;
      pill.classList.add("slot-bump");
    }).observe(txt, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Export buttons: busy spinner -> green success + confetti ---------- */
  var EXPORT_LABELS = {
    downloadZipBtn: "打包 ZIP",
    mobileDownloadZipBtn: "打包 ZIP",
    downloadEachBtn: "逐张导出全部图片",
    downloadSingleBtn: "下载当前",
    mobileDownloadSingleBtn: "下载当前"
  };
  var CONFETTI_COLORS = ["#4ADE80", "#22C55E", "#86EFAC", "#FDE68A", "#67E8F9", "#F9A8D4"];

  function confettiBurst(btn) {
    if (reduceMotion) return;
    var r = btn.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (var i = 0; i < 14; i++) {
      var p = document.createElement("span");
      p.className = "fx-confetti";
      var ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
      var dist = 34 + Math.random() * 34;
      p.style.left = cx + "px";
      p.style.top = cy + "px";
      p.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      p.style.setProperty("--fx-dx", Math.cos(ang) * dist + "px");
      p.style.setProperty("--fx-dy", (Math.sin(ang) * dist - 14) + "px");
      p.style.setProperty("--fx-rot", Math.round(Math.random() * 540 - 270) + "deg");
      document.body.appendChild(p);
      (function (node) { setTimeout(function () { node.remove(); }, 1000); })(p);
    }
  }

  function watchExportButton(btn) {
    var base = EXPORT_LABELS[btn.id];
    var busy = false, busyTimer = null, successTimer = null;
    function setBusy(on) {
      busy = on;
      btn.classList.toggle("fx-busy", on);
    }
    function succeed() {
      setBusy(false);
      btn.classList.remove("fx-success");
      void btn.offsetWidth;
      btn.classList.add("fx-success");
      confettiBurst(btn);
      clearTimeout(successTimer);
      successTimer = setTimeout(function () { btn.classList.remove("fx-success"); }, 1800);
    }
    btn.addEventListener("click", function () {
      if (btn.disabled) return;
      btn.classList.remove("fx-success");
      clearTimeout(busyTimer);
      // Single download is near-instant: show busy only if it takes a moment.
      busyTimer = setTimeout(function () { if (!btn.classList.contains("fx-success")) setBusy(true); }, 120);
      if (btn.id === "downloadSingleBtn" || btn.id === "mobileDownloadSingleBtn") {
        setTimeout(function () { clearTimeout(busyTimer); succeed(); }, 260);
      }
    });
    if (!window.MutationObserver) return;
    new MutationObserver(function () {
      var txt = (btn.textContent || "").trim();
      var isProgress = /正在导出|^\d+\s*\/\s*\d+$/.test(txt);
      if (isProgress) {
        clearTimeout(busyTimer);
        if (!busy) setBusy(true);
      } else if (txt === base && busy) {
        var toast = document.getElementById("toast");
        if (toast && /失败/.test(toast.textContent || "")) setBusy(false);
        else succeed();
      }
    }).observe(btn, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
  }
  function setupExportButtons() {
    Object.keys(EXPORT_LABELS).forEach(function (id) {
      var b = document.getElementById(id);
      if (b) watchExportButton(b);
    });
  }

  function init() {
    try {
      setupSegment(document.getElementById("inspectorTabs"), ".itab.is-active");
      setupSegment(document.getElementById("viewModeTabs"), ".view-tab.is-active");
      setupSegment(document.getElementById("ruleModeGroup"), ".mode-btn.is-active");
      setupSpotlight();
      setupTooltips();
      setupPanelFade();
      setupSlotBump();
      setupExportButtons();
      window.addEventListener("resize", placeAll);
      window.addEventListener("orientationchange", function () { setTimeout(placeAll, 120); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeAll);
      setTimeout(placeAll, 300);
    } catch (e) {
      if (window.console) console.warn("effects init skipped", e);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
