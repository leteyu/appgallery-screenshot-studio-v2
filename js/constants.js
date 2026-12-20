(function (root) {
  "use strict";

  var Studio = (root.Studio = root.Studio || {});

  var Constants = {
    FREE_MAX_SLOTS: 50,
    AG_MIN_SLOTS: 3,
    AG_MAX_SLOTS: 10,
    MAX_HISTORY: 30,
    DIM_MIN: 16,
    DIM_MAX: 8192,

    FORMATS: {
      png:  { mime: "image/png",    ext: "png",  label: "PNG",  lossy: false, alpha: true },
      jpg:  { mime: "image/jpeg",   ext: "jpg",  label: "JPG",  lossy: true,  alpha: false },
      jpeg: { mime: "image/jpeg",   ext: "jpeg", label: "JPEG", lossy: true,  alpha: false },
      webp: { mime: "image/webp",   ext: "webp", label: "WEBP", lossy: true,  alpha: true },
      bmp:  { mime: "image/bmp",    ext: "bmp",  label: "BMP",  lossy: false, alpha: false, custom: "bmp" },
      ico:  { mime: "image/x-icon", ext: "ico",  label: "ICO",  lossy: false, alpha: true,  custom: "ico" },
      avif: { mime: "image/avif",   ext: "avif", label: "AVIF", lossy: true,  alpha: true }
    },

    RES_PRESETS: [
      { label: "华为 1080×1920", w: 1080, h: 1920 },
      { label: "2K 1440×2560",  w: 1440, h: 2560 },
      { label: "4K 2160×3840",  w: 2160, h: 3840 },
      { label: "iPhone 1290×2796", w: 1290, h: 2796 },
      { label: "iPad 2048×2732",   w: 2048, h: 2732 },
      { label: "横屏 1920×1080",   w: 1920, h: 1080 },
      { label: "正方 1080×1080",   w: 1080, h: 1080 },
      { label: "小红书 1242×1660", w: 1242, h: 1660 },
      { label: "公众号 900×383",   w: 900,  h: 383 }
    ],

    RATIO_PRESETS: ["free", "orig", "9:16", "16:9", "3:4", "4:3", "1:1", "4:5", "2:3", "3:2", "21:9"],

    SIZE_LIMIT_PRESETS: [
      { label: "不限",   val: 0,   unit: "KB" },
      { label: "200 KB", val: 200, unit: "KB" },
      { label: "500 KB", val: 500, unit: "KB" },
      { label: "1 MB",   val: 1,   unit: "MB" },
      { label: "2 MB",   val: 2,   unit: "MB" },
      { label: "5 MB",   val: 5,   unit: "MB" },
      { label: "10 MB",  val: 10,  unit: "MB" }
    ],

    BG_SWATCHES: [
      { color: "#F4F5F7", title: "极简灰白 #F4F5F7" },
      { color: "#FFFFFF", title: "纯白 #FFFFFF" },
      { color: "#0E1014", title: "深炭 #0E1014" },
      { color: "#1E293B", title: "墨蓝 #1E293B" }
    ],

    createDefaultSettings: function (origW, origH) {
      return {
        width: 1080,
        height: 1920,
        lockAspect: false,
        ratioMode: "9:16",
        ratioW: 9,
        ratioH: 16,

        fmtKey: "png",
        pngQuantize: false,
        sizeLimitVal: 0,
        sizeLimitUnit: "KB",
        quality: 92,
        autoCompress: true,

        fitMode: "contain",
        zoom: 100,
        panX: 0,
        panY: 0,
        rotate: 0,
        flipH: false,
        flipV: false,

        crop: {
          x: 0,
          y: 0,
          w: origW || 1080,
          h: origH || 1920
        },
        cropLockRatio: false,

        transparentBg: false,
        bgColor: "#F4F5F7",
        padding: 6,
        radius: 28,
        shadow: true,

        posterEnabled: false,
        posterTitle: "",
        posterSubtitle: ""
      };
    }
  };

  Studio.Constants = Constants;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Constants;
  }
})(typeof window !== "undefined" ? window : globalThis);
