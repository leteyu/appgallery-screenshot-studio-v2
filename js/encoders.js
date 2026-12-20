(function (root) {
  "use strict";

  var Studio = (root.Studio = root.Studio || {});
  var C = Studio.Constants || (typeof require === "function" ? require("./constants.js") : {});
  var U = Studio.Utils || (typeof require === "function" ? require("./utils.js") : {});

  var CRC32_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var crc = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) {
      crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function getDosDateTime(date) {
    var d = date || new Date();
    var year = Math.max(1980, d.getFullYear()) - 1980;
    var dosTime = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5) | ((d.getSeconds() >> 1) & 0x1f);
    var dosDate = ((year & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5) | (d.getDate() & 0x1f);
    return { dosTime: dosTime, dosDate: dosDate };
  }

  function buildZip(files) {
    var encoder = new TextEncoder();
    var now = getDosDateTime(new Date());
    var localParts = [];
    var centralParts = [];
    var offset = 0;
    var centralSize = 0;

    for (var i = 0; i < files.length; i++) {
      var file = files[i];
      var nameBytes = encoder.encode(file.name);
      var data = file.data instanceof Uint8Array ? file.data : new Uint8Array(file.data);
      var crc = crc32(data);
      var size = data.length;

      var localHeader = new Uint8Array(30 + nameBytes.length);
      var lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, now.dosTime, true);
      lv.setUint16(12, now.dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, data);

      var centralHeader = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, now.dosTime, true);
      cv.setUint16(14, now.dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + data.length;
      centralSize += centralHeader.length;
    }

    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    var totalLength = offset + centralSize + eocd.length;
    var out = new Uint8Array(totalLength);
    var cursor = 0;
    for (var p = 0; p < localParts.length; p++) {
      out.set(localParts[p], cursor);
      cursor += localParts[p].length;
    }
    for (var c = 0; c < centralParts.length; c++) {
      out.set(centralParts[c], cursor);
      cursor += centralParts[c].length;
    }
    out.set(eocd, cursor);
    return out;
  }

  function encodeBmp(imageData) {
    var width = imageData.width;
    var height = imageData.height;
    var rgba = imageData.data;
    var rowStride = Math.ceil((width * 3) / 4) * 4;
    var pixelSize = rowStride * height;
    var fileSize = 54 + pixelSize;
    var buf = new Uint8Array(fileSize);
    var view = new DataView(buf.buffer);

    buf[0] = 0x42;
    buf[1] = 0x4d;
    view.setUint32(2, fileSize, true);
    view.setUint32(6, 0, true);
    view.setUint32(10, 54, true);

    view.setUint32(14, 40, true);
    view.setInt32(18, width, true);
    view.setInt32(22, height, true);
    view.setUint16(26, 1, true);
    view.setUint16(28, 24, true);
    view.setUint32(30, 0, true);
    view.setUint32(34, pixelSize, true);
    view.setInt32(38, 2835, true);
    view.setInt32(42, 2835, true);
    view.setUint32(46, 0, true);
    view.setUint32(50, 0, true);

    for (var y = 0; y < height; y++) {
      var srcY = height - 1 - y;
      var dstRow = 54 + y * rowStride;
      for (var x = 0; x < width; x++) {
        var si = (srcY * width + x) * 4;
        var a = rgba[si + 3] / 255;
        var r = Math.round(rgba[si] * a + 255 * (1 - a));
        var g = Math.round(rgba[si + 1] * a + 255 * (1 - a));
        var b = Math.round(rgba[si + 2] * a + 255 * (1 - a));
        var di = dstRow + x * 3;
        buf[di] = b;
        buf[di + 1] = g;
        buf[di + 2] = r;
      }
    }
    return buf;
  }

  function encodeIco(pngBytes, width, height) {
    var payload = pngBytes instanceof Uint8Array ? pngBytes : new Uint8Array(pngBytes);
    var out = new Uint8Array(22 + payload.length);
    var view = new DataView(out.buffer);

    view.setUint16(0, 0, true);
    view.setUint16(2, 1, true);
    view.setUint16(4, 1, true);

    out[6] = width >= 256 ? 0 : Math.max(1, width & 0xff);
    out[7] = height >= 256 ? 0 : Math.max(1, height & 0xff);
    out[8] = 0;
    out[9] = 0;
    view.setUint16(10, 1, true);
    view.setUint16(12, 32, true);
    view.setUint32(14, payload.length, true);
    view.setUint32(18, 22, true);

    out.set(payload, 22);
    return out;
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) {
          reject(new Error("Canvas toBlob returned null"));
          return;
        }
        resolve(blob);
      }, mime, quality);
    });
  }

  var icoCanvas = typeof document !== "undefined" ? document.createElement("canvas") : null;

  async function encodeCanvasToFormat(canvas, settings) {
    var fmtKey = settings.fmtKey;
    var fmt = C.FORMATS[fmtKey];
    var maxBytes = U.getMaxBytes(settings);

    if (fmt.custom === "bmp") {
      var ctx = canvas.getContext("2d");
      var imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      var bmpBytes = encodeBmp(imgData);
      var bmpBlob = new Blob([bmpBytes], { type: "image/bmp" });
      return {
        blob: bmpBlob,
        quality: null,
        compliant: maxBytes <= 0 || bmpBlob.size <= maxBytes,
        fallbackUsed: false
      };
    }

    if (fmt.custom === "ico") {
      var targetCanvas = canvas;
      var icoW = canvas.width;
      var icoH = canvas.height;
      if ((icoW > 256 || icoH > 256) && icoCanvas) {
        var s = Math.min(256 / icoW, 256 / icoH);
        icoW = Math.max(1, Math.round(icoW * s));
        icoH = Math.max(1, Math.round(icoH * s));
        icoCanvas.width = icoW;
        icoCanvas.height = icoH;
        var ictx = icoCanvas.getContext("2d");
        ictx.imageSmoothingEnabled = true;
        ictx.imageSmoothingQuality = "high";
        ictx.clearRect(0, 0, icoW, icoH);
        ictx.drawImage(canvas, 0, 0, icoW, icoH);
        targetCanvas = icoCanvas;
      }
      var pngForIco = await canvasToBlob(targetCanvas, "image/png");
      var pngBuf = await pngForIco.arrayBuffer();
      var icoBytes = encodeIco(new Uint8Array(pngBuf), icoW, icoH);
      var icoBlob = new Blob([icoBytes], { type: "image/x-icon" });
      return {
        blob: icoBlob,
        quality: null,
        compliant: maxBytes <= 0 || icoBlob.size <= maxBytes,
        fallbackUsed: false
      };
    }

    if (!fmt.lossy) {
      var pngBlob = await canvasToBlob(canvas, fmt.mime);
      return {
        blob: pngBlob,
        quality: null,
        compliant: maxBytes <= 0 || pngBlob.size <= maxBytes,
        fallbackUsed: false
      };
    }

    var startQ = U.clamp((settings.quality || 92) / 100, 0.01, 1);
    var initialBlob = await canvasToBlob(canvas, fmt.mime, startQ);
    var fallbackUsed = Boolean(initialBlob.type && initialBlob.type !== fmt.mime);

    if (fallbackUsed || maxBytes <= 0 || !settings.autoCompress || initialBlob.size <= maxBytes) {
      return {
        blob: initialBlob,
        quality: startQ,
        compliant: maxBytes <= 0 || initialBlob.size <= maxBytes,
        fallbackUsed: fallbackUsed
      };
    }

    var low = 0.05;
    var high = startQ;
    var bestBlob = null;
    var bestQ = null;

    for (var step = 0; step < 9; step++) {
      var mid = (low + high) / 2;
      var candidate = await canvasToBlob(canvas, fmt.mime, mid);
      if (candidate.size <= maxBytes) {
        bestBlob = candidate;
        bestQ = mid;
        low = mid;
      } else {
        high = mid;
      }
    }

    if (bestBlob) {
      return {
        blob: bestBlob,
        quality: bestQ,
        compliant: true,
        fallbackUsed: false
      };
    }

    var minBlob = await canvasToBlob(canvas, fmt.mime, 0.05);
    return {
      blob: minBlob,
      quality: 0.05,
      compliant: minBlob.size <= maxBytes,
      fallbackUsed: false
    };
  }

  var Encoders = {
    crc32: crc32,
    buildZip: buildZip,
    encodeBmp: encodeBmp,
    encodeIco: encodeIco,
    canvasToBlob: canvasToBlob,
    encodeCanvasToFormat: encodeCanvasToFormat
  };

  Studio.Encoders = Encoders;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Encoders;
  }
})(typeof window !== "undefined" ? window : globalThis);
