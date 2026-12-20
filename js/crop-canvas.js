(function (root) {
  "use strict";

  var Studio = (root.Studio = root.Studio || {});
  var U = Studio.Utils || (typeof require === "function" ? require("./utils.js") : {});

  /* =========================================================
   * Pure Crop Box Math (Strictly Bounded, Zero-Drift Aspect Lock)
   * ========================================================= */
  function moveCropBox(startCrop, dx, dy, srcW, srcH) {
    var cw = U.clamp(Math.round(startCrop.w), 1, srcW);
    var ch = U.clamp(Math.round(startCrop.h), 1, srcH);
    var nx = U.clamp(Math.round(startCrop.x + dx), 0, srcW - cw);
    var ny = U.clamp(Math.round(startCrop.y + dy), 0, srcH - ch);
    return { x: nx, y: ny, w: cw, h: ch };
  }

  function resizeCropBox(startCrop, handle, dx, dy, srcW, srcH, lockRatio, targetRatio) {
    var minSz = Math.min(20, srcW, srcH);
    var sx = U.clamp(Math.round(startCrop.x), 0, Math.max(0, srcW - 1));
    var sy = U.clamp(Math.round(startCrop.y), 0, Math.max(0, srcH - 1));
    var sw = U.clamp(Math.round(startCrop.w), 1, srcW - sx);
    var sh = U.clamp(Math.round(startCrop.h), 1, srcH - sy);
    var sRight = sx + sw;
    var sBottom = sy + sh;

    // Freeform 8-handle resize
    if (!lockRatio || !(targetRatio > 0)) {
      var left = sx;
      var top = sy;
      var right = sRight;
      var bottom = sBottom;

      if (handle.indexOf("w") !== -1) {
        left = U.clamp(Math.round(sx + dx), 0, right - minSz);
      }
      if (handle.indexOf("e") !== -1) {
        right = U.clamp(Math.round(sRight + dx), left + minSz, srcW);
      }
      if (handle.indexOf("n") !== -1) {
        top = U.clamp(Math.round(sy + dy), 0, bottom - minSz);
      }
      if (handle.indexOf("s") !== -1) {
        bottom = U.clamp(Math.round(sBottom + dy), top + minSz, srcH);
      }
      return {
        x: left,
        y: top,
        w: Math.max(1, right - left),
        h: Math.max(1, bottom - top)
      };
    }

    // Aspect-ratio-locked 8-handle resize
    var rw, rh, nx, ny;

    if (handle === "n" || handle === "s") {
      var anchorY = handle === "n" ? sBottom : sy;
      var centerX = sx + sw / 2;
      var maxAvailH = handle === "n" ? anchorY : (srcH - anchorY);
      var maxH = Math.min(maxAvailH, srcW / targetRatio);
      var minH = Math.min(minSz, maxH);
      var desiredH = handle === "n" ? (sh - dy) : (sh + dy);
      rh = Math.max(1, Math.min(Math.floor(maxH), Math.round(U.clamp(desiredH, minH, maxH))));
      rw = Math.max(1, Math.min(srcW, Math.round(rh * targetRatio)));
      // Re-verify rh stays <= maxAvailH
      if (rh > maxAvailH) rh = Math.max(1, Math.floor(maxAvailH));
      nx = U.clamp(Math.round(centerX - rw / 2), 0, srcW - rw);
      ny = handle === "n" ? Math.round(anchorY - rh) : Math.round(anchorY);
      ny = U.clamp(ny, 0, srcH - rh);
      return { x: nx, y: ny, w: rw, h: rh };
    }

    if (handle === "w" || handle === "e") {
      var anchorX = handle === "w" ? sRight : sx;
      var centerY = sy + sh / 2;
      var maxAvailW = handle === "w" ? anchorX : (srcW - anchorX);
      var maxW = Math.min(maxAvailW, srcH * targetRatio);
      var minW = Math.min(minSz, maxW);
      var desiredW = handle === "w" ? (sw - dx) : (sw + dx);
      rw = Math.max(1, Math.min(Math.floor(maxW), Math.round(U.clamp(desiredW, minW, maxW))));
      rh = Math.max(1, Math.min(srcH, Math.round(rw / targetRatio)));
      if (rw > maxAvailW) rw = Math.max(1, Math.floor(maxAvailW));
      nx = handle === "w" ? Math.round(anchorX - rw) : Math.round(anchorX);
      nx = U.clamp(nx, 0, srcW - rw);
      ny = U.clamp(Math.round(centerY - rh / 2), 0, srcH - rh);
      return { x: nx, y: ny, w: rw, h: rh };
    }

    // Corner handles: nw, ne, sw, se (opposite corner strictly anchored)
    var cAnchorX = handle.indexOf("w") !== -1 ? sRight : sx;
    var cAnchorY = handle.indexOf("n") !== -1 ? sBottom : sy;
    var cMaxAvailW = handle.indexOf("w") !== -1 ? cAnchorX : (srcW - cAnchorX);
    var cMaxAvailH = handle.indexOf("n") !== -1 ? cAnchorY : (srcH - cAnchorY);
    var cMaxW = Math.min(cMaxAvailW, cMaxAvailH * targetRatio);
    var cMinW = Math.min(minSz, cMaxW);

    var candWFromX = handle.indexOf("w") !== -1 ? (sw - dx) : (sw + dx);
    var candHFromY = handle.indexOf("n") !== -1 ? (sh - dy) : (sh + dy);
    var candWFromY = candHFromY * targetRatio;
    var desiredCornerW = Math.abs(candWFromX - sw) >= Math.abs(candWFromY - sw)
      ? candWFromX
      : candWFromY;

    rw = Math.max(1, Math.min(Math.floor(cMaxAvailW), Math.round(U.clamp(desiredCornerW, cMinW, cMaxW))));
    rh = Math.max(1, Math.min(Math.floor(cMaxAvailH), Math.round(rw / targetRatio)));

    nx = handle.indexOf("w") !== -1 ? Math.round(cAnchorX - rw) : Math.round(cAnchorX);
    ny = handle.indexOf("n") !== -1 ? Math.round(cAnchorY - rh) : Math.round(cAnchorY);
    nx = U.clamp(nx, 0, srcW - rw);
    ny = U.clamp(ny, 0, srcH - rh);

    return { x: nx, y: ny, w: rw, h: rh };
  }

  /* =========================================================
   * Interactive Canvas Controller (Crop View + Preview View)
   * Supports mouse, wheel, touch pan, 2-finger pinch zoom & arrow keys
   * ========================================================= */
  function createController(opts) {
    var previewCanvas = opts.previewCanvas;
    var cropCanvas = opts.cropCanvas;
    var dropzone = opts.dropzone;

    var cropState = {
      scale: 1,
      dragMode: null,
      startPx: 0,
      startPy: 0,
      startCrop: null
    };

    var previewPointers = new Map();
    var panDrag = {
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      origPanX: 0,
      origPanY: 0
    };
    var pinchState = {
      active: false,
      startDist: 0,
      startZoom: 100
    };
    var lastTapTime = 0;

    function getCropHandlePoints(rx, ry, rw, rh) {
      return [
        { id: "nw", x: rx, y: ry, cursor: "nwse-resize" },
        { id: "n",  x: rx + rw / 2, y: ry, cursor: "ns-resize" },
        { id: "ne", x: rx + rw, y: ry, cursor: "nesw-resize" },
        { id: "e",  x: rx + rw, y: ry + rh / 2, cursor: "ew-resize" },
        { id: "se", x: rx + rw, y: ry + rh, cursor: "nwse-resize" },
        { id: "s",  x: rx + rw / 2, y: ry + rh, cursor: "ns-resize" },
        { id: "sw", x: rx, y: ry + rh, cursor: "nesw-resize" },
        { id: "w",  x: rx, y: ry + rh / 2, cursor: "ew-resize" }
      ];
    }

    function hitTestCrop(px, py, item, pointerType) {
      var c = Studio.Renderer.getValidCrop(item);
      var rx = c.x * cropState.scale;
      var ry = c.y * cropState.scale;
      var rw = c.w * cropState.scale;
      var rh = c.h * cropState.scale;
      var hitRadius = pointerType === "touch" ? 34 : 14;

      var handles = getCropHandlePoints(rx, ry, rw, rh);
      for (var i = 0; i < handles.length; i++) {
        var h = handles[i];
        if (Math.abs(px - h.x) <= hitRadius && Math.abs(py - h.y) <= hitRadius) {
          return { mode: h.id, cursor: h.cursor };
        }
      }
      if (px >= rx && px <= rx + rw && py >= ry && py <= ry + rh) {
        return { mode: "move", cursor: "move" };
      }
      return { mode: null, cursor: "default" };
    }

    function renderCropView(item) {
      if (!item || !item.img) return;
      var maxW = Math.max(260, Math.min(dropzone.clientWidth - 28, 820));
      var isMobileViewport = window.innerWidth <= 768;
      var maxH = isMobileViewport
        ? Math.max(180, Math.min(Math.round(window.innerHeight * 0.34), 310))
        : Math.max(240, Math.min(Math.round(window.innerHeight * 0.54), 500));
      var fit = Math.min(maxW / item.origW, maxH / item.origH);
      var cssW = Math.max(120, Math.round(item.origW * fit));
      var cssH = Math.max(120, Math.round(item.origH * fit));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);

      cropState.scale = cssW / item.origW;
      cropCanvas.style.width = cssW + "px";
      cropCanvas.style.height = cssH + "px";
      if (cropCanvas.width !== Math.round(cssW * dpr)) cropCanvas.width = Math.round(cssW * dpr);
      if (cropCanvas.height !== Math.round(cssH * dpr)) cropCanvas.height = Math.round(cssH * dpr);

      var ctx = cropCanvas.getContext("2d");
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      ctx.drawImage(item.img, 0, 0, cssW, cssH);

      var c = Studio.Renderer.getValidCrop(item);
      var rx = c.x * cropState.scale;
      var ry = c.y * cropState.scale;
      var rw = c.w * cropState.scale;
      var rh = c.h * cropState.scale;

      // Darkened outside mask
      ctx.fillStyle = "rgba(0, 0, 0, 0.58)";
      ctx.beginPath();
      ctx.rect(0, 0, cssW, cssH);
      ctx.rect(rx, ry, rw, rh);
      ctx.fill("evenodd");

      // 3x3 Rule-of-thirds grid
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rx + rw / 3, ry); ctx.lineTo(rx + rw / 3, ry + rh);
      ctx.moveTo(rx + (rw * 2) / 3, ry); ctx.lineTo(rx + (rw * 2) / 3, ry + rh);
      ctx.moveTo(rx, ry + rh / 3); ctx.lineTo(rx + rw, ry + rh / 3);
      ctx.moveTo(rx, ry + (rh * 2) / 3); ctx.lineTo(rx + rw, ry + (rh * 2) / 3);
      ctx.stroke();

      // Crisp outer border
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 0.5, ry + 0.5, Math.max(1, rw - 1), Math.max(1, rh - 1));

      // 8 High-contrast handles
      var handles = getCropHandlePoints(rx, ry, rw, rh);
      for (var k = 0; k < handles.length; k++) {
        var hpt = handles[k];
        var hw = hpt.id.length === 2 ? 12 : 10;
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "#111318";
        ctx.lineWidth = 1.6;
        ctx.fillRect(hpt.x - hw / 2, hpt.y - hw / 2, hw, hw);
        ctx.strokeRect(hpt.x - hw / 2, hpt.y - hw / 2, hw, hw);
      }

      // Floating live W × H px dimension badge right beside/inside crop box
      var badgeText = c.w + " × " + c.h + " px";
      ctx.font = "600 11.5px -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif";
      var tw = ctx.measureText(badgeText).width;
      var bw = tw + 14;
      var bh = 22;
      var bx = U.clamp(rx + 8, 6, cssW - bw - 6);
      var by = ry - bh - 8 >= 6 ? (ry - bh - 8) : U.clamp(ry + 8, 6, cssH - bh - 6);

      ctx.fillStyle = "rgba(17, 19, 24, 0.84)";
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(bx, by, bw, bh, 6);
      } else {
        ctx.rect(bx, by, bw, bh);
      }
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeText, bx + bw / 2, by + bh / 2);

      ctx.restore();
      if (opts.onCropDrawn) opts.onCropDrawn(c);
    }

    function getCanvasCoords(canvas, clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    }

    function getTwoPointerDist() {
      var pts = Array.from(previewPointers.values());
      if (pts.length < 2) return 0;
      var dx = pts[0].x - pts[1].x;
      var dy = pts[0].y - pts[1].y;
      return Math.hypot(dx, dy);
    }

    /* --- Preview Canvas Events (Wheel Zoom, Drag Pan, 2-Finger Pinch, Double-Click/Tap) --- */
    previewCanvas.addEventListener("wheel", function (e) {
      var item = opts.getItem();
      if (!item || opts.getViewMode() !== "preview") return;
      e.preventDefault();
      var step = e.deltaY < 0 ? 6 : -6;
      item.settings.zoom = U.clamp(Math.round(item.settings.zoom + step), 10, 500);
      opts.onTransformChange(false);
    }, { passive: false });

    previewCanvas.addEventListener("pointerdown", function (e) {
      var item = opts.getItem();
      if (!item || opts.getViewMode() !== "preview") return;

      previewPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      previewCanvas.setPointerCapture(e.pointerId);

      // Touch double-tap reset
      if (e.pointerType === "touch" && previewPointers.size === 1) {
        var now = Date.now();
        if (now - lastTapTime < 280) {
          lastTapTime = 0;
          opts.onResetTransform();
          return;
        }
        lastTapTime = now;
      }

      if (previewPointers.size === 2) {
        // Start 2-finger pinch-to-zoom
        panDrag.active = false;
        pinchState.active = true;
        pinchState.startDist = getTwoPointerDist();
        pinchState.startZoom = item.settings.zoom || 100;
        return;
      }

      panDrag.active = true;
      panDrag.pointerId = e.pointerId;
      panDrag.startX = e.clientX;
      panDrag.startY = e.clientY;
      panDrag.origPanX = item.settings.panX || 0;
      panDrag.origPanY = item.settings.panY || 0;
      previewCanvas.classList.add("is-dragging");
    });

    previewCanvas.addEventListener("pointermove", function (e) {
      if (!previewPointers.has(e.pointerId)) return;
      previewPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      var item = opts.getItem();
      if (!item) return;

      if (pinchState.active && previewPointers.size >= 2 && pinchState.startDist > 10) {
        var dist = getTwoPointerDist();
        var scaleRatio = dist / pinchState.startDist;
        item.settings.zoom = U.clamp(Math.round(pinchState.startZoom * scaleRatio), 10, 500);
        opts.onTransformChange(false);
        return;
      }

      if (panDrag.active && panDrag.pointerId === e.pointerId) {
        var rect = previewCanvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var ratioX = previewCanvas.width / rect.width;
        var ratioY = previewCanvas.height / rect.height;
        item.settings.panX = Math.round(panDrag.origPanX + (e.clientX - panDrag.startX) * ratioX);
        item.settings.panY = Math.round(panDrag.origPanY + (e.clientY - panDrag.startY) * ratioY);
        opts.onTransformChange(false);
      }
    });

    function endPreviewPointer(e) {
      var wasActive = panDrag.active || pinchState.active;
      previewPointers.delete(e.pointerId);
      try { previewCanvas.releasePointerCapture(e.pointerId); } catch (err) {}

      if (previewPointers.size < 2) {
        pinchState.active = false;
      }
      if (panDrag.pointerId === e.pointerId) {
        panDrag.active = false;
        previewCanvas.classList.remove("is-dragging");
      }
      if (wasActive && previewPointers.size === 0) {
        opts.onTransformChange(true);
      }
    }

    previewCanvas.addEventListener("pointerup", endPreviewPointer);
    previewCanvas.addEventListener("pointercancel", endPreviewPointer);

    previewCanvas.addEventListener("dblclick", function () {
      if (opts.getItem() && opts.getViewMode() === "preview") {
        opts.onResetTransform();
      }
    });

    /* --- Crop Canvas Pointer Events --- */
    cropCanvas.addEventListener("pointerdown", function (e) {
      var item = opts.getItem();
      if (!item || opts.getViewMode() !== "crop") return;
      var pt = getCanvasCoords(cropCanvas, e.clientX, e.clientY);
      var hit = hitTestCrop(pt.x, pt.y, item, e.pointerType);
      if (!hit.mode) return;
      cropState.dragMode = hit.mode;
      cropState.startPx = pt.x;
      cropState.startPy = pt.y;
      cropState.startCrop = Object.assign({}, Studio.Renderer.getValidCrop(item));
      cropCanvas.setPointerCapture(e.pointerId);
    });

    cropCanvas.addEventListener("pointermove", function (e) {
      var item = opts.getItem();
      if (!item || opts.getViewMode() !== "crop") return;
      var pt = getCanvasCoords(cropCanvas, e.clientX, e.clientY);
      if (!cropState.dragMode) {
        var hit = hitTestCrop(pt.x, pt.y, item, e.pointerType);
        cropCanvas.style.cursor = hit.cursor;
        return;
      }
      var dxImg = (pt.x - cropState.startPx) / cropState.scale;
      var dyImg = (pt.y - cropState.startPy) / cropState.scale;
      if (cropState.dragMode === "move") {
        item.settings.crop = moveCropBox(cropState.startCrop, dxImg, dyImg, item.origW, item.origH);
      } else {
        var targetRatio = item.settings.width / item.settings.height;
        item.settings.crop = resizeCropBox(
          cropState.startCrop,
          cropState.dragMode,
          dxImg,
          dyImg,
          item.origW,
          item.origH,
          Boolean(item.settings.cropLockRatio),
          targetRatio
        );
      }
      renderCropView(item);
    });

    function endCropPointer(e) {
      if (!cropState.dragMode) return;
      cropState.dragMode = null;
      try { cropCanvas.releasePointerCapture(e.pointerId); } catch (err) {}
      opts.onCropCommit();
    }
    cropCanvas.addEventListener("pointerup", endCropPointer);
    cropCanvas.addEventListener("pointercancel", endCropPointer);

    /* --- Keyboard Arrow Nudge in Crop View --- */
    window.addEventListener("keydown", function (e) {
      var activeTag = document.activeElement && document.activeElement.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") return;
      var item = opts.getItem();
      if (!item || opts.getViewMode() !== "crop") return;
      var step = e.shiftKey ? 10 : 1;
      var dx = 0;
      var dy = 0;
      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      else return;

      e.preventDefault();
      var cur = Studio.Renderer.getValidCrop(item);
      item.settings.crop = moveCropBox(cur, dx, dy, item.origW, item.origH);
      renderCropView(item);
      opts.onCropCommit();
    });

    return {
      renderCropView: renderCropView
    };
  }

  var CropCanvas = {
    moveCropBox: moveCropBox,
    resizeCropBox: resizeCropBox,
    createController: createController
  };

  Studio.CropCanvas = CropCanvas;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = CropCanvas;
  }
})(typeof window !== "undefined" ? window : globalThis);
