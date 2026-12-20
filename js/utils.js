(function (root) {
  "use strict";

  var Studio = (root.Studio = root.Studio || {});
  var C = Studio.Constants || (typeof require === "function" ? require("./constants.js") : { DIM_MIN: 16, DIM_MAX: 8192 });

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function clampDim(v) {
    var n = Math.round(Number(v) || 0);
    return clamp(n, C.DIM_MIN, C.DIM_MAX);
  }

  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  function computeGcdRatio(w, h) {
    if (!w || !h) return { rw: 1, rh: 1, text: "--" };
    var g = gcd(w, h);
    var rw = Math.round(w / g);
    var rh = Math.round(h / g);
    if (rw <= 32 && rh <= 32) {
      return { rw: rw, rh: rh, text: rw + ":" + rh };
    }
    var r = w / h;
    var text = r >= 1
      ? r.toFixed(2).replace(/.?0+$/, "") + ":1"
      : "1:" + (1 / r).toFixed(2).replace(/.?0+$/, "");
    return { rw: rw, rh: rh, text: text };
  }

  function formatBytes(bytes) {
    if (bytes == null) return "--";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) {
      return (bytes / 1024).toFixed(bytes < 100 * 1024 ? 1 : 0) + " KB";
    }
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function getMaxBytes(settings) {
    var val = Number(settings && settings.sizeLimitVal) || 0;
    if (val <= 0) return 0;
    return Math.round(val * (settings.sizeLimitUnit === "MB" ? 1024 * 1024 : 1024));
  }

  function getRelativeLuminance(hex) {
    var clean = String(hex || "#F4F5F7").replace("#", "");
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var r = parseInt(clean.slice(0, 2), 16) / 255;
    var g = parseInt(clean.slice(2, 4), 16) / 255;
    var b = parseInt(clean.slice(4, 6), 16) / 255;
    function lin(v) {
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  function parseNumericDraft(raw, min, max, allowDecimal) {
    var text = String(raw == null ? "" : raw).trim();
    if (!text || text === "-" || text === "." || text === "-.") {
      return { valid: false, intermediate: true };
    }
    if (allowDecimal && text.endsWith(".")) {
      return { valid: false, intermediate: true };
    }
    var n = Number(text);
    if (!Number.isFinite(n)) {
      return { valid: false, intermediate: true };
    }
    if (n < min || n > max) {
      return { valid: false, intermediate: true };
    }
    return {
      valid: true,
      intermediate: false,
      value: allowDecimal ? n : Math.round(n)
    };
  }

  function commitNumericValue(raw, fallback, min, max, allowDecimal) {
    var text = String(raw == null ? "" : raw).trim();
    if (!text) return clamp(fallback, min, max);
    var n = Number(text);
    if (!Number.isFinite(n)) return clamp(fallback, min, max);
    var clamped = clamp(n, min, max);
    return allowDecimal ? clamped : Math.round(clamped);
  }

  function setInputValueSafe(el, val) {
    if (!el) return;
    if (typeof document !== "undefined" && document.activeElement === el) return;
    el.value = String(val);
  }

  function sanitizeFilename(name) {
    return String(name || "image")
      .replace(/[\\/:*?"<>|]+/g, "_")
      .replace(/s+/g, "-")
      .slice(0, 80) || "image";
  }

  function debounce(fn, waitMs) {
    var timer = null;
    return function () {
      var ctx = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(ctx, args);
      }, waitMs);
    };
  }

  function cloneSettings(s) {
    var copy = Object.assign({}, s);
    if (s && s.crop) {
      copy.crop = { x: s.crop.x, y: s.crop.y, w: s.crop.w, h: s.crop.h };
    }
    return copy;
  }

  function settingsEqual(a, b) {
    if (!a || !b) return false;
    return JSON.stringify(a) === JSON.stringify(b);
  }

  function detectAvifSupport(callback) {
    if (typeof document === "undefined") {
      callback(false);
      return;
    }
    try {
      var c = document.createElement("canvas");
      c.width = 2;
      c.height = 2;
      c.toBlob(function (blob) {
        callback(Boolean(blob && blob.type === "image/avif"));
      }, "image/avif", 0.8);
    } catch (e) {
      callback(false);
    }
  }

  var Utils = {
    clamp: clamp,
    clampDim: clampDim,
    gcd: gcd,
    computeGcdRatio: computeGcdRatio,
    formatBytes: formatBytes,
    getMaxBytes: getMaxBytes,
    getRelativeLuminance: getRelativeLuminance,
    parseNumericDraft: parseNumericDraft,
    commitNumericValue: commitNumericValue,
    setInputValueSafe: setInputValueSafe,
    sanitizeFilename: sanitizeFilename,
    debounce: debounce,
    cloneSettings: cloneSettings,
    settingsEqual: settingsEqual,
    detectAvifSupport: detectAvifSupport
  };

  Studio.Utils = Utils;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Utils;
  }
})(typeof window !== "undefined" ? window : globalThis);
