(function (root) {
  "use strict";

  var Studio = (root.Studio = root.Studio || {});
  var C = Studio.Constants || (typeof require === "function" ? require("./constants.js") : { MAX_HISTORY: 30, FORMATS: {} });
  var U = Studio.Utils || (typeof require === "function" ? require("./utils.js") : {});

  function readStorage(key, fallback) {
    try {
      if (typeof localStorage === "undefined") return fallback;
      var v = localStorage.getItem(key);
      return v != null ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(key, value);
      }
    } catch (e) {}
  }

  function revokeItemUrl(item) {
    if (item && item.thumbUrl && typeof URL !== "undefined" && URL.revokeObjectURL) {
      try { URL.revokeObjectURL(item.thumbUrl); } catch (e) {}
      item.thumbUrl = null;
    }
  }

  function createStore() {
    var store = {
      items: [],
      selectedId: null,
      nextId: 1,
      ruleMode: readStorage("ag-tool-rule-mode", "free"),
      viewMode: "preview",
      activeTab: "size",
      compareOriginal: false,
      avifSupported: null,

      createItem: function (meta) {
        var settings = meta.settings
          ? U.cloneSettings(meta.settings)
          : C.createDefaultSettings(meta.origW, meta.origH);

        var item = {
          id: store.nextId++,
          name: meta.name || ("image-" + store.nextId + ".png"),
          img: meta.img || null,
          origW: meta.origW || 1080,
          origH: meta.origH || 1920,
          origBytes: meta.origBytes != null ? meta.origBytes : null,
          settings: settings,
          blob: null,
          sizeBytes: null,
          actualQuality: null,
          compliant: true,
          fallbackUsed: false,
          thumbUrl: null,
          renderToken: 0,
          history: [U.cloneSettings(settings)],
          historyIndex: 0
        };
        store.items.push(item);
        if (!store.selectedId) {
          store.selectedId = item.id;
        }
        return item;
      },

      getSelectedItem: function () {
        for (var i = 0; i < store.items.length; i++) {
          if (store.items[i].id === store.selectedId) return store.items[i];
        }
        return null;
      },

      selectItem: function (id) {
        store.selectedId = id;
        return store.getSelectedItem();
      },

      moveItem: function (fromIndex, toIndex) {
        if (
          fromIndex < 0 || fromIndex >= store.items.length ||
          toIndex < 0 || toIndex >= store.items.length ||
          fromIndex === toIndex
        ) {
          return false;
        }
        var moved = store.items.splice(fromIndex, 1)[0];
        store.items.splice(toIndex, 0, moved);
        return true;
      },

      removeItem: function (index) {
        if (index < 0 || index >= store.items.length) return null;
        var removed = store.items.splice(index, 1)[0];
        revokeItemUrl(removed);
        if (store.selectedId === removed.id) {
          var next = store.items[Math.min(index, store.items.length - 1)];
          store.selectedId = next ? next.id : null;
        }
        return removed;
      },

      clearAll: function () {
        for (var i = 0; i < store.items.length; i++) {
          revokeItemUrl(store.items[i]);
        }
        store.items = [];
        store.selectedId = null;
        store.viewMode = "preview";
        store.compareOriginal = false;
      },

      setRuleMode: function (mode) {
        store.ruleMode = mode === "appgallery" ? "appgallery" : "free";
        writeStorage("ag-tool-rule-mode", store.ruleMode);
      },

      // Per-photo Undo / Redo History
      pushHistory: function (item) {
        if (!item) return false;
        var current = item.history[item.historyIndex];
        if (U.settingsEqual(current, item.settings)) {
          return false;
        }
        // Discard any redo tail
        if (item.historyIndex < item.history.length - 1) {
          item.history = item.history.slice(0, item.historyIndex + 1);
        }
        item.history.push(U.cloneSettings(item.settings));
        if (item.history.length > C.MAX_HISTORY) {
          item.history.shift();
        }
        item.historyIndex = item.history.length - 1;
        return true;
      },

      canUndo: function (item) {
        return Boolean(item && item.historyIndex > 0);
      },

      canRedo: function (item) {
        return Boolean(item && item.historyIndex < item.history.length - 1);
      },

      undo: function (item) {
        if (!store.canUndo(item)) return false;
        item.historyIndex -= 1;
        item.settings = U.cloneSettings(item.history[item.historyIndex]);
        return true;
      },

      redo: function (item) {
        if (!store.canRedo(item)) return false;
        item.historyIndex += 1;
        item.settings = U.cloneSettings(item.history[item.historyIndex]);
        return true;
      },

      applySettingsToAll: function (srcItem) {
        if (!srcItem || store.items.length < 2) return [];
        var s = srcItem.settings;
        var updated = [];
        for (var i = 0; i < store.items.length; i++) {
          var target = store.items[i];
          if (target.id === srcItem.id) continue;
          var ts = target.settings;
          ts.width = s.width;
          ts.height = s.height;
          ts.lockAspect = s.lockAspect;
          ts.ratioMode = s.ratioMode;
          ts.ratioW = s.ratioW;
          ts.ratioH = s.ratioH;
          ts.fmtKey = s.fmtKey;
          ts.pngQuantize = Boolean(s.pngQuantize);
          ts.sizeLimitVal = s.sizeLimitVal;
          ts.sizeLimitUnit = s.sizeLimitUnit;
          ts.quality = s.quality;
          ts.autoCompress = s.autoCompress;
          ts.fitMode = s.fitMode;
          ts.transparentBg = s.transparentBg;
          ts.bgColor = s.bgColor;
          ts.padding = s.padding;
          ts.radius = s.radius;
          ts.shadow = s.shadow;
          ts.posterEnabled = s.posterEnabled;
          if (s.posterEnabled && !ts.posterTitle && !ts.posterSubtitle) {
            ts.posterTitle = s.posterTitle;
            ts.posterSubtitle = s.posterSubtitle;
          }
          store.pushHistory(target);
          updated.push(target);
        }
        return updated;
      },

      getOutputFilename: function (item, index) {
        var num = String(index + 1).padStart(2, "0");
        var s = item.settings;
        var fmt = C.FORMATS[s.fmtKey] || { ext: "png" };
        return "image-" + num + "-" + s.width + "x" + s.height + "." + fmt.ext;
      }
    };

    return store;
  }

  Studio.State = createStore();
  Studio.createStore = createStore;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { createStore: createStore };
  }
})(typeof window !== "undefined" ? window : globalThis);
