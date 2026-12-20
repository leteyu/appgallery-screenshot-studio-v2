(function (root) {
  "use strict";

  var Studio = (root.Studio = root.Studio || {});
  var C = Studio.Constants || (typeof require === "function" ? require("./constants.js") : { FORMATS: {} });
  var U = Studio.Utils || (typeof require === "function" ? require("./utils.js") : {});

  var FONT_STACK = "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', sans-serif";

  function getValidCrop(item) {
    var c = (item.settings && item.settings.crop) || { x: 0, y: 0, w: item.origW, h: item.origH };
    var cx = U.clamp(Math.round(c.x || 0), 0, Math.max(0, item.origW - 1));
    var cy = U.clamp(Math.round(c.y || 0), 0, Math.max(0, item.origH - 1));
    var cw = U.clamp(Math.round(c.w || item.origW), 1, item.origW - cx);
    var ch = U.clamp(Math.round(c.h || item.origH), 1, item.origH - cy);
    return { x: cx, y: cy, w: cw, h: ch };
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    var radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function wrapCanvasText(ctx, text, maxWidth, maxLines) {
    var chars = Array.from(String(text || "").trim());
    if (!chars.length) return [];
    var lines = [];
    var line = "";

    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      var testLine = line + ch;
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        lines.push(line);
        line = ch;
        if (lines.length >= maxLines) {
          // Append ellipsis on last line if remaining text overflows
          var last = lines[maxLines - 1];
          while (last.length > 1 && ctx.measureText(last + "…").width > maxWidth) {
            last = last.slice(0, -1);
          }
          lines[maxLines - 1] = last + "…";
          return lines;
        }
      } else {
        line = testLine;
      }
    }
    if (line) lines.push(line);
    return lines.slice(0, maxLines);
  }

  function drawPosterHeader(ctx, w, headerH, scale, settings, isDarkBg) {
    var title = (settings.posterTitle || "").trim();
    var subtitle = (settings.posterSubtitle || "").trim();
    if (!title && !subtitle) return;

    var maxTextW = w * 0.86;
    var titleColor = isDarkBg ? "#F8FAFC" : "#111318";
    var subColor = isDarkBg ? "rgba(248, 250, 252, 0.78)" : "rgba(17, 19, 24, 0.66)";

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    var tSize = Math.max(18, Math.round(52 * scale));
    var sSize = Math.max(13, Math.round(28 * scale));

    ctx.font = "700 " + tSize + "px " + FONT_STACK;
    var titleLines = title ? wrapCanvasText(ctx, title, maxTextW, 2) : [];

    ctx.font = "500 " + sSize + "px " + FONT_STACK;
    var subLines = subtitle ? wrapCanvasText(ctx, subtitle, maxTextW, 2) : [];

    var tLineH = Math.round(tSize * 1.24);
    var sLineH = Math.round(sSize * 1.32);
    var gap = (titleLines.length && subLines.length) ? Math.round(12 * scale) : 0;
    var totalH = titleLines.length * tLineH + subLines.length * sLineH + gap;
    var startY = (headerH - totalH) / 2;

    if (titleLines.length) {
      ctx.font = "700 " + tSize + "px " + FONT_STACK;
      ctx.fillStyle = titleColor;
      for (var i = 0; i < titleLines.length; i++) {
        ctx.fillText(titleLines[i], w / 2, startY + tLineH * (i + 0.5));
      }
      startY += titleLines.length * tLineH + gap;
    }

    if (subLines.length) {
      ctx.font = "500 " + sSize + "px " + FONT_STACK;
      ctx.fillStyle = subColor;
      for (var j = 0; j < subLines.length; j++) {
        ctx.fillText(subLines[j], w / 2, startY + sLineH * (j + 0.5));
      }
    }

    ctx.restore();
  }

  function drawTransformedCrop(ctx, img, crop, centerX, centerY, baseW, baseH, settings) {
    var zoomFactor = (settings.zoom || 100) / 100;
    var rad = ((settings.rotate || 0) * Math.PI) / 180;
    var sx = settings.flipH ? -1 : 1;
    var sy = settings.flipV ? -1 : 1;
    var drawW = baseW * zoomFactor;
    var drawH = baseH * zoomFactor;

    ctx.save();
    ctx.translate(centerX + (settings.panX || 0), centerY + (settings.panY || 0));
    if (rad !== 0) ctx.rotate(rad);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    ctx.drawImage(img, crop.x, crop.y, crop.w, crop.h, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  function renderOriginalComparison(canvas, item) {
    var w = U.clampDim(item.settings.width);
    var h = U.clampDim(item.settings.height);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;

    var ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#111318";
    ctx.fillRect(0, 0, w, h);

    var fit = Math.min(w / item.origW, h / item.origH);
    var dw = Math.round(item.origW * fit);
    var dh = Math.round(item.origH * fit);
    var dx = Math.round((w - dw) / 2);
    var dy = Math.round((h - dh) / 2);
    ctx.drawImage(item.img, dx, dy, dw, dh);

    // Crisp "原图对比" watermark pill
    var scale = Math.min(w, h) / 1080;
    var fontSize = Math.max(18, Math.round(28 * scale));
    var padX = Math.round(22 * scale);
    var padY = Math.round(12 * scale);
    ctx.save();
    ctx.font = "700 " + fontSize + "px " + FONT_STACK;
    var label = "原图对比 · " + item.origW + "×" + item.origH;
    var tw = ctx.measureText(label).width;
    var bw = tw + padX * 2;
    var bh = fontSize + padY * 2;
    var bx = Math.round(28 * scale);
    var by = Math.round(28 * scale);

    ctx.fillStyle = "rgba(17, 19, 24, 0.78)";
    drawRoundedRectPath(ctx, bx, by, bw, bh, bh / 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, bx + padX, by + bh / 2);
    ctx.restore();
  }

  function renderItemToCanvas(canvas, item, options) {
    if (!canvas || !item || !item.img) return;
    if (options && options.compareOriginal) {
      renderOriginalComparison(canvas, item);
      return;
    }

    var settings = item.settings;
    var w = U.clampDim(settings.width);
    var h = U.clampDim(settings.height);
    var scale = Math.min(w, h) / 1080;

    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;

    var ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, w, h);

    var img = item.img;
    var crop = getValidCrop(item);
    var fmt = C.FORMATS[settings.fmtKey] || { alpha: true };
    var useTransparent = Boolean(
      settings.transparentBg &&
      fmt.alpha &&
      (settings.fitMode === "contain" || settings.fitMode === "free")
    );

    var hasPoster = Boolean(
      settings.posterEnabled &&
      ((settings.posterTitle || "").trim() || (settings.posterSubtitle || "").trim())
    );
    var headerH = hasPoster ? Math.round(h * 0.175) : 0;

    // 1. Background
    var isDarkBg = false;
    if (settings.fitMode === "blur") {
      isDarkBg = true;
      var bgScale = Math.max(w / crop.w, h / crop.h) * 1.14;
      var bgW = crop.w * bgScale;
      var bgH = crop.h * bgScale;
      var bgX = (w - bgW) / 2;
      var bgY = (h - bgH) / 2;
      ctx.save();
      ctx.filter = "blur(" + Math.max(8, Math.round(40 * scale)) + "px)";
      ctx.drawImage(img, crop.x, crop.y, crop.w, crop.h, bgX, bgY, bgW, bgH);
      ctx.restore();
      ctx.fillStyle = "rgba(14, 16, 20, 0.28)";
      ctx.fillRect(0, 0, w, h);
    } else if (!useTransparent) {
      ctx.fillStyle = settings.bgColor || "#F4F5F7";
      ctx.fillRect(0, 0, w, h);
      isDarkBg = U.getRelativeLuminance(settings.bgColor) < 0.42;
    }

    // 2. Cover or Free Mode
    if (settings.fitMode === "cover" || settings.fitMode === "free") {
      var fitS = settings.fitMode === "cover"
        ? Math.max(w / crop.w, h / crop.h)
        : Math.min(w / crop.w, h / crop.h);
      drawTransformedCrop(ctx, img, crop, w / 2, h / 2, crop.w * fitS, crop.h * fitS, settings);

      if (hasPoster) {
        if (settings.fitMode === "cover") {
          var grad = ctx.createLinearGradient(0, 0, 0, headerH * 1.45);
          grad.addColorStop(0, "rgba(14, 16, 20, 0.74)");
          grad.addColorStop(0.68, "rgba(14, 16, 20, 0.30)");
          grad.addColorStop(1, "rgba(14, 16, 20, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, headerH * 1.45);
          drawPosterHeader(ctx, w, headerH, scale, settings, true);
        } else {
          drawPosterHeader(ctx, w, headerH, scale, settings, isDarkBg);
        }
      }
      return;
    }

    // 3. Contain or Blur Mode
    if (hasPoster) {
      drawPosterHeader(ctx, w, headerH, scale, settings, isDarkBg);
    }

    var padX = Math.round(w * (settings.padding / 100));
    var padY = Math.round(h * (settings.padding / 100));
    var topY = hasPoster ? headerH + Math.round(padY * 0.22) : padY;
    var bottomPad = hasPoster ? Math.max(padY, Math.round(h * 0.035)) : padY;
    var availW = Math.max(16, w - padX * 2);
    var availH = Math.max(16, h - topY - bottomPad);

    var containScale = Math.min(availW / crop.w, availH / crop.h);
    var fgW = Math.max(1, Math.round(crop.w * containScale));
    var fgH = Math.max(1, Math.round(crop.h * containScale));
    var fgX = Math.round((w - fgW) / 2);
    var fgY = Math.round(topY + (availH - fgH) / 2);
    var radius = Math.round(settings.radius * scale);

    if (settings.shadow) {
      ctx.save();
      ctx.shadowColor = isDarkBg ? "rgba(0, 0, 0, 0.46)" : "rgba(17, 19, 24, 0.18)";
      ctx.shadowBlur = Math.round(52 * scale);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.round(18 * scale);
      ctx.fillStyle = isDarkBg ? "#0E1014" : "#FFFFFF";
      drawRoundedRectPath(ctx, fgX, fgY, fgW, fgH, radius);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    drawRoundedRectPath(ctx, fgX, fgY, fgW, fgH, radius);
    ctx.clip();
    drawTransformedCrop(ctx, img, crop, fgX + fgW / 2, fgY + fgH / 2, fgW, fgH, settings);
    ctx.restore();

    if (radius > 0) {
      ctx.save();
      drawRoundedRectPath(ctx, fgX, fgY, fgW, fgH, radius);
      ctx.strokeStyle = isDarkBg ? "rgba(255, 255, 255, 0.12)" : "rgba(17, 19, 24, 0.06)";
      ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
      ctx.stroke();
      ctx.restore();
    }
  }

  var Renderer = {
    getValidCrop: getValidCrop,
    wrapCanvasText: wrapCanvasText,
    renderItemToCanvas: renderItemToCanvas
  };

  Studio.Renderer = Renderer;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Renderer;
  }
})(typeof window !== "undefined" ? window : globalThis);
