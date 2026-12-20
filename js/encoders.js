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


  /* =========================================================
   * Pure-JS PNG-8 Palette Quantization Encoder (Median-Cut)
   * Zero dependencies, supports transparency (tRNS) & dithering.
   * ========================================================= */
  var PNG8_COLOR_STEPS = [256, 192, 128, 96, 64, 48, 32, 24, 16];

  function qualityToPng8Colors(qualityPct) {
    var q = U.clamp(Number(qualityPct) || 92, 10, 100);
    return U.clamp(Math.round(16 + ((q - 10) / 90) * 240), 16, 256);
  }

  function adler32(bytes) {
    var s1 = 1;
    var s2 = 0;
    var MOD = 65521;
    for (var i = 0; i < bytes.length; i++) {
      s1 = (s1 + bytes[i]) % MOD;
      s2 = (s2 + s1) % MOD;
    }
    return ((s2 << 16) | s1) >>> 0;
  }

  function zlibStoreFallback(raw) {
    var maxBlock = 65535;
    var numBlocks = Math.max(1, Math.ceil(raw.length / maxBlock));
    var out = new Uint8Array(2 + raw.length + numBlocks * 5 + 4);
    out[0] = 0x78;
    out[1] = 0x01;
    var pos = 2;
    var offset = 0;
    for (var b = 0; b < numBlocks; b++) {
      var len = Math.min(maxBlock, raw.length - offset);
      var isFinal = b === numBlocks - 1 ? 1 : 0;
      out[pos++] = isFinal;
      out[pos++] = len & 0xff;
      out[pos++] = (len >>> 8) & 0xff;
      var nlen = (~len) & 0xffff;
      out[pos++] = nlen & 0xff;
      out[pos++] = (nlen >>> 8) & 0xff;
      out.set(raw.subarray(offset, offset + len), pos);
      pos += len;
      offset += len;
    }
    var adler = adler32(raw);
    out[pos++] = (adler >>> 24) & 0xff;
    out[pos++] = (adler >>> 16) & 0xff;
    out[pos++] = (adler >>> 8) & 0xff;
    out[pos++] = adler & 0xff;
    return out;
  }

  async function deflateZlib(raw) {
    if (typeof CompressionStream !== "undefined") {
      try {
        var cs = new CompressionStream("deflate");
        var writer = cs.writable.getWriter();
        writer.write(raw);
        writer.close();
        var reader = cs.readable.getReader();
        var chunks = [];
        var total = 0;
        while (true) {
          var step = await reader.read();
          if (step.done) break;
          chunks.push(step.value);
          total += step.value.length;
        }
        var out = new Uint8Array(total);
        var off = 0;
        for (var i = 0; i < chunks.length; i++) {
          out.set(chunks[i], off);
          off += chunks[i].length;
        }
        return out;
      } catch (e) {
        return zlibStoreFallback(raw);
      }
    }
    return zlibStoreFallback(raw);
  }

  function makePngChunk(typeStr, data) {
    var len = data.length;
    var chunk = new Uint8Array(12 + len);
    var dv = new DataView(chunk.buffer);
    dv.setUint32(0, len, false);
    chunk[4] = typeStr.charCodeAt(0);
    chunk[5] = typeStr.charCodeAt(1);
    chunk[6] = typeStr.charCodeAt(2);
    chunk[7] = typeStr.charCodeAt(3);
    if (len > 0) chunk.set(data, 8);
    var c = crc32(chunk.subarray(4, 8 + len));
    dv.setUint32(8 + len, c, false);
    return chunk;
  }

  function buildMedianCutPalette(rgba, maxColors) {
    var targetColors = U.clamp(Math.round(maxColors || 256), 2, 256);
    var pixelCount = rgba.length >>> 2;
    var hasSemiAlpha = false;
    var hasFullTrans = false;

    for (var i = 3; i < rgba.length; i += 4) {
      var a = rgba[i];
      if (a < 16) hasFullTrans = true;
      else if (a < 250) hasSemiAlpha = true;
    }

    var buckets = [];
    if (!hasSemiAlpha) {
      // Fast 5-bit RGB histogram (32,768 slots)
      var counts = new Uint32Array(32768);
      var rSums = new Float64Array(32768);
      var gSums = new Float64Array(32768);
      var bSums = new Float64Array(32768);
      for (var p = 0; p < rgba.length; p += 4) {
        if (rgba[p + 3] < 16) continue;
        var r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
        var key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
        counts[key]++;
        rSums[key] += r;
        gSums[key] += g;
        bSums[key] += b;
      }
      for (var k = 0; k < 32768; k++) {
        if (counts[k] > 0) {
          var cnt = counts[k];
          buckets.push({
            r: rSums[k] / cnt,
            g: gSums[k] / cnt,
            b: bSums[k] / cnt,
            a: 255,
            count: cnt
          });
        }
      }
    } else {
      // 4-bit RGBA histogram (65,536 slots) for images with semi-transparency
      var countsA = new Uint32Array(65536);
      var rSumsA = new Float64Array(65536);
      var gSumsA = new Float64Array(65536);
      var bSumsA = new Float64Array(65536);
      var aSumsA = new Float64Array(65536);
      for (var p2 = 0; p2 < rgba.length; p2 += 4) {
        var a2 = rgba[p2 + 3];
        if (a2 < 16) continue;
        var r2 = rgba[p2], g2 = rgba[p2 + 1], b2 = rgba[p2 + 2];
        var key2 = ((r2 >> 4) << 12) | ((g2 >> 4) << 8) | ((b2 >> 4) << 4) | (a2 >> 4);
        countsA[key2]++;
        rSumsA[key2] += r2;
        gSumsA[key2] += g2;
        bSumsA[key2] += b2;
        aSumsA[key2] += a2;
      }
      for (var k2 = 0; k2 < 65536; k2++) {
        if (countsA[k2] > 0) {
          var cnt2 = countsA[k2];
          buckets.push({
            r: rSumsA[k2] / cnt2,
            g: gSumsA[k2] / cnt2,
            b: bSumsA[k2] / cnt2,
            a: aSumsA[k2] / cnt2,
            count: cnt2
          });
        }
      }
    }

    var palette = [];
    if (hasFullTrans) {
      palette.push([0, 0, 0, 0]);
    }
    var budget = targetColors - palette.length;

    if (buckets.length === 0) {
      if (palette.length === 0) palette.push([0, 0, 0, 255]);
      return { palette: palette, hasAlpha: hasFullTrans || hasSemiAlpha };
    }

    function computeBoxStats(list) {
      var rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0, aMin = 255, aMax = 0;
      var total = 0;
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        if (item.r < rMin) rMin = item.r;
        if (item.r > rMax) rMax = item.r;
        if (item.g < gMin) gMin = item.g;
        if (item.g > gMax) gMax = item.g;
        if (item.b < bMin) bMin = item.b;
        if (item.b > bMax) bMax = item.b;
        if (item.a < aMin) aMin = item.a;
        if (item.a > aMax) aMax = item.a;
        total += item.count;
      }
      var dr = rMax - rMin, dg = gMax - gMin, db = bMax - bMin, da = aMax - aMin;
      var ch = "r", range = dr;
      if (dg > range) { ch = "g"; range = dg; }
      if (db > range) { ch = "b"; range = db; }
      if (da > range) { ch = "a"; range = da; }
      return { list: list, total: total, ch: ch, range: range, score: range * Math.sqrt(total) };
    }

    var boxes = [computeBoxStats(buckets)];
    while (boxes.length < budget) {
      var bestIdx = -1;
      var bestScore = 0;
      for (var bi = 0; bi < boxes.length; bi++) {
        if (boxes[bi].list.length > 1 && boxes[bi].score > bestScore) {
          bestScore = boxes[bi].score;
          bestIdx = bi;
        }
      }
      if (bestIdx === -1) break;
      var box = boxes[bestIdx];
      var ch = box.ch;
      box.list.sort(function (x, y) { return x[ch] - y[ch]; });
      var half = box.total / 2;
      var acc = 0;
      var splitAt = 1;
      for (var si = 0; si < box.list.length - 1; si++) {
        acc += box.list[si].count;
        if (acc >= half) {
          splitAt = Math.max(1, si + 1);
          break;
        }
      }
      var left = box.list.slice(0, splitAt);
      var right = box.list.slice(splitAt);
      boxes.splice(bestIdx, 1, computeBoxStats(left), computeBoxStats(right));
    }

    for (var m = 0; m < boxes.length; m++) {
      var lst = boxes[m].list;
      var rs = 0, gs = 0, bs = 0, as = 0, tot = 0;
      for (var j = 0; j < lst.length; j++) {
        var c = lst[j].count;
        rs += lst[j].r * c;
        gs += lst[j].g * c;
        bs += lst[j].b * c;
        as += lst[j].a * c;
        tot += c;
      }
      palette.push([
        Math.round(rs / tot),
        Math.round(gs / tot),
        Math.round(bs / tot),
        Math.round(as / tot)
      ]);
    }

    return { palette: palette, hasAlpha: hasFullTrans || hasSemiAlpha };
  }

  async function encodePng8FromImageData(imageData, maxColors, dither) {
    var width = imageData.width;
    var height = imageData.height;
    var rgba = imageData.data;
    var useDither = dither !== false;

    var q = buildMedianCutPalette(rgba, maxColors || 256);
    var palette = q.palette;
    var palLen = palette.length;
    var hasAlpha = q.hasAlpha;
    var hasZeroTrans = hasAlpha && palette[0][3] === 0;
    var startIdx = hasZeroTrans ? 1 : 0;

    // Fast nearest-palette lookup with 5-bit RGB (opaque) or 4-bit RGBA (alpha) cache
    var lutSize = hasAlpha ? 65536 : 32768;
    var lut = new Int16Array(lutSize);
    lut.fill(-1);

    function findNearest(r, g, b, a) {
      if (hasZeroTrans && a < 16) return 0;
      var key = hasAlpha
        ? (((r >> 4) << 12) | ((g >> 4) << 8) | ((b >> 4) << 4) | (a >> 4))
        : (((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3));
      var cached = lut[key];
      if (cached !== -1) return cached;

      var bestI = startIdx;
      var bestD = 1e12;
      for (var i = startIdx; i < palLen; i++) {
        var pe = palette[i];
        var dr = r - pe[0];
        var dg = g - pe[1];
        var db = b - pe[2];
        var da = hasAlpha ? (a - pe[3]) : 0;
        var dist = dr * dr * 2 + dg * dg * 4 + db * db + da * da * 2;
        if (dist < bestD) {
          bestD = dist;
          bestI = i;
          if (dist === 0) break;
        }
      }
      lut[key] = bestI;
      return bestI;
    }

    // Build filtered scanlines (filter 0 + indexed pixels)
    var rowBytes = 1 + width;
    var raw = new Uint8Array(height * rowBytes);

    if (!useDither) {
      for (var y = 0; y < height; y++) {
        var rowOff = y * rowBytes;
        raw[rowOff] = 0;
        var srcRow = y * width * 4;
        for (var x = 0; x < width; x++) {
          var si = srcRow + x * 4;
          raw[rowOff + 1 + x] = findNearest(rgba[si], rgba[si + 1], rgba[si + 2], rgba[si + 3]);
        }
      }
    } else {
      // Light Floyd-Steinberg error diffusion (2-row rolling Int16 error buffer, zero GC)
      var curErr = new Int16Array((width + 2) * 3);
      var nxtErr = new Int16Array((width + 2) * 3);
      for (var y2 = 0; y2 < height; y2++) {
        var rowOff2 = y2 * rowBytes;
        raw[rowOff2] = 0;
        var srcRow2 = y2 * width * 4;
        nxtErr.fill(0);
        for (var x2 = 0; x2 < width; x2++) {
          var si2 = srcRow2 + x2 * 4;
          var aVal = rgba[si2 + 3];
          if (hasZeroTrans && aVal < 16) {
            raw[rowOff2 + 1 + x2] = 0;
            continue;
          }
          var ei = (x2 + 1) * 3;
          var rVal = U.clamp(rgba[si2] + curErr[ei], 0, 255);
          var gVal = U.clamp(rgba[si2 + 1] + curErr[ei + 1], 0, 255);
          var bVal = U.clamp(rgba[si2 + 2] + curErr[ei + 2], 0, 255);

          var idx = findNearest(rVal, gVal, bVal, aVal);
          raw[rowOff2 + 1 + x2] = idx;

          var pe2 = palette[idx];
          var er = U.clamp(rVal - pe2[0], -36, 36);
          var eg = U.clamp(gVal - pe2[1], -36, 36);
          var eb = U.clamp(bVal - pe2[2], -36, 36);

          // 7/16 right, 3/16 down-left, 5/16 down, 1/16 down-right
          var eiR = ei + 3;
          curErr[eiR]     += (er * 7) >> 4;
          curErr[eiR + 1] += (eg * 7) >> 4;
          curErr[eiR + 2] += (eb * 7) >> 4;

          var eiDL = ei - 3;
          nxtErr[eiDL]     += (er * 3) >> 4;
          nxtErr[eiDL + 1] += (eg * 3) >> 4;
          nxtErr[eiDL + 2] += (eb * 3) >> 4;

          nxtErr[ei]     += (er * 5) >> 4;
          nxtErr[ei + 1] += (eg * 5) >> 4;
          nxtErr[ei + 2] += (eb * 5) >> 4;

          nxtErr[eiR]     += er >> 4;
          nxtErr[eiR + 1] += eg >> 4;
          nxtErr[eiR + 2] += eb >> 4;
        }
        var tmp = curErr;
        curErr = nxtErr;
        nxtErr = tmp;
      }
    }

    var idatData = await deflateZlib(raw);

    // Assemble PNG chunks
    var sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

    var ihdrData = new Uint8Array(13);
    var ihdrView = new DataView(ihdrData.buffer);
    ihdrView.setUint32(0, width, false);
    ihdrView.setUint32(4, height, false);
    ihdrData[8] = 8; // bit depth
    ihdrData[9] = 3; // indexed color (PNG-8)
    ihdrData[10] = 0;
    ihdrData[11] = 0;
    ihdrData[12] = 0;
    var ihdr = makePngChunk("IHDR", ihdrData);

    var plteData = new Uint8Array(palLen * 3);
    for (var pi = 0; pi < palLen; pi++) {
      plteData[pi * 3] = palette[pi][0];
      plteData[pi * 3 + 1] = palette[pi][1];
      plteData[pi * 3 + 2] = palette[pi][2];
    }
    var plte = makePngChunk("PLTE", plteData);

    var trns = null;
    if (hasAlpha) {
      var trnsData = new Uint8Array(palLen);
      for (var ti = 0; ti < palLen; ti++) {
        trnsData[ti] = palette[ti][3];
      }
      trns = makePngChunk("tRNS", trnsData);
    }

    var idat = makePngChunk("IDAT", idatData);
    var iend = makePngChunk("IEND", new Uint8Array(0));

    var parts = trns ? [sig, ihdr, plte, trns, idat, iend] : [sig, ihdr, plte, idat, iend];
    var totalBytes = 0;
    for (var pt = 0; pt < parts.length; pt++) totalBytes += parts[pt].length;
    var pngOut = new Uint8Array(totalBytes);
    var cursor = 0;
    for (var pt2 = 0; pt2 < parts.length; pt2++) {
      pngOut.set(parts[pt2], cursor);
      cursor += parts[pt2].length;
    }
    return { bytes: pngOut, colors: palLen };
  }

  async function encodePng8(canvas, maxColors, dither) {
    var ctx = canvas.getContext("2d");
    var imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    var res = await encodePng8FromImageData(imgData, maxColors, dither);
    return new Blob([res.bytes], { type: "image/png" });
  }

  async function encodePng8WithLimit(imageData, settings) {
    var maxBytes = U.getMaxBytes(settings);
    var targetColors = qualityToPng8Colors(settings.quality);
    var res = await encodePng8FromImageData(imageData, targetColors, true);
    var blob = new Blob([res.bytes], { type: "image/png" });
    var actualColors = res.colors;

    if (maxBytes > 0 && settings.autoCompress && blob.size > maxBytes) {
      for (var i = 0; i < PNG8_COLOR_STEPS.length; i++) {
        var stepColors = PNG8_COLOR_STEPS[i];
        if (stepColors >= targetColors) continue;
        var nextRes = await encodePng8FromImageData(imageData, stepColors, true);
        var nextBlob = new Blob([nextRes.bytes], { type: "image/png" });
        blob = nextBlob;
        actualColors = nextRes.colors;
        if (blob.size <= maxBytes) break;
      }
    }

    return {
      blob: blob,
      quality: null,
      actualColors: actualColors,
      compliant: maxBytes <= 0 || blob.size <= maxBytes,
      fallbackUsed: false
    };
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
      if (fmtKey === "png" && settings.pngQuantize) {
        var pCtx = canvas.getContext("2d");
        var pImgData = pCtx.getImageData(0, 0, canvas.width, canvas.height);
        return await encodePng8WithLimit(pImgData, settings);
      }
      var pngBlob = await canvasToBlob(canvas, fmt.mime);
      return {
        blob: pngBlob,
        quality: null,
        actualColors: null,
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
    encodePng8: encodePng8,
    encodePng8FromImageData: encodePng8FromImageData,
    encodePng8WithLimit: encodePng8WithLimit,
    qualityToPng8Colors: qualityToPng8Colors,
    PNG8_COLOR_STEPS: PNG8_COLOR_STEPS,
    canvasToBlob: canvasToBlob,
    encodeCanvasToFormat: encodeCanvasToFormat
  };

  Studio.Encoders = Encoders;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Encoders;
  }
})(typeof window !== "undefined" ? window : globalThis);
