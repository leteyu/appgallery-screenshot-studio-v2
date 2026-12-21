(function (root) {
  "use strict";

  var Studio = (root.Studio = root.Studio || {});

  function init() {
    var C = Studio.Constants;
    var U = Studio.Utils;
    var Store = Studio.State;
    var Enc = Studio.Encoders;
    var Ren = Studio.Renderer;
    var Crop = Studio.CropCanvas;

    var offscreenCanvas = document.createElement("canvas");
    var toastTimer = null;
    var encodeTimer = null;
    var rafId = null;
    var dragFromIndex = null;

    /* =========================================================
     * DOM Registry (Every ID verified against index.html)
     * ========================================================= */
    var dom = {
      ruleModeGroup: document.getElementById("ruleModeGroup"),
      slotStatusPill: document.getElementById("slotStatusPill"),
      slotStatusText: document.getElementById("slotStatusText"),
      themeToggleBtn: document.getElementById("themeToggleBtn"),

      viewModeTabs: document.getElementById("viewModeTabs"),
      undoBtn: document.getElementById("undoBtn"),
      redoBtn: document.getElementById("redoBtn"),
      compareBtn: document.getElementById("compareBtn"),
      previewMeta: document.getElementById("previewMeta"),
      previewBadges: document.getElementById("previewBadges"),
      badgeDim: document.getElementById("badgeDim"),
      badgeRatio: document.getElementById("badgeRatio"),
      badgeFmt: document.getElementById("badgeFmt"),
      badgeSize: document.getElementById("badgeSize"),
      badgeStatus: document.getElementById("badgeStatus"),

      overlimitAlert: document.getElementById("overlimitAlert"),
      overlimitDesc: document.getElementById("overlimitDesc"),
      quickFixPng8Btn: document.getElementById("quickFixPng8Btn"),
      quickFixJpgBtn: document.getElementById("quickFixJpgBtn"),
      quickFixWebpBtn: document.getElementById("quickFixWebpBtn"),
      quickFixScaleBtn: document.getElementById("quickFixScaleBtn"),

      cropToolbar: document.getElementById("cropToolbar"),
      cropXInput: document.getElementById("cropXInput"),
      cropYInput: document.getElementById("cropYInput"),
      cropWInput: document.getElementById("cropWInput"),
      cropHInput: document.getElementById("cropHInput"),
      cropLockRatioCheck: document.getElementById("cropLockRatioCheck"),
      cropFullBtn: document.getElementById("cropFullBtn"),
      cropCenterBtn: document.getElementById("cropCenterBtn"),
      cropApplyBtn: document.getElementById("cropApplyBtn"),

      dropzone: document.getElementById("dropzone"),
      emptyState: document.getElementById("emptyState"),
      emptyUploadBtn: document.getElementById("emptyUploadBtn"),
      canvasWrap: document.getElementById("canvasWrap"),
      previewCanvasFrame: document.getElementById("previewCanvasFrame"),
      previewCanvas: document.getElementById("previewCanvas"),
      stageZoomPill: document.getElementById("stageZoomPill"),
      renderSpinner: document.getElementById("renderSpinner"),

      cropCanvasWrap: document.getElementById("cropCanvasWrap"),
      cropCanvas: document.getElementById("cropCanvas"),
      cropSizeReadout: document.getElementById("cropSizeReadout"),

      addMoreBtn: document.getElementById("addMoreBtn"),
      clearAllBtn: document.getElementById("clearAllBtn"),
      thumbList: document.getElementById("thumbList"),

      inspectorCard: document.getElementById("inspectorCard"),
      inspectorTabs: document.getElementById("inspectorTabs"),
      followOrigSizeBtn: document.getElementById("followOrigSizeBtn"),
      smartMatchRatioBtn: document.getElementById("smartMatchRatioBtn"),
      ratioSmartHint: document.getElementById("ratioSmartHint"),
      resPresetGroup: document.getElementById("resPresetGroup"),
      outWidthInput: document.getElementById("outWidthInput"),
      outHeightInput: document.getElementById("outHeightInput"),
      swapDimBtn: document.getElementById("swapDimBtn"),
      lockAspectToggle: document.getElementById("lockAspectToggle"),

      ratioPresetGroup: document.getElementById("ratioPresetGroup"),
      ratioWInput: document.getElementById("ratioWInput"),
      ratioHInput: document.getElementById("ratioHInput"),

      qualityReadout: document.getElementById("qualityReadout"),
      fmtGroup: document.getElementById("fmtGroup"),
      fmtNote: document.getElementById("fmtNote"),
      sizeLimitPresetGroup: document.getElementById("sizeLimitPresetGroup"),
      sizeLimitInput: document.getElementById("sizeLimitInput"),
      sizeLimitUnit: document.getElementById("sizeLimitUnit"),
      pngQuantizeRow: document.getElementById("pngQuantizeRow"),
      pngQuantizeToggle: document.getElementById("pngQuantizeToggle"),
      exportFormatHint: document.getElementById("exportFormatHint"),
      exportFormatHintTitle: document.getElementById("exportFormatHintTitle"),
      exportFormatHintText: document.getElementById("exportFormatHintText"),
      exportFormatHintActions: document.getElementById("exportFormatHintActions"),
      hintEnablePng8Btn: document.getElementById("hintEnablePng8Btn"),
      hintSwitchWebpBtn: document.getElementById("hintSwitchWebpBtn"),
      hintSwitchJpgBtn: document.getElementById("hintSwitchJpgBtn"),
      lossyQualityField: document.getElementById("lossyQualityField"),
      qualityRange: document.getElementById("qualityRange"),
      qualityInput: document.getElementById("qualityInput"),
      autoCompressToggle: document.getElementById("autoCompressToggle"),

      resetTransformBtn: document.getElementById("resetTransformBtn"),
      toggleCropViewBtn: document.getElementById("toggleCropViewBtn"),
      fitGroup: document.getElementById("fitGroup"),
      zoomRange: document.getElementById("zoomRange"),
      zoomInput: document.getElementById("zoomInput"),
      panXRange: document.getElementById("panXRange"),
      panXInput: document.getElementById("panXInput"),
      panYRange: document.getElementById("panYRange"),
      panYInput: document.getElementById("panYInput"),
      rotateRange: document.getElementById("rotateRange"),
      rotateInput: document.getElementById("rotateInput"),
      rotLeftBtn: document.getElementById("rotLeftBtn"),
      rotRightBtn: document.getElementById("rotRightBtn"),
      flipHBtn: document.getElementById("flipHBtn"),
      flipVBtn: document.getElementById("flipVBtn"),

      transparentBgRow: document.getElementById("transparentBgRow"),
      transparentBgToggle: document.getElementById("transparentBgToggle"),
      bgColorField: document.getElementById("bgColorField"),
      bgColorInput: document.getElementById("bgColorInput"),
      bgColorHex: document.getElementById("bgColorHex"),
      frameStyleControls: document.getElementById("frameStyleControls"),
      paddingRange: document.getElementById("paddingRange"),
      paddingVal: document.getElementById("paddingVal"),
      radiusRange: document.getElementById("radiusRange"),
      radiusVal: document.getElementById("radiusVal"),
      shadowToggle: document.getElementById("shadowToggle"),

      posterToggle: document.getElementById("posterToggle"),
      posterFields: document.getElementById("posterFields"),
      posterTitleInput: document.getElementById("posterTitleInput"),
      posterSubtitleInput: document.getElementById("posterSubtitleInput"),

      applyAllBtn: document.getElementById("applyAllBtn"),
      downloadZipBtn: document.getElementById("downloadZipBtn"),
      downloadSingleBtn: document.getElementById("downloadSingleBtn"),
      downloadEachBtn: document.getElementById("downloadEachBtn"),
      exportSummary: document.getElementById("exportSummary"),
      photoSpecPanel: document.getElementById("photoSpecPanel"),
      photoSpecGrid: document.getElementById("photoSpecGrid"),
      toggleSpecPanelBtn: document.getElementById("toggleSpecPanelBtn"),
      specCollapsedSummary: document.getElementById("specCollapsedSummary"),
      copySpecsBtn: document.getElementById("copySpecsBtn"),
      specDims: document.getElementById("specDims"),
      specDimsSub: document.getElementById("specDimsSub"),
      specRatio: document.getElementById("specRatio"),
      specRatioSub: document.getElementById("specRatioSub"),
      specFormat: document.getElementById("specFormat"),
      specFormatSub: document.getElementById("specFormatSub"),
      specSize: document.getElementById("specSize"),
      specSizeSub: document.getElementById("specSizeSub"),
      specCrop: document.getElementById("specCrop"),
      specCropSub: document.getElementById("specCropSub"),
      specCompliance: document.getElementById("specCompliance"),
      specComplianceSub: document.getElementById("specComplianceSub"),

      mobileExportBar: document.getElementById("mobileExportBar"),
      mobileBarDim: document.getElementById("mobileBarDim"),
      mobileBarMeta: document.getElementById("mobileBarMeta"),
      mobileDownloadSingleBtn: document.getElementById("mobileDownloadSingleBtn"),
      mobileDownloadZipBtn: document.getElementById("mobileDownloadZipBtn"),

      fileInput: document.getElementById("fileInput"),
      toast: document.getElementById("toast")
    };

    /* =========================================================
     * Helpers & rAF Preview Loop
     * ========================================================= */
    function showToast(msg) {
      dom.toast.textContent = msg;
      dom.toast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        dom.toast.hidden = true;
      }, 2800);
    }

    function setActiveByAttr(container, selector, attr, value) {
      var btns = container.querySelectorAll(selector);
      for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle("is-active", btns[i].getAttribute(attr) === value);
      }
    }

    function requestPreviewRender() {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(function () {
        rafId = null;
        var item = Store.getSelectedItem();
        if (!item) return;
        if (Store.viewMode === "crop") {
          cropController.renderCropView(item);
        } else {
          Ren.renderItemToCanvas(dom.previewCanvas, item, { compareOriginal: Store.compareOriginal });
        }
      });
    }

    async function processItem(item, drawOnPreview) {
      if (!item || !item.img) return;
      item.renderToken = (item.renderToken || 0) + 1;
      var token = item.renderToken;
      var settingsSnapshot = U.cloneSettings(item.settings);
      var isSelected = item.id === Store.selectedId;
      var targetCanvas = (drawOnPreview && isSelected && !Store.compareOriginal)
        ? dom.previewCanvas
        : offscreenCanvas;

      Ren.renderItemToCanvas(targetCanvas, item, { compareOriginal: false });

      if (isSelected) dom.renderSpinner.hidden = false;

      try {
        var encoded = await Enc.encodeCanvasToFormat(targetCanvas, settingsSnapshot);
        if (token !== item.renderToken) return;

        if (item.thumbUrl) URL.revokeObjectURL(item.thumbUrl);
        item.blob = encoded.blob;
        item.sizeBytes = encoded.blob.size;
        item.actualQuality = encoded.quality;
        item.actualColors = encoded.actualColors || null;
        item.compliant = encoded.compliant;
        item.fallbackUsed = encoded.fallbackUsed;

        if (settingsSnapshot.fmtKey === "ico" || settingsSnapshot.fmtKey === "bmp") {
          var thumbBlob = await Enc.canvasToBlob(targetCanvas, "image/png");
          if (token !== item.renderToken) return;
          item.thumbUrl = URL.createObjectURL(thumbBlob);
        } else {
          item.thumbUrl = URL.createObjectURL(encoded.blob);
        }

        updateUI();
      } catch (err) {
        console.error("Failed to process item:", err);
        if (isSelected) showToast("图像处理失败，请重试");
      } finally {
        if (item.id === Store.selectedId && token === item.renderToken) {
          dom.renderSpinner.hidden = true;
        }
      }
    }

    function scheduleUpdate(immediateEncode, commitHistory) {
      var item = Store.getSelectedItem();
      if (!item) return;

      // Monotonic render sequence: any in-flight encode started before this
      // scheduled change becomes stale immediately and can never touch the UI.
      item.renderToken = (item.renderToken || 0) + 1;

      syncInspectorToSelected();
      requestPreviewRender();

      clearTimeout(encodeTimer);
      if (immediateEncode) {
        if (commitHistory !== false) Store.pushHistory(item);
        updateHistoryButtons();
        processItem(item, Store.viewMode === "preview");
      } else {
        encodeTimer = setTimeout(function () {
          if (commitHistory !== false) Store.pushHistory(item);
          updateHistoryButtons();
          processItem(item, Store.viewMode === "preview");
        }, 140);
      }
    }

    /* =========================================================
     * Interactive Crop & Preview Canvas Controller
     * ========================================================= */
    var cropController = Crop.createController({
      previewCanvas: dom.previewCanvas,
      cropCanvas: dom.cropCanvas,
      dropzone: dom.dropzone,
      getItem: function () { return Store.getSelectedItem(); },
      getViewMode: function () { return Store.viewMode; },
      onTransformChange: function (committed) {
        scheduleUpdate(Boolean(committed), Boolean(committed));
      },
      onResetTransform: function () {
        var item = Store.getSelectedItem();
        if (!item) return;
        item.settings.zoom = 100;
        item.settings.panX = 0;
        item.settings.panY = 0;
        item.settings.rotate = 0;
        item.settings.flipH = false;
        item.settings.flipV = false;
        scheduleUpdate(true, true);
        showToast("已重置缩放、位置与旋转");
      },
      onCropDrawn: function (c) {
        U.setInputValueSafe(dom.cropXInput, c.x);
        U.setInputValueSafe(dom.cropYInput, c.y);
        U.setInputValueSafe(dom.cropWInput, c.w);
        U.setInputValueSafe(dom.cropHInput, c.h);
        dom.cropSizeReadout.textContent = c.w + " × " + c.h + " px";
      },
      onCropCommit: function () {
        var item = Store.getSelectedItem();
        if (!item) return;
        Store.pushHistory(item);
        updateHistoryButtons();
        processItem(item, false);
      }
    });

    /* =========================================================
     * Safe Numeric Input Binder
     * ========================================================= */
    function bindNumericInput(el, opts) {
      if (!el) return;
      var draftTimer = null;
      function clearDraftTimer() {
        if (draftTimer) { clearTimeout(draftTimer); draftTimer = null; }
      }
      el.addEventListener("input", function () {
        var bounds = opts.getBounds ? opts.getBounds() : { min: opts.min, max: opts.max };
        var parsed = U.parseNumericDraft(el.value, bounds.min, bounds.max, Boolean(opts.allowDecimal));
        if (parsed.valid && opts.onDraft) {
          if (opts.debounceMs > 0) {
            clearDraftTimer();
            var v = parsed.value;
            draftTimer = setTimeout(function () {
              draftTimer = null;
              opts.onDraft(v);
            }, opts.debounceMs);
          } else {
            opts.onDraft(parsed.value);
          }
        }
      });

      function commit() {
        clearDraftTimer();
        var bounds = opts.getBounds ? opts.getBounds() : { min: opts.min, max: opts.max };
        var fallback = opts.getFallback ? opts.getFallback() : bounds.min;
        var committed = U.commitNumericValue(el.value, fallback, bounds.min, bounds.max, Boolean(opts.allowDecimal));
        el.value = opts.format ? opts.format(committed) : String(committed);
        if (opts.onCommit) opts.onCommit(committed);
      }

      el.addEventListener("blur", commit);
      el.addEventListener("change", commit);
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
          el.blur();
        }
      });
    }

    /* =========================================================
     * File Loading & Queue Actions
     * ========================================================= */
    function loadImageFromFile(file) {
      return new Promise(function (resolve, reject) {
        var url = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function () {
          URL.revokeObjectURL(url);
          resolve(img);
        };
        img.onerror = function () {
          URL.revokeObjectURL(url);
          reject(new Error("无法读取图片: " + file.name));
        };
        img.src = url;
      });
    }

    async function addFiles(fileList) {
      var files = Array.prototype.filter.call(fileList || [], function (f) {
        return f && f.type && f.type.indexOf("image/") === 0;
      });
      if (!files.length) {
        showToast("未检测到有效的图片文件");
        return;
      }

      var remaining = C.FREE_MAX_SLOTS - Store.items.length;
      if (remaining <= 0) {
        showToast("已达到最大 " + C.FREE_MAX_SLOTS + " 张上限，请先删除部分图片");
        return;
      }

      var toLoad = files.slice(0, remaining);
      if (files.length > remaining) {
        showToast("单次队列最多支持 " + C.FREE_MAX_SLOTS + " 张，已导入前 " + remaining + " 张");
      }

      var sel = Store.getSelectedItem();
      var added = [];

      for (var i = 0; i < toLoad.length; i++) {
        try {
          var img = await loadImageFromFile(toLoad[i]);
          var baseSettings = sel
            ? Object.assign({}, U.cloneSettings(sel.settings), {
                crop: { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight },
                zoom: 100, panX: 0, panY: 0, rotate: 0, flipH: false, flipV: false,
                posterTitle: "", posterSubtitle: ""
              })
            : C.createDefaultSettings(img.naturalWidth, img.naturalHeight);

          if (Store.ruleMode === "appgallery") {
            baseSettings.width = 1080;
            baseSettings.height = 1920;
            baseSettings.ratioMode = "9:16";
            baseSettings.ratioW = 9;
            baseSettings.ratioH = 16;
            baseSettings.lockAspect = true;
            if (baseSettings.fmtKey === "webp") { baseSettings.sizeLimitVal = 200; baseSettings.sizeLimitUnit = "KB"; }
            else if (baseSettings.fmtKey === "png" || baseSettings.fmtKey === "jpg" || baseSettings.fmtKey === "jpeg") {
              baseSettings.sizeLimitVal = 5; baseSettings.sizeLimitUnit = "MB";
            }
          } else {
            applySmartRatioFromSource(baseSettings, img.naturalWidth, img.naturalHeight, true);
            baseSettings.lockAspect = false;
            baseSettings.cropLockRatio = false;
          }

          var item = Store.createItem({
            name: toLoad[i].name || ("粘贴图片-" + Store.nextId + ".png"),
            img: img,
            origW: img.naturalWidth,
            origH: img.naturalHeight,
            origBytes: typeof toLoad[i].size === "number" ? toLoad[i].size : null,
            settings: baseSettings
          });
          added.push(item);
        } catch (e) {
          showToast(e.message || "部分图片读取失败");
        }
      }

      if (!added.length) return;
      syncInspectorToSelected();
      updateUI();
      requestPreviewRender();

      for (var j = 0; j < added.length; j++) {
        await processItem(added[j], added[j].id === Store.selectedId);
      }
    }

    function selectItem(id) {
      if (Store.selectedId === id) return;
      Store.selectItem(id);
      Store.compareOriginal = false;
      syncInspectorToSelected();
      updateUI();
      requestPreviewRender();
    }

    function setViewMode(mode) {
      if (Store.viewMode === mode) return;
      Store.viewMode = mode;
      Store.compareOriginal = false;
      updateUI();
      requestPreviewRender();
      var item = Store.getSelectedItem();
      if (mode === "preview" && item) {
        processItem(item, true);
      }
    }

    function setInspectorTab(tabKey) {
      Store.activeTab = tabKey;
      var tabs = dom.inspectorTabs.querySelectorAll(".itab");
      for (var i = 0; i < tabs.length; i++) {
        var isAct = tabs[i].getAttribute("data-tab") === tabKey;
        tabs[i].classList.toggle("is-active", isAct);
        tabs[i].setAttribute("aria-selected", String(isAct));
      }
      var panels = document.querySelectorAll(".tab-panel");
      for (var j = 0; j < panels.length; j++) {
        panels[j].hidden = panels[j].getAttribute("data-panel") !== tabKey;
      }
    }

    /* =========================================================
     * Undo / Redo & Compare Original
     * ========================================================= */
    function updateHistoryButtons() {
      var item = Store.getSelectedItem();
      dom.undoBtn.disabled = !Store.canUndo(item);
      dom.redoBtn.disabled = !Store.canRedo(item);
      dom.compareBtn.disabled = !item || Store.viewMode !== "preview";
      dom.compareBtn.classList.toggle("is-active", Boolean(Store.compareOriginal));
    }

    function performUndo() {
      var item = Store.getSelectedItem();
      if (!Store.undo(item)) return;
      syncInspectorToSelected();
      updateHistoryButtons();
      requestPreviewRender();
      processItem(item, Store.viewMode === "preview");
      showToast("已撤销上一步操作");
    }

    function performRedo() {
      var item = Store.getSelectedItem();
      if (!Store.redo(item)) return;
      syncInspectorToSelected();
      updateHistoryButtons();
      requestPreviewRender();
      processItem(item, Store.viewMode === "preview");
      showToast("已重做操作");
    }

    function setCompareOriginal(active) {
      var item = Store.getSelectedItem();
      if (!item || Store.viewMode !== "preview") return;
      if (Store.compareOriginal === active) return;
      Store.compareOriginal = active;
      dom.compareBtn.classList.toggle("is-active", active);
      requestPreviewRender();
    }

    /* =========================================================
     * Inspector & UI Synchronization
     * ========================================================= */
    function syncInspectorToSelected() {
      var item = Store.getSelectedItem();
      if (!item) return;
      var s = item.settings;

      U.setInputValueSafe(dom.outWidthInput, s.width);
      U.setInputValueSafe(dom.outHeightInput, s.height);
      dom.lockAspectToggle.checked = Boolean(s.lockAspect);

      var resBtns = dom.resPresetGroup.querySelectorAll(".pill-btn");
      for (var i = 0; i < resBtns.length; i++) {
        var match = Number(resBtns[i].getAttribute("data-w")) === s.width && Number(resBtns[i].getAttribute("data-h")) === s.height;
        resBtns[i].classList.toggle("is-active", match);
      }

      setActiveByAttr(dom.ratioPresetGroup, ".pill-btn", "data-ratio", s.ratioMode);
      if (dom.ratioSmartHint) {
        var smart = U.findBestAspectRatio(s.width, s.height);
        dom.ratioSmartHint.textContent = smart.matched
          ? "智能匹配：" + smart.id + " · " + s.width + "×" + s.height
          : "自定义比例 " + Number(s.ratioW) + ":" + Number(s.ratioH);
      }
      U.setInputValueSafe(dom.ratioWInput, Number(s.ratioW.toFixed(3)));
      U.setInputValueSafe(dom.ratioHInput, Number(s.ratioH.toFixed(3)));

      setActiveByAttr(dom.fmtGroup, ".pill-btn", "data-fmt", s.fmtKey);
      var fmt = C.FORMATS[s.fmtKey];
      var isPng = s.fmtKey === "png";
      var isPng8 = isPng && Boolean(s.pngQuantize);
      var qualityActive = Boolean(fmt.lossy || isPng8);

      dom.pngQuantizeRow.hidden = !isPng;
      dom.pngQuantizeToggle.checked = isPng8;

      dom.lossyQualityField.hidden = false;
      dom.lossyQualityField.classList.toggle("is-disabled", !qualityActive);
      dom.qualityRange.disabled = !qualityActive;
      dom.qualityInput.disabled = !qualityActive;
      dom.qualityRange.value = String(s.quality);
      U.setInputValueSafe(dom.qualityInput, s.quality);
      dom.autoCompressToggle.checked = Boolean(s.autoCompress);

      if (s.fmtKey === "avif" && Store.avifSupported === false) {
        dom.fmtNote.textContent = "当前浏览器暂不支持原生 AVIF 编码（将自动回退为 PNG，建议使用新版 Chrome/Edge 或改用 WEBP）";
        dom.fmtNote.hidden = false;
      } else if (s.fmtKey === "ico" && (s.width > 256 || s.height > 256)) {
        dom.fmtNote.textContent = "ICO 图标规范上限为 256×256，导出时将自动按比例缩放至 256px 以内以保证兼容";
        dom.fmtNote.hidden = false;
      } else {
        dom.fmtNote.hidden = true;
      }

      U.setInputValueSafe(dom.sizeLimitInput, s.sizeLimitVal);
      dom.sizeLimitUnit.value = s.sizeLimitUnit;
      var limBtns = dom.sizeLimitPresetGroup.querySelectorAll(".pill-btn");
      for (var j = 0; j < limBtns.length; j++) {
        var lv = Number(limBtns[j].getAttribute("data-val"));
        var lu = limBtns[j].getAttribute("data-unit");
        var isLimMatch = (lv === 0 && Number(s.sizeLimitVal) === 0) || (lv === Number(s.sizeLimitVal) && lu === s.sizeLimitUnit);
        limBtns[j].classList.toggle("is-active", isLimMatch);
      }

      setActiveByAttr(dom.fitGroup, ".seg-btn", "data-fit", s.fitMode);
      dom.zoomRange.value = String(s.zoom);
      U.setInputValueSafe(dom.zoomInput, s.zoom);
      dom.stageZoomPill.textContent = s.zoom + "%";

      dom.panXRange.value = String(U.clamp(s.panX, -1000, 1000));
      U.setInputValueSafe(dom.panXInput, Math.round(s.panX));
      dom.panYRange.value = String(U.clamp(s.panY, -1000, 1000));
      U.setInputValueSafe(dom.panYInput, Math.round(s.panY));

      dom.rotateRange.value = String(s.rotate);
      U.setInputValueSafe(dom.rotateInput, s.rotate);
      dom.flipHBtn.classList.toggle("is-active", Boolean(s.flipH));
      dom.flipVBtn.classList.toggle("is-active", Boolean(s.flipV));

      dom.cropLockRatioCheck.checked = Boolean(s.cropLockRatio);

      var canAlpha = fmt.alpha && (s.fitMode === "contain" || s.fitMode === "free");
      dom.transparentBgRow.hidden = !canAlpha;
      dom.transparentBgToggle.checked = Boolean(s.transparentBg && canAlpha);

      var showSolidColor = s.fitMode !== "blur" && !(s.transparentBg && canAlpha);
      dom.bgColorField.hidden = !showSolidColor;
      dom.bgColorInput.value = s.bgColor;
      dom.bgColorHex.textContent = s.bgColor.toUpperCase();
      var swatches = document.querySelectorAll(".swatch");
      for (var k = 0; k < swatches.length; k++) {
        swatches[k].classList.toggle("is-active", swatches[k].getAttribute("data-color").toUpperCase() === s.bgColor.toUpperCase());
      }

      var isFramed = s.fitMode === "contain" || s.fitMode === "blur";
      dom.frameStyleControls.hidden = !isFramed;
      dom.paddingRange.value = String(s.padding);
      dom.paddingVal.textContent = s.padding + "%";
      dom.radiusRange.value = String(s.radius);
      dom.radiusVal.textContent = s.radius + " px";
      dom.shadowToggle.checked = Boolean(s.shadow);

      dom.posterToggle.checked = Boolean(s.posterEnabled);
      dom.posterFields.hidden = !s.posterEnabled;
      U.setInputValueSafe(dom.posterTitleInput, s.posterTitle || "");
      U.setInputValueSafe(dom.posterSubtitleInput, s.posterSubtitle || "");
    }

    function isItemOverLimit(it) {
      if (!it || it.sizeBytes == null) return false;
      var mb = U.getMaxBytes(it.settings);
      return mb > 0 && it.sizeBytes > mb;
    }

    function updateUI() {
      var count = Store.items.length;
      var item = Store.getSelectedItem();

      setActiveByAttr(dom.ruleModeGroup, ".mode-btn", "data-rule", Store.ruleMode);
      dom.slotStatusPill.classList.remove("is-neutral", "is-warn", "is-ok");
      if (Store.ruleMode === "appgallery") {
        if (count === 0) {
          dom.slotStatusPill.classList.add("is-neutral");
          dom.slotStatusText.textContent = "0 / 10 张";
        } else if (count < C.AG_MIN_SLOTS) {
          dom.slotStatusPill.classList.add("is-warn");
          dom.slotStatusText.textContent = count + " / 10 张（需 3~10）";
        } else if (count > C.AG_MAX_SLOTS) {
          dom.slotStatusPill.classList.add("is-warn");
          dom.slotStatusText.textContent = count + " 张（超 10 张）";
        } else {
          dom.slotStatusPill.classList.add("is-ok");
          dom.slotStatusText.textContent = count + " / 10 张 ✓";
        }
      } else {
        dom.slotStatusPill.classList.add(count > 0 ? "is-ok" : "is-neutral");
        dom.slotStatusText.textContent = count + " 张";
      }

      setActiveByAttr(dom.viewModeTabs, ".view-tab", "data-view", Store.viewMode);
      dom.toggleCropViewBtn.textContent = Store.viewMode === "crop"
        ? "返回成品预览视图"
        : "进入交互式框选裁剪视图";

      updateHistoryButtons();

      dom.clearAllBtn.disabled = count === 0;
      dom.addMoreBtn.disabled = count >= C.FREE_MAX_SLOTS;
      dom.inspectorCard.classList.toggle("is-disabled", !item);
      dom.applyAllBtn.disabled = count < 2;
      dom.downloadZipBtn.disabled = count === 0;
      dom.downloadSingleBtn.disabled = !item;
      dom.downloadEachBtn.disabled = count === 0;

      var hasItem = Boolean(item);
      dom.emptyState.hidden = hasItem;
      dom.previewBadges.hidden = !hasItem;
      dom.dropzone.classList.toggle("has-image", hasItem);
      dom.mobileExportBar.hidden = !hasItem;

      dom.canvasWrap.hidden = !hasItem || Store.viewMode !== "preview";
      dom.cropCanvasWrap.hidden = !hasItem || Store.viewMode !== "crop";
      dom.cropToolbar.hidden = !hasItem || Store.viewMode !== "crop";

      if (!item) {
        dom.previewMeta.textContent = "上传或粘贴图片即可开始自由编辑";
        setVisible(dom.overlimitAlert, false);
        setVisible(dom.quickFixPng8Btn, false);
        setVisible(dom.exportFormatHint, false);
        setVisible(dom.exportFormatHintActions, false);
        setVisible(dom.hintEnablePng8Btn, false);
        dom.exportSummary.classList.remove("is-overlimit");
        dom.mobileBarMeta.classList.remove("is-overlimit");
        dom.qualityReadout.textContent = "无损输出";
        dom.exportSummary.textContent = "上传图片后即可自由编辑并导出";
        setVisible(dom.photoSpecPanel, false);
      } else {
        var s = item.settings;
        var fmt = C.FORMATS[s.fmtKey];
        var maxBytes = U.getMaxBytes(s);
        var c = Ren.getValidCrop(item);
        var ratioInfo = U.computeGcdRatio(s.width, s.height);

        dom.previewMeta.textContent =
          "原图 " + item.origW + "×" + item.origH + " · 裁剪 " + c.w + "×" + c.h + " → " + s.width + "×" + s.height + " px";

        var isPng8Active = s.fmtKey === "png" && Boolean(s.pngQuantize);
        var fmtDisplay = isPng8Active
          ? ("PNG-8" + (item.actualColors ? " · " + item.actualColors + "色" : ""))
          : fmt.label;
        // Recompute against the CURRENT limit so a stale compliant flag can never disagree with the badges.
        var isOver = maxBytes > 0 && item.sizeBytes != null && item.sizeBytes > maxBytes;

        dom.badgeDim.textContent = s.width + "×" + s.height;
        dom.badgeRatio.textContent = ratioInfo.text;
        dom.badgeFmt.textContent = fmtDisplay;
        dom.badgeSize.textContent = U.formatBytes(item.sizeBytes);
        dom.badgeSize.className = "chip" + (isOver ? " is-err" : "");

        var statusText = maxBytes > 0 ? (!isOver ? "合规 ✓" : "⚠️ 超限") : "就绪 ✓";
        dom.badgeStatus.textContent = statusText;
        dom.badgeStatus.className = "chip " + (!isOver ? "is-ok" : "is-err");

        if (isPng8Active) {
          dom.qualityReadout.textContent = "PNG-8 · " + (item.actualColors || Enc.qualityToPng8Colors(s.quality)) + "色";
        } else if (item.actualQuality != null) {
          dom.qualityReadout.textContent = "实际画质 " + Math.round(item.actualQuality * 100) + "%";
        } else {
          dom.qualityReadout.textContent = "无损 " + fmt.label;
        }

        if (isOver) {
          var delta = item.sizeBytes - maxBytes;
          setVisible(dom.overlimitAlert, true);
          setVisible(dom.quickFixPng8Btn, (s.fmtKey === "png" && !s.pngQuantize));
          setVisible(dom.quickFixJpgBtn, !(s.fmtKey === "jpg"));
          setVisible(dom.quickFixWebpBtn, !(s.fmtKey === "webp"));
          dom.overlimitDesc.textContent =
            fmtDisplay + " 当前 " + U.formatBytes(item.sizeBytes) + "，超出上限 " + U.formatBytes(maxBytes) + "（多出 " + U.formatBytes(delta) + "）：";
        } else {
          setVisible(dom.overlimitAlert, false);
          setVisible(dom.quickFixPng8Btn, false);
          setVisible(dom.quickFixJpgBtn, false);
          setVisible(dom.quickFixWebpBtn, false);
        }

        // Update #exportFormatHint inline notice box
        dom.exportFormatHint.classList.remove("is-info", "is-ok", "is-danger");
        if (isOver) {
          var overDelta = item.sizeBytes - maxBytes;
          setVisible(dom.exportFormatHint, true);
          dom.exportFormatHint.classList.add("is-danger");
          dom.exportFormatHintTitle.textContent = "⚠️ 当前体积已超限（" + U.formatBytes(item.sizeBytes) + " / 上限 " + U.formatBytes(maxBytes) + "，多出 " + U.formatBytes(overDelta) + "）";
          if (s.fmtKey === "png" && !s.pngQuantize) {
            dom.exportFormatHintText.textContent = "无损 PNG 不会随画质滑块压缩；建议开启「PNG 减色压缩（PNG-8）」，或直接切换为 WEBP / JPG。";
          } else if (isPng8Active) {
            dom.exportFormatHintText.textContent = "已降至 " + (item.actualColors || 16) + " 色仍超出目标体积，可切换为 WEBP / JPG 或适当缩小输出分辨率。";
          } else if (s.fmtKey === "bmp" || s.fmtKey === "ico") {
            dom.exportFormatHintText.textContent = "BMP / ICO 为无损或图标格式，不支持画质压缩；需要更小体积请切换为 JPG / WEBP。";
          } else {
            dom.exportFormatHintText.textContent = "已压缩至最低画质仍超出上限，建议切换为 WEBP 或适当缩小输出尺寸。";
          }
          setVisible(dom.exportFormatHintActions, true);
          setVisible(dom.hintEnablePng8Btn, (s.fmtKey === "png" && !s.pngQuantize));
          setVisible(dom.hintSwitchWebpBtn, !(s.fmtKey === "webp"));
          setVisible(dom.hintSwitchJpgBtn, !(s.fmtKey === "jpg"));
        } else if (s.fmtKey === "png" && !s.pngQuantize) {
          setVisible(dom.exportFormatHint, true);
          dom.exportFormatHint.classList.add("is-info");
          dom.exportFormatHintTitle.textContent = "ℹ️ 无损 PNG 说明";
          dom.exportFormatHintText.textContent = "无损 PNG 不会随画质滑块压缩；若需压进目标体积，可开启上方「PNG 减色压缩」，或改用 JPG / WEBP。";
          setVisible(dom.exportFormatHintActions, false);
          setVisible(dom.hintEnablePng8Btn, false);
          setVisible(dom.hintSwitchWebpBtn, false);
          setVisible(dom.hintSwitchJpgBtn, false);
        } else if (isPng8Active) {
          setVisible(dom.exportFormatHint, true);
          dom.exportFormatHint.classList.add("is-ok");
          dom.exportFormatHintTitle.textContent = "✓ 已开启 PNG-8 减色压缩（" + (item.actualColors || Enc.qualityToPng8Colors(s.quality)) + "色）";
          dom.exportFormatHintText.textContent = "画质越高保留颜色越多（16–256 色）；开启自动压缩时会自动降色以贴近目标体积。";
          setVisible(dom.exportFormatHintActions, false);
          setVisible(dom.hintEnablePng8Btn, false);
          setVisible(dom.hintSwitchWebpBtn, false);
          setVisible(dom.hintSwitchJpgBtn, false);
        } else if (s.fmtKey === "bmp" || s.fmtKey === "ico") {
          setVisible(dom.exportFormatHint, true);
          dom.exportFormatHint.classList.add("is-info");
          dom.exportFormatHintTitle.textContent = "ℹ️ 无损 / 图标格式说明";
          dom.exportFormatHintText.textContent = "BMP / ICO 为无损或图标格式，不支持画质压缩；需要更小体积请改用 JPG / WEBP。";
          setVisible(dom.exportFormatHintActions, false);
          setVisible(dom.hintEnablePng8Btn, false);
          setVisible(dom.hintSwitchWebpBtn, false);
          setVisible(dom.hintSwitchJpgBtn, false);
        } else {
          setVisible(dom.exportFormatHint, false);
          setVisible(dom.exportFormatHintActions, false);
          setVisible(dom.hintEnablePng8Btn, false);
          setVisible(dom.hintSwitchWebpBtn, false);
          setVisible(dom.hintSwitchJpgBtn, false);
        }

        // Bottom export summary bar & mobile sticky bar (unmistakable red when over-limit!)
        var compactLine = s.width + "×" + s.height + " · " + fmtDisplay + " · " + U.formatBytes(item.sizeBytes);
        dom.exportSummary.classList.toggle("is-overlimit", isOver);
        dom.mobileBarMeta.classList.toggle("is-overlimit", isOver);
        if (isOver) {
          dom.exportSummary.innerHTML = compactLine + '<span class="overlimit-pill">⚠️ 超限</span>';
          dom.mobileBarMeta.innerHTML = fmtDisplay + " · " + U.formatBytes(item.sizeBytes) + '<span class="overlimit-pill">⚠️ 超限</span>';
        } else {
          dom.exportSummary.textContent = compactLine + " · ✓";
          dom.mobileBarMeta.textContent = fmtDisplay + " · " + U.formatBytes(item.sizeBytes) + " · " + statusText;
        }
        dom.mobileBarDim.textContent = s.width + "×" + s.height;
      }

      renderThumbList();
      updatePhotoSpecPanel();
    }

    function setVisible(el, visible) {
      if (el) el.hidden = !visible;
    }

    var lastSpecSummary = "";
    var specPanelUserToggled = false;
    var specPanelCollapsed = typeof window !== "undefined" && window.innerWidth <= 900;

    function syncSpecPanelCollapse() {
      if (!dom.photoSpecPanel || !dom.photoSpecGrid || !dom.toggleSpecPanelBtn) return;
      dom.photoSpecPanel.classList.toggle("is-collapsed", specPanelCollapsed);
      dom.photoSpecGrid.hidden = specPanelCollapsed;
      dom.toggleSpecPanelBtn.textContent = specPanelCollapsed ? "展开 ▾" : "收起 ▴";
      dom.toggleSpecPanelBtn.setAttribute("aria-expanded", specPanelCollapsed ? "false" : "true");
    }

    function formatThousands(n) {
      return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    /* Live 「更新后照片规格」 debug panel — called at the end of every updateUI(),
     * so it always reflects the same render result as the badges / summary / alerts. */
    function updatePhotoSpecPanel() {
      var item = Store.getSelectedItem();
      if (!item) {
        setVisible(dom.photoSpecPanel, false);
        lastSpecSummary = "";
        return;
      }
      setVisible(dom.photoSpecPanel, true);

      var s = item.settings;
      var fmt = C.FORMATS[s.fmtKey] || C.FORMATS.png;
      var c = Ren.getValidCrop(item);
      var maxBytes = U.getMaxBytes(s);
      var size = item.sizeBytes;
      var isOver = isItemOverLimit(item);
      var isPng8 = s.fmtKey === "png" && Boolean(s.pngQuantize);

      // 1. Output dimensions
      var dims = s.width + " × " + s.height + " px";
      var dimsSub = "原图 " + item.origW + " × " + item.origH + " px";

      // 2. Output ratio
      var outRatio = U.computeGcdRatio(s.width, s.height).text;
      var origRatio = U.computeGcdRatio(item.origW, item.origH).text;
      var ratioVal = s.height ? (s.width / s.height) : 0;
      var ratio = outRatio + " (" + ratioVal.toFixed(3) + ")";
      var sameRatio = Math.abs(s.width * item.origH - item.origW * s.height) <= Math.max(1, item.origW * s.height) * 0.005;
      var ratioSub = "原图 " + origRatio + (sameRatio ? " · 一致" : " · 已变更");

      // 3. Export format
      var format, mime;
      if (isPng8) {
        format = "PNG-8 · " + (item.actualColors || Enc.qualityToPng8Colors(s.quality)) + "色";
        mime = "image/png";
      } else if (s.fmtKey === "png") {
        format = "无损 PNG";
        mime = fmt.mime;
      } else if (fmt.lossy) {
        format = fmt.label + (item.actualQuality != null ? " · 实际 " + Math.round(item.actualQuality * 100) + "%" : "");
        mime = fmt.mime;
      } else {
        format = "无损 " + fmt.label;
        mime = fmt.mime;
      }
      if (item.blob && item.blob.type) mime = item.blob.type;
      var formatSub = mime + (item.fallbackUsed ? " · 已回退" : "");

      // 4. Output size
      var sizeText = size != null ? U.formatBytes(size) : "—";
      var sizeSub = size != null ? formatThousands(size) + " B" : "—";
      if (size != null && item.origBytes) {
        var pct = (size - item.origBytes) / item.origBytes * 100;
        sizeSub += " · 较原图 " + (pct > 0 ? "+" : "") + pct.toFixed(1) + "%";
      }

      // 5. Crop & transform
      var fullCrop = c.x === 0 && c.y === 0 && c.w === item.origW && c.h === item.origH;
      var crop = fullCrop ? "全图" : "X:" + c.x + " Y:" + c.y + " · " + c.w + "×" + c.h;
      var tparts = ["缩放 " + Math.round(s.zoom || 100) + "%", "旋转 " + Math.round(s.rotate || 0) + "°"];
      if (s.flipH) tparts.push("水平翻转");
      if (s.flipV) tparts.push("垂直翻转");
      if (s.panX || s.panY) tparts.push("平移 " + Math.round(s.panX || 0) + "," + Math.round(s.panY || 0));
      var cropSub = tparts.join(" · ");

      // 6. Compliance
      var comp, compSub;
      if (maxBytes <= 0) {
        comp = "不限体积 · 就绪 ✓";
        compSub = "未设置体积上限";
      } else if (isOver) {
        comp = "上限 " + U.formatBytes(maxBytes) + " · 超限 (+" + U.formatBytes(size - maxBytes) + ")";
        compSub = "当前 " + sizeText + "，超出 " + formatThousands(size - maxBytes) + " B";
      } else {
        comp = "上限 " + U.formatBytes(maxBytes) + " · 合规 ✓";
        compSub = size != null ? "剩余 " + U.formatBytes(maxBytes - size) : "—";
      }

      if (dom.specCollapsedSummary) {
        dom.specCollapsedSummary.textContent = s.width + "×" + s.height + " · " + format + " · " + sizeText + (isOver ? " · 超限" : "");
        dom.specCollapsedSummary.classList.toggle("is-overlimit", isOver);
      }
      syncSpecPanelCollapse();

      dom.specDims.textContent = dims;
      dom.specDimsSub.textContent = dimsSub;
      dom.specRatio.textContent = ratio;
      dom.specRatioSub.textContent = ratioSub;
      dom.specFormat.textContent = format;
      dom.specFormatSub.textContent = formatSub;
      dom.specSize.textContent = sizeText;
      dom.specSizeSub.textContent = sizeSub;
      dom.specSize.classList.toggle("is-overlimit", isOver);
      dom.specSizeSub.classList.toggle("is-overlimit", isOver);
      dom.specCrop.textContent = crop;
      dom.specCropSub.textContent = cropSub;
      dom.specCompliance.textContent = comp;
      dom.specComplianceSub.textContent = compSub;
      dom.specCompliance.classList.toggle("is-overlimit", isOver);
      dom.specCompliance.classList.toggle("is-ok", maxBytes > 0 && !isOver);

      lastSpecSummary = [
        "更新后照片规格 · " + (item.name || ""),
        "输出尺寸：" + dims + "（" + dimsSub + "）",
        "输出比例：" + ratio + "（" + ratioSub + "）",
        "导出格式：" + format + "（" + formatSub + "）",
        "输出体积：" + sizeText + "（" + sizeSub + "）",
        "裁剪与变换：" + crop + "（" + cropSub + "）",
        "合规状态：" + comp + "（" + compSub + "）"
      ].join("\n");
    }

    function copyTextFallback(text) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }

    function copyPhotoSpecs() {
      if (!lastSpecSummary) { showToast("请先上传图片"); return; }
      var text = lastSpecSummary;
      function done(ok) { showToast(ok ? "已复制更新后照片规格" : "复制失败，请手动选择文本"); }
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(copyTextFallback(text)); });
      } else {
        done(copyTextFallback(text));
      }
    }

    function renderThumbList() {
      var container = dom.thumbList;
      container.innerHTML = "";
      if (!Store.items.length) {
        var empty = document.createElement("div");
        empty.className = "thumb-empty";
        empty.textContent = "暂无图片，上传后将在此展示每张图的分辨率、格式、体积与状态。";
        container.appendChild(empty);
        return;
      }

      for (var i = 0; i < Store.items.length; i++) {
        (function (item, index) {
          var card = document.createElement("div");
          card.className = "thumb-card" + (item.id === Store.selectedId ? " is-selected" : "") + (isItemOverLimit(item) ? " is-overlimit" : "");
          card.setAttribute("role", "listitem");
          card.setAttribute("draggable", "true");
          card.addEventListener("click", function () { selectItem(item.id); });

          // Desktop Drag-and-Drop Reordering
          card.addEventListener("dragstart", function (e) {
            dragFromIndex = index;
            card.classList.add("is-dragging-card");
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(index));
            }
          });
          card.addEventListener("dragover", function (e) {
            if (dragFromIndex === null || dragFromIndex === index) return;
            e.preventDefault();
            card.classList.add("is-drag-target");
          });
          card.addEventListener("dragleave", function () {
            card.classList.remove("is-drag-target");
          });
          card.addEventListener("drop", function (e) {
            if (dragFromIndex === null) return;
            e.preventDefault();
            e.stopPropagation();
            card.classList.remove("is-drag-target");
            if (Store.moveItem(dragFromIndex, index)) {
              updateUI();
            }
            dragFromIndex = null;
          });
          card.addEventListener("dragend", function () {
            dragFromIndex = null;
            card.classList.remove("is-dragging-card", "is-drag-target");
          });

          var box = document.createElement("div");
          box.className = "thumb-preview-box";
          if (item.thumbUrl) {
            var img = document.createElement("img");
            img.src = item.thumbUrl;
            img.alt = item.name;
            img.draggable = false;
            box.appendChild(img);
          }

          var idxBadge = document.createElement("span");
          idxBadge.className = "thumb-index";
          idxBadge.textContent = "#" + (index + 1);
          box.appendChild(idxBadge);

          var stBadge = document.createElement("span");
          stBadge.className = "thumb-state " + (isItemOverLimit(item) ? "is-err" : "is-ok");
          stBadge.textContent = isItemOverLimit(item) ? "超限" : "✓";
          box.appendChild(stBadge);

          var s = item.settings;
          var fmt = C.FORMATS[s.fmtKey];
          var meta = document.createElement("div");
          meta.className = "thumb-meta";
          meta.innerHTML =
            "<strong>" + s.width + "×" + s.height + " · " + fmt.label + "</strong>" +
            "<span>" + U.computeGcdRatio(s.width, s.height).text + " · " + U.formatBytes(item.sizeBytes) + "</span>";

          var tools = document.createElement("div");
          tools.className = "thumb-tools";

          var leftBtn = document.createElement("button");
          leftBtn.type = "button";
          leftBtn.className = "thumb-btn";
          leftBtn.textContent = "←";
          leftBtn.title = "左移";
          leftBtn.disabled = index === 0;
          leftBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            if (Store.moveItem(index, index - 1)) updateUI();
          });

          var rightBtn = document.createElement("button");
          rightBtn.type = "button";
          rightBtn.className = "thumb-btn";
          rightBtn.textContent = "→";
          rightBtn.title = "右移";
          rightBtn.disabled = index === Store.items.length - 1;
          rightBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            if (Store.moveItem(index, index + 1)) updateUI();
          });

          var delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "thumb-btn is-danger";
          delBtn.textContent = "✕";
          delBtn.title = "删除";
          delBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            Store.removeItem(index);
            syncInspectorToSelected();
            updateUI();
            requestPreviewRender();
          });

          tools.appendChild(leftBtn);
          tools.appendChild(rightBtn);
          tools.appendChild(delBtn);

          card.appendChild(box);
          card.appendChild(meta);
          card.appendChild(tools);
          container.appendChild(card);
        })(Store.items[i], i);
      }

      if (Store.items.length < C.FREE_MAX_SLOTS) {
        var addTile = document.createElement("button");
        addTile.type = "button";
        addTile.className = "thumb-add-tile";
        addTile.title = "继续添加图片";
        addTile.innerHTML = "<span>+</span><small>添加</small>";
        addTile.addEventListener("click", openFilePicker);
        container.appendChild(addTile);
      }
    }

    /* =========================================================
     * Export & Batch Progress
     * ========================================================= */
    function triggerDownload(blob, filename) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    }

    async function downloadSingle() {
      var item = Store.getSelectedItem();
      if (!item) return;
      if (!item.blob) await processItem(item, true);
      var idx = Store.items.indexOf(item);
      var filename = Store.getOutputFilename(item, idx);
      triggerDownload(item.blob, filename);
      showToast("已导出 " + filename);
    }

    async function downloadAllZip() {
      var total = Store.items.length;
      if (!total) return;
      dom.downloadZipBtn.disabled = true;
      dom.mobileDownloadZipBtn.disabled = true;
      try {
        var files = [];
        for (var i = 0; i < total; i++) {
          var progress = "正在导出 " + (i + 1) + " / " + total + "...";
          dom.downloadZipBtn.textContent = progress;
          dom.mobileDownloadZipBtn.textContent = (i + 1) + "/" + total;
          var item = Store.items[i];
          if (!item.blob) await processItem(item, item.id === Store.selectedId);
          var buf = await item.blob.arrayBuffer();
          files.push({ name: Store.getOutputFilename(item, i), data: new Uint8Array(buf) });
        }
        var zipBytes = Enc.buildZip(files);
        var zipBlob = new Blob([zipBytes], { type: "application/zip" });
        triggerDownload(zipBlob, "screenshot-studio-export.zip");
        showToast("已打包下载全部 " + files.length + " 张图片（ZIP）");
      } catch (err) {
        console.error("ZIP export error:", err);
        showToast("打包失败，请尝试逐张导出");
      } finally {
        dom.downloadZipBtn.textContent = "打包 ZIP";
        dom.mobileDownloadZipBtn.textContent = "打包 ZIP";
        dom.downloadZipBtn.disabled = Store.items.length === 0;
        dom.mobileDownloadZipBtn.disabled = Store.items.length === 0;
      }
    }

    async function downloadAllIndividually() {
      var total = Store.items.length;
      if (!total) return;
      dom.downloadEachBtn.disabled = true;
      try {
        for (var i = 0; i < total; i++) {
          dom.downloadEachBtn.textContent = "正在导出 " + (i + 1) + " / " + total + "...";
          var item = Store.items[i];
          if (!item.blob) await processItem(item, item.id === Store.selectedId);
          triggerDownload(item.blob, Store.getOutputFilename(item, i));
          await new Promise(function (resolve) { setTimeout(resolve, 180); });
        }
        showToast("已完成逐张导出全部 " + total + " 张图片");
      } finally {
        dom.downloadEachBtn.textContent = "逐张导出全部图片";
        dom.downloadEachBtn.disabled = Store.items.length === 0;
      }
    }

    async function applyCurrentToAll() {
      var src = Store.getSelectedItem();
      if (!src || Store.items.length < 2) return;
      dom.applyAllBtn.disabled = true;
      try {
        var targets = Store.applySettingsToAll(src);
        for (var i = 0; i < targets.length; i++) {
          dom.applyAllBtn.textContent = "正在应用 " + (i + 1) + " / " + targets.length + "...";
          await processItem(targets[i], false);
        }
        showToast("已将当前参数应用到全部 " + Store.items.length + " 张图片");
      } finally {
        dom.applyAllBtn.textContent = "应用当前参数到全部图片";
        dom.applyAllBtn.disabled = Store.items.length < 2;
      }
    }

    /* =========================================================
     * Event Bindings
     * ========================================================= */
    dom.themeToggleBtn.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
      var next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("ag-tool-theme", next); } catch (e) {}
    });

    dom.inspectorTabs.addEventListener("click", function (e) {
      var btn = e.target.closest(".itab");
      if (btn) setInspectorTab(btn.getAttribute("data-tab"));
    });

    dom.ruleModeGroup.addEventListener("click", function (e) {
      var btn = e.target.closest(".mode-btn");
      if (!btn) return;
      var mode = btn.getAttribute("data-rule");
      Store.setRuleMode(mode);
      if (mode === "appgallery") {
        var item = Store.getSelectedItem();
        if (item) {
          var s = item.settings;
          s.width = 1080; s.height = 1920; s.ratioMode = "9:16"; s.ratioW = 9; s.ratioH = 16; s.lockAspect = true;
          if (s.fmtKey === "webp") { s.sizeLimitVal = 200; s.sizeLimitUnit = "KB"; }
          else { s.sizeLimitVal = 5; s.sizeLimitUnit = "MB"; }
          scheduleUpdate(true, true);
        }
        showToast("已切换至华为应用市场规范（3~10 张 · 9:16）");
      } else {
        showToast("已切换至自由批量模式（最多 50 张）");
      }
      updateUI();
    });

    dom.viewModeTabs.addEventListener("click", function (e) {
      var btn = e.target.closest(".view-tab");
      if (btn && Store.getSelectedItem()) setViewMode(btn.getAttribute("data-view"));
    });

    dom.toggleCropViewBtn.addEventListener("click", function () {
      if (Store.getSelectedItem()) setViewMode(Store.viewMode === "crop" ? "preview" : "crop");
    });

    dom.undoBtn.addEventListener("click", performUndo);
    dom.redoBtn.addEventListener("click", performRedo);

    dom.compareBtn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    dom.compareBtn.addEventListener("pointerdown", function (e) {
      if (dom.compareBtn.disabled) return;
      e.preventDefault();
      setCompareOriginal(true);
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (evName) {
      dom.compareBtn.addEventListener(evName, function () { setCompareOriginal(false); });
    });

    // Global Keyboard Shortcuts: Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y
    window.addEventListener("keydown", function (e) {
      var activeTag = document.activeElement && document.activeElement.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") return;
      var mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      var key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        performUndo();
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault();
        performRedo();
      }
    });

    // File Import, Drag-Drop & Paste
    function openFilePicker() {
      dom.fileInput.value = "";
      dom.fileInput.click();
    }
    dom.emptyUploadBtn.addEventListener("click", openFilePicker);
    dom.addMoreBtn.addEventListener("click", openFilePicker);
    dom.clearAllBtn.addEventListener("click", function () {
      Store.clearAll();
      updateUI();
      showToast("已清空全部图片");
    });
    dom.fileInput.addEventListener("change", function (e) {
      if (e.target.files && e.target.files.length) addFiles(e.target.files);
    });

    ["dragenter", "dragover"].forEach(function (evName) {
      dom.dropzone.addEventListener(evName, function (e) {
        if (dragFromIndex !== null) return;
        e.preventDefault(); e.stopPropagation();
        dom.dropzone.classList.add("is-dragover");
      });
    });
    ["dragleave", "drop"].forEach(function (evName) {
      dom.dropzone.addEventListener(evName, function (e) {
        if (dragFromIndex !== null) return;
        e.preventDefault(); e.stopPropagation();
        dom.dropzone.classList.remove("is-dragover");
      });
    });
    dom.dropzone.addEventListener("drop", function (e) {
      if (dragFromIndex !== null) return;
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
    });
    window.addEventListener("dragover", function (e) { e.preventDefault(); });
    window.addEventListener("drop", function (e) {
      if (dragFromIndex !== null) return;
      e.preventDefault();
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length && !dom.dropzone.contains(e.target)) {
        addFiles(e.dataTransfer.files);
      }
    });
    window.addEventListener("paste", function (e) {
      var activeTag = document.activeElement && document.activeElement.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") return;
      var items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      var pasted = [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf("image/") === 0) {
          var f = items[i].getAsFile();
          if (f) pasted.push(f);
        }
      }
      if (pasted.length) {
        e.preventDefault();
        addFiles(pasted);
      }
    });


    function applySmartRatioFromSource(settings, srcW, srcH, useRecommendedSize) {
      var best = U.findBestAspectRatio(srcW, srcH);
      settings.ratioW = best.ratioW;
      settings.ratioH = best.ratioH;
      settings.ratioMode = best.matched ? best.id : "free";
      if (useRecommendedSize) {
        if (best.matched) {
          settings.width = best.width;
          settings.height = best.height;
        } else {
          settings.width = U.clampDim(srcW);
          settings.height = U.clampDim(srcH);
        }
      }
      return best;
    }

    function refreshSmartRatioFromCurrentSize(settings) {
      var best = U.findBestAspectRatio(settings.width, settings.height);
      settings.ratioW = best.ratioW;
      settings.ratioH = best.ratioH;
      settings.ratioMode = best.matched ? best.id : "free";
      return best;
    }

    /* --- Safe Numeric Input Bindings --- */
    function applyWidthValue(w, immediate) {
      var item = Store.getSelectedItem();
      if (!item) return;
      var s = item.settings;
      s.width = w;
      if (s.lockAspect && s.ratioW > 0 && s.ratioH > 0) {
        s.height = U.clampDim((w * s.ratioH) / s.ratioW);
      } else {
        refreshSmartRatioFromCurrentSize(s);
      }
      scheduleUpdate(immediate, immediate);
    }

    function applyHeightValue(h, immediate) {
      var item = Store.getSelectedItem();
      if (!item) return;
      var s = item.settings;
      s.height = h;
      if (s.lockAspect && s.ratioW > 0 && s.ratioH > 0) {
        s.width = U.clampDim((h * s.ratioW) / s.ratioH);
      } else {
        refreshSmartRatioFromCurrentSize(s);
      }
      scheduleUpdate(immediate, immediate);
    }

    bindNumericInput(dom.outWidthInput, {
      min: C.DIM_MIN, max: C.DIM_MAX, allowDecimal: false,
      getFallback: function () { var it = Store.getSelectedItem(); return it ? it.settings.width : 1080; },
      onDraft: function (v) { applyWidthValue(v, false); },
      onCommit: function (v) { applyWidthValue(v, true); }
    });

    bindNumericInput(dom.outHeightInput, {
      min: C.DIM_MIN, max: C.DIM_MAX, allowDecimal: false,
      getFallback: function () { var it = Store.getSelectedItem(); return it ? it.settings.height : 1920; },
      onDraft: function (v) { applyHeightValue(v, false); },
      onCommit: function (v) { applyHeightValue(v, true); }
    });

    function applyRatioValues(rw, rh, immediate) {
      var item = Store.getSelectedItem();
      if (!item) return;
      var s = item.settings;
      var best = U.findBestAspectRatio(rw, rh);
      s.ratioW = rw;
      s.ratioH = rh;
      s.ratioMode = best.matched ? best.id : "free";
      var fitted = U.fitSizeToRatio(s.width, s.height, rw, rh);
      s.width = fitted.width;
      s.height = fitted.height;
      scheduleUpdate(immediate, immediate);
    }

    bindNumericInput(dom.ratioWInput, {
      min: 0.1, max: 100, allowDecimal: true,
      getFallback: function () { var it = Store.getSelectedItem(); return it ? it.settings.ratioW : 9; },
      format: function (v) { return String(Number(v.toFixed(3))); },
      onDraft: function (v) { var it = Store.getSelectedItem(); if (it) applyRatioValues(v, it.settings.ratioH, false); },
      onCommit: function (v) { var it = Store.getSelectedItem(); if (it) applyRatioValues(v, it.settings.ratioH, true); }
    });

    bindNumericInput(dom.ratioHInput, {
      min: 0.1, max: 100, allowDecimal: true,
      getFallback: function () { var it = Store.getSelectedItem(); return it ? it.settings.ratioH : 16; },
      format: function (v) { return String(Number(v.toFixed(3))); },
      onDraft: function (v) { var it = Store.getSelectedItem(); if (it) applyRatioValues(it.settings.ratioW, v, false); },
      onCommit: function (v) { var it = Store.getSelectedItem(); if (it) applyRatioValues(it.settings.ratioW, v, true); }
    });

    bindNumericInput(dom.sizeLimitInput, {
      min: 0, max: 100000, allowDecimal: true, debounceMs: 240,
      getFallback: function () { var it = Store.getSelectedItem(); return it ? it.settings.sizeLimitVal : 0; },
      onDraft: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.sizeLimitVal = v; scheduleUpdate(false, false); } },
      onCommit: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.sizeLimitVal = v; scheduleUpdate(true, true); } }
    });

    bindNumericInput(dom.qualityInput, {
      min: 1, max: 100, allowDecimal: false,
      getFallback: function () { var it = Store.getSelectedItem(); return it ? it.settings.quality : 92; },
      onDraft: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.quality = v; scheduleUpdate(false, false); } },
      onCommit: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.quality = v; scheduleUpdate(true, true); } }
    });

    bindNumericInput(dom.zoomInput, {
      min: 10, max: 500, allowDecimal: false,
      getFallback: function () { var it = Store.getSelectedItem(); return it ? it.settings.zoom : 100; },
      onDraft: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.zoom = v; scheduleUpdate(false, false); } },
      onCommit: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.zoom = v; scheduleUpdate(true, true); } }
    });

    bindNumericInput(dom.panXInput, {
      min: -4000, max: 4000, allowDecimal: false,
      getFallback: function () { var it = Store.getSelectedItem(); return it ? it.settings.panX : 0; },
      onDraft: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.panX = v; scheduleUpdate(false, false); } },
      onCommit: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.panX = v; scheduleUpdate(true, true); } }
    });

    bindNumericInput(dom.panYInput, {
      min: -4000, max: 4000, allowDecimal: false,
      getFallback: function () { var it = Store.getSelectedItem(); return it ? it.settings.panY : 0; },
      onDraft: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.panY = v; scheduleUpdate(false, false); } },
      onCommit: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.panY = v; scheduleUpdate(true, true); } }
    });

    bindNumericInput(dom.rotateInput, {
      min: -180, max: 180, allowDecimal: false,
      getFallback: function () { var it = Store.getSelectedItem(); return it ? it.settings.rotate : 0; },
      onDraft: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.rotate = v; scheduleUpdate(false, false); } },
      onCommit: function (v) { var it = Store.getSelectedItem(); if (it) { it.settings.rotate = v; scheduleUpdate(true, true); } }
    });

    function updateCropField(field, val, immediate) {
      var item = Store.getSelectedItem();
      if (!item) return;
      var c = Ren.getValidCrop(item);
      c[field] = val;
      c.x = U.clamp(c.x, 0, Math.max(0, item.origW - 1));
      c.y = U.clamp(c.y, 0, Math.max(0, item.origH - 1));
      c.w = U.clamp(c.w, 1, item.origW - c.x);
      c.h = U.clamp(c.h, 1, item.origH - c.y);
      item.settings.crop = c;
      cropController.renderCropView(item);
      if (immediate) {
        Store.pushHistory(item);
        updateHistoryButtons();
        processItem(item, false);
      }
    }

    bindNumericInput(dom.cropXInput, {
      getBounds: function () { var it = Store.getSelectedItem(); return { min: 0, max: it ? Math.max(0, it.origW - 1) : 0 }; },
      getFallback: function () { var it = Store.getSelectedItem(); return it ? Ren.getValidCrop(it).x : 0; },
      onDraft: function (v) { updateCropField("x", v, false); },
      onCommit: function (v) { updateCropField("x", v, true); }
    });
    bindNumericInput(dom.cropYInput, {
      getBounds: function () { var it = Store.getSelectedItem(); return { min: 0, max: it ? Math.max(0, it.origH - 1) : 0 }; },
      getFallback: function () { var it = Store.getSelectedItem(); return it ? Ren.getValidCrop(it).y : 0; },
      onDraft: function (v) { updateCropField("y", v, false); },
      onCommit: function (v) { updateCropField("y", v, true); }
    });
    bindNumericInput(dom.cropWInput, {
      getBounds: function () { var it = Store.getSelectedItem(); return { min: 1, max: it ? it.origW : 1 }; },
      getFallback: function () { var it = Store.getSelectedItem(); return it ? Ren.getValidCrop(it).w : 1; },
      onDraft: function (v) { updateCropField("w", v, false); },
      onCommit: function (v) { updateCropField("w", v, true); }
    });
    bindNumericInput(dom.cropHInput, {
      getBounds: function () { var it = Store.getSelectedItem(); return { min: 1, max: it ? it.origH : 1 }; },
      getFallback: function () { var it = Store.getSelectedItem(); return it ? Ren.getValidCrop(it).h : 1; },
      onDraft: function (v) { updateCropField("h", v, false); },
      onCommit: function (v) { updateCropField("h", v, true); }
    });

    /* --- Crop Toolbar Buttons --- */
    dom.cropLockRatioCheck.addEventListener("change", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.cropLockRatio = e.target.checked;
      if (e.target.checked) {
        var c = Ren.getValidCrop(item);
        var r = item.settings.width / item.settings.height;
        var nw = c.w;
        var nh = Math.round(nw / r);
        if (nh > item.origH) { nh = item.origH; nw = Math.round(nh * r); }
        var nx = U.clamp(Math.round(c.x + (c.w - nw) / 2), 0, item.origW - nw);
        var ny = U.clamp(Math.round(c.y + (c.h - nh) / 2), 0, item.origH - nh);
        item.settings.crop = { x: nx, y: ny, w: Math.max(1, nw), h: Math.max(1, nh) };
        Store.pushHistory(item);
        updateHistoryButtons();
        cropController.renderCropView(item);
        processItem(item, false);
      }
    });

    dom.cropFullBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.crop = { x: 0, y: 0, w: item.origW, h: item.origH };
      Store.pushHistory(item);
      updateHistoryButtons();
      cropController.renderCropView(item);
      processItem(item, false);
    });

    dom.cropCenterBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      var r = item.settings.width / item.settings.height;
      var cw = item.origW;
      var ch = Math.round(cw / r);
      if (ch > item.origH) { ch = item.origH; cw = Math.round(ch * r); }
      var cx = Math.round((item.origW - cw) / 2);
      var cy = Math.round((item.origH - ch) / 2);
      item.settings.crop = { x: cx, y: cy, w: Math.max(1, cw), h: Math.max(1, ch) };
      Store.pushHistory(item);
      updateHistoryButtons();
      cropController.renderCropView(item);
      processItem(item, false);
    });

    dom.cropApplyBtn.addEventListener("click", function () {
      setViewMode("preview");
      showToast("裁剪区域已应用");
    });

    window.addEventListener("resize", U.debounce(function () {
      if (Store.viewMode === "crop") requestPreviewRender();
    }, 80));

    /* --- Presets & Controls --- */
    dom.resPresetGroup.addEventListener("click", function (e) {
      var btn = e.target.closest(".pill-btn");
      var item = Store.getSelectedItem();
      if (!btn || !item) return;
      var w = Number(btn.getAttribute("data-w"));
      var h = Number(btn.getAttribute("data-h"));
      var r = U.computeGcdRatio(w, h);
      item.settings.width = w;
      item.settings.height = h;
      item.settings.ratioW = r.rw;
      item.settings.ratioH = r.rh;
      item.settings.ratioMode = (r.rw <= 32 && r.rh <= 32) ? (r.rw + ":" + r.rh) : "free";
      scheduleUpdate(true, true);
    });

    dom.smartMatchRatioBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      var s = item.settings;
      var best = U.findBestAspectRatio(item.origW, item.origH);
      s.ratioW = best.ratioW;
      s.ratioH = best.ratioH;
      s.ratioMode = best.matched ? best.id : "free";
      if (best.matched) {
        s.width = best.width;
        s.height = best.height;
      } else {
        s.width = U.clampDim(item.origW);
        s.height = U.clampDim(item.origH);
      }
      scheduleUpdate(true, true);
      showToast(best.matched
        ? "已智能匹配 " + best.id + "（" + s.width + "×" + s.height + "）"
        : "未匹配到标准比例，已按原图尺寸输出 " + s.width + "×" + s.height);
    });

    dom.followOrigSizeBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      var w = U.clampDim(item.origW);
      var h = U.clampDim(item.origH);
      var r = U.computeGcdRatio(w, h);
      item.settings.width = w;
      item.settings.height = h;
      item.settings.ratioMode = "orig";
      item.settings.ratioW = r.rw;
      item.settings.ratioH = r.rh;
      scheduleUpdate(true, true);
      showToast("已设为原图尺寸 " + w + "×" + h + " px");
    });

    dom.swapDimBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      var s = item.settings;
      var tw = s.width; s.width = s.height; s.height = tw;
      var tr = s.ratioW; s.ratioW = s.ratioH; s.ratioH = tr;
      if (s.ratioMode.indexOf(":") !== -1) {
        var parts = s.ratioMode.split(":");
        s.ratioMode = parts[1] + ":" + parts[0];
      }
      scheduleUpdate(true, true);
    });

    dom.lockAspectToggle.addEventListener("change", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.lockAspect = e.target.checked;
      if (!e.target.checked) {
        item.settings.ratioMode = "free";
      } else {
        var r = U.computeGcdRatio(item.settings.width, item.settings.height);
        item.settings.ratioW = r.rw;
        item.settings.ratioH = r.rh;
      }
      Store.pushHistory(item);
      updateHistoryButtons();
      syncInspectorToSelected();
    });

    dom.ratioPresetGroup.addEventListener("click", function (e) {
      var btn = e.target.closest(".pill-btn");
      var item = Store.getSelectedItem();
      if (!btn || !item) return;
      var mode = btn.getAttribute("data-ratio");
      var s = item.settings;
      s.ratioMode = mode;
      if (mode === "free") {
        s.lockAspect = false;
        Store.pushHistory(item);
        updateHistoryButtons();
        syncInspectorToSelected();
        return;
      }
      s.lockAspect = true;
      if (mode === "orig") {
        var r = U.computeGcdRatio(item.origW, item.origH);
        s.ratioW = r.rw; s.ratioH = r.rh;
      } else {
        var parts = mode.split(":");
        s.ratioW = Number(parts[0]); s.ratioH = Number(parts[1]);
      }
      s.height = U.clampDim((s.width * s.ratioH) / s.ratioW);
      scheduleUpdate(true, true);
    });

    dom.fmtGroup.addEventListener("click", function (e) {
      var btn = e.target.closest(".pill-btn");
      var item = Store.getSelectedItem();
      if (!btn || !item) return;
      var fmtKey = btn.getAttribute("data-fmt");
      item.settings.fmtKey = fmtKey;
      if (Store.ruleMode === "appgallery") {
        if (fmtKey === "webp") { item.settings.sizeLimitVal = 200; item.settings.sizeLimitUnit = "KB"; }
        else if (fmtKey === "png" || fmtKey === "jpg" || fmtKey === "jpeg") { item.settings.sizeLimitVal = 5; item.settings.sizeLimitUnit = "MB"; }
      }
      scheduleUpdate(true, true);
    });

    dom.sizeLimitPresetGroup.addEventListener("click", function (e) {
      var btn = e.target.closest(".pill-btn");
      var item = Store.getSelectedItem();
      if (!btn || !item) return;
      item.settings.sizeLimitVal = Number(btn.getAttribute("data-val"));
      item.settings.sizeLimitUnit = btn.getAttribute("data-unit");
      scheduleUpdate(true, true);
    });

    dom.sizeLimitUnit.addEventListener("change", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.sizeLimitUnit = e.target.value;
      scheduleUpdate(true, true);
    });

    dom.qualityRange.addEventListener("input", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.quality = U.clamp(Math.round(Number(e.target.value)), 1, 100);
      scheduleUpdate(false, true);
    });

    dom.autoCompressToggle.addEventListener("change", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.autoCompress = e.target.checked;
      scheduleUpdate(true, true);
    });

    dom.copySpecsBtn.addEventListener("click", copyPhotoSpecs);
    if (dom.toggleSpecPanelBtn) {
      dom.toggleSpecPanelBtn.addEventListener("click", function () {
        specPanelUserToggled = true;
        specPanelCollapsed = !specPanelCollapsed;
        syncSpecPanelCollapse();
      });
    }
    window.addEventListener("resize", function () {
      if (specPanelUserToggled) return;
      var shouldCollapse = window.innerWidth <= 900;
      if (shouldCollapse !== specPanelCollapsed) {
        specPanelCollapsed = shouldCollapse;
        syncSpecPanelCollapse();
      }
    });
    syncSpecPanelCollapse();

    dom.pngQuantizeToggle.addEventListener("change", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.pngQuantize = e.target.checked;
      scheduleUpdate(true, true);
    });

    function enablePng8QuickFix() {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.fmtKey = "png";
      item.settings.pngQuantize = true;
      item.settings.autoCompress = true;
      scheduleUpdate(true, true);
      showToast("已开启 PNG-8 减色压缩");
    }

    dom.quickFixPng8Btn.addEventListener("click", enablePng8QuickFix);
    dom.hintEnablePng8Btn.addEventListener("click", enablePng8QuickFix);
    dom.hintSwitchWebpBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.fmtKey = "webp";
      item.settings.autoCompress = true;
      scheduleUpdate(true, true);
    });
    dom.hintSwitchJpgBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.fmtKey = "jpg";
      item.settings.autoCompress = true;
      scheduleUpdate(true, true);
    });

    dom.quickFixJpgBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.fmtKey = "jpg";
      item.settings.autoCompress = true;
      scheduleUpdate(true, true);
    });

    dom.quickFixWebpBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.fmtKey = "webp";
      item.settings.autoCompress = true;
      scheduleUpdate(true, true);
    });

    dom.quickFixScaleBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item || !item.sizeBytes) return;
      var maxB = U.getMaxBytes(item.settings);
      if (maxB <= 0) return;
      var factor = U.clamp(Math.sqrt(maxB / item.sizeBytes) * 0.88, 0.25, 0.9);
      item.settings.width = U.clampDim(item.settings.width * factor);
      item.settings.height = U.clampDim(item.settings.height * factor);
      scheduleUpdate(true, true);
      showToast("已按比例缩小输出尺寸至 " + item.settings.width + "×" + item.settings.height);
    });

    dom.fitGroup.addEventListener("click", function (e) {
      var btn = e.target.closest(".seg-btn");
      var item = Store.getSelectedItem();
      if (!btn || !item) return;
      item.settings.fitMode = btn.getAttribute("data-fit");
      scheduleUpdate(true, true);
    });

    dom.zoomRange.addEventListener("input", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.zoom = U.clamp(Math.round(Number(e.target.value)), 10, 500);
      scheduleUpdate(false, true);
    });

    dom.panXRange.addEventListener("input", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.panX = Math.round(Number(e.target.value));
      scheduleUpdate(false, true);
    });

    dom.panYRange.addEventListener("input", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.panY = Math.round(Number(e.target.value));
      scheduleUpdate(false, true);
    });

    dom.rotateRange.addEventListener("input", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.rotate = U.clamp(Math.round(Number(e.target.value)), -180, 180);
      scheduleUpdate(false, true);
    });

    function stepRotate(delta) {
      var item = Store.getSelectedItem();
      if (!item) return;
      var next = item.settings.rotate + delta;
      while (next > 180) next -= 360;
      while (next < -180) next += 360;
      item.settings.rotate = next;
      scheduleUpdate(true, true);
    }
    dom.rotLeftBtn.addEventListener("click", function () { stepRotate(-90); });
    dom.rotRightBtn.addEventListener("click", function () { stepRotate(90); });

    dom.flipHBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.flipH = !item.settings.flipH;
      scheduleUpdate(true, true);
    });

    dom.flipVBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.flipV = !item.settings.flipV;
      scheduleUpdate(true, true);
    });

    dom.resetTransformBtn.addEventListener("click", function () {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.zoom = 100;
      item.settings.panX = 0;
      item.settings.panY = 0;
      item.settings.rotate = 0;
      item.settings.flipH = false;
      item.settings.flipV = false;
      item.settings.crop = { x: 0, y: 0, w: item.origW, h: item.origH };
      scheduleUpdate(true, true);
      showToast("已重置当前照片的裁剪、缩放、位置与旋转");
    });

    dom.transparentBgToggle.addEventListener("change", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.transparentBg = e.target.checked;
      scheduleUpdate(true, true);
    });

    document.querySelectorAll(".swatch").forEach(function (sw) {
      sw.addEventListener("click", function () {
        var item = Store.getSelectedItem();
        if (!item) return;
        item.settings.bgColor = sw.getAttribute("data-color");
        item.settings.transparentBg = false;
        scheduleUpdate(true, true);
      });
    });

    dom.bgColorInput.addEventListener("input", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.bgColor = e.target.value;
      item.settings.transparentBg = false;
      scheduleUpdate(false, true);
    });

    dom.paddingRange.addEventListener("input", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.padding = Number(e.target.value);
      scheduleUpdate(false, true);
    });

    dom.radiusRange.addEventListener("input", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.radius = Number(e.target.value);
      scheduleUpdate(false, true);
    });

    dom.shadowToggle.addEventListener("change", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.shadow = e.target.checked;
      scheduleUpdate(true, true);
    });

    dom.posterToggle.addEventListener("change", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.posterEnabled = e.target.checked;
      scheduleUpdate(true, true);
    });

    dom.posterTitleInput.addEventListener("input", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.posterTitle = e.target.value;
      scheduleUpdate(false, true);
    });

    dom.posterSubtitleInput.addEventListener("input", function (e) {
      var item = Store.getSelectedItem();
      if (!item) return;
      item.settings.posterSubtitle = e.target.value;
      scheduleUpdate(false, true);
    });

    dom.applyAllBtn.addEventListener("click", applyCurrentToAll);
    dom.downloadZipBtn.addEventListener("click", downloadAllZip);
    dom.downloadSingleBtn.addEventListener("click", downloadSingle);
    dom.downloadEachBtn.addEventListener("click", downloadAllIndividually);
    dom.mobileDownloadSingleBtn.addEventListener("click", downloadSingle);
    dom.mobileDownloadZipBtn.addEventListener("click", downloadAllZip);

    // Feature detect AVIF support
    U.detectAvifSupport(function (supported) {
      Store.avifSupported = supported;
      if (Store.getSelectedItem()) syncInspectorToSelected();
    });

    setInspectorTab("size");
    updateUI();
  }

  Studio.UI = { init: init };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
