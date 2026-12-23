import { wall, level, clamp, round } from "./model.js";
// Cluster consecutive long ink runs. Inputs are a 0/1 ink mask and raster dimensions.
export function detect(mask, W, H, scale, minPct = 7) {
  const walls = [];
  for (let flip of [false, true]) {
    let A = flip ? H : W,
      B = flip ? W : H,
      min = Math.max(12, Math.round((Math.min(A, B) * minPct) / 100)),
      groups = [];
    for (let b = 0; b < B; b++) {
      let i = 0;
      while (i < A) {
        const ink = (j) => (flip ? mask[j * W + b] : mask[b * W + j]);
        while (i < A && !ink(i)) i++;
        let start = i,
          end = i;
        while (i < A && (ink(i) || i - end <= 1)) {
          if (ink(i)) end = i + 1;
          i++;
        }
        if (end - start < min) continue;
        let match = groups.findLast(
          (g) =>
            g.last === b - 1 &&
            Math.min(end, g.e) - Math.max(start, g.s) >
              0.68 * Math.max(end - start, g.e - g.s),
        );
        if (match) {
          match.last = b;
          match.s = (start + match.s) * 0.5;
          match.e = (end + match.e) * 0.5;
        } else groups.push({ start: b, last: b, s: start, e: end });
      }
    }
    let accepted = [];
    for (let g of groups.sort((a, b) => b.e - b.s - (a.e - a.s))) {
      let c = (g.start + g.last + 1) / 2,
        t = g.last - g.start + 1;
      if (t > min * 0.8) continue;
      let parallel = accepted.find(
        (h) =>
          Math.abs(h.c - c) < Math.min(A, B) * 0.016 &&
          Math.min(g.e, h.e) - Math.max(g.s, h.s) > 0.79 * (h.e - h.s),
      );
      if (parallel) {
        parallel.t = Math.max(parallel.t, Math.abs(parallel.c - c) + t);
        parallel.c = (parallel.c + c) * 0.5;
        continue;
      }
      accepted.push({ ...g, c, t });
    }
    for (let { s, e, c, t } of accepted) {
      let thick = clamp(t * scale, 0.28, 1.5);
      if ((e - s) * scale > 0.16)
        walls.push(
          wall(
            ...(flip ? [c, s, c, e] : [s, c, e, c]).map((x) =>
              round(x * scale),
            ),
            round(thick),
          ),
        );
    }
  }
  return walls
    .sort(
      (a, b) =>
        Math.hypot(b.x2 - b.x, b.y2 - b.y) - Math.hypot(a.x2 - a.x, a.y2 - a.y),
    )
    .slice(0, 450);
}
export function readDXF(text, units) {
  const lines = text.trim().split(/\r?\n/),
    segs = [];
  let group = [],
    inside = false;
  function flush() {
    let tag = group[0]?.[1],
      get = (c) => group.find(([k]) => k === c)?.[1];
    if (tag === "SECTION") inside = get(2) === "ENTITIES";
    if (!inside) return;
    if (tag === "LINE") segs.push([+get(10), +get(20), +get(11), +get(21)]);
    if (tag === "LWPOLYLINE") {
      const X = group.filter(([k]) => k === 10),
        Y = group.filter(([k]) => k === 20);
      for (let j = 1; j < X.length + (+get(70) & 1); j++) {
        let k = j % X.length;
        segs.push([+X[j - 1][1], +Y[j - 1][1], +X[k][1], +Y[k][1]]);
      }
    }
  }
  for (let i = 0; i + 1 < lines.length; i += 2) {
    if (+lines[i] === 0) {
      flush();
      group = [];
    }
    group.push([+lines[i], lines[i + 1].trim()]);
  }
  flush();
  if (
    !segs.length ||
    segs.length > 1200 ||
    segs.flat().some((n) => !isFinite(n))
  )
    throw Error(
      "Use ASCII DXF with up to 1,200 wall lines or lightweight polylines.",
    );
  const X = segs.flatMap(([a, b, c]) => [a, c]),
    Y = segs.flatMap(([a, b, c, d]) => [b, d]);
  let x = Math.min(...X),
    y = Math.max(...Y),
    f = level(
      "Ground floor",
      (Math.max(...X) - x) * units,
      (y - Math.min(...Y)) * units,
    );
  if (Math.max(f.w, f.d) > 1000 || Math.min(f.w, f.d) < 1)
    throw Error("Check DXF units. Each side must span 1–1,000 ft.");
  f.walls = segs
    .map(([a, b, c, d]) =>
      wall((a - x) * units, (y - b) * units, (c - x) * units, (y - d) * units),
    )
    .filter((w) => Math.hypot(w.x2 - w.x, w.y2 - w.y) > 0.15);
  return f;
}
export async function raster(file, page = 1) {
  let c = document.createElement("canvas"),
    ctx = c.getContext("2d"),
    pages = 1;
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist"),
      worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    pdf.GlobalWorkerOptions.workerSrc = worker.default;
    const doc = await pdf.getDocument({
      data: await file.arrayBuffer(),
      isEvalSupported: false,
    }).promise;
    pages = doc.numPages;
    const pg = await doc.getPage(page),
      v = pg.getViewport({ scale: 1 }),
      viewport = pg.getViewport({ scale: 1800 / Math.max(v.width, v.height) });
    c.width = viewport.width;
    c.height = viewport.height;
    await pg.render({ canvasContext: ctx, viewport }).promise;
    await doc.destroy();
  } else {
    const img = await createImageBitmap(file),
      factor = Math.min(1, 1800 / Math.max(img.width, img.height));
    c.width = img.width * factor;
    c.height = img.height * factor;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    img.close();
  }
  if (Math.min(c.width, c.height) < 32) throw Error("Use a larger plan image.");
  return { c, pages };
}
export function scan(c, width, threshold, min) {
  const ctx = c.getContext("2d"),
    data = ctx.getImageData(0, 0, c.width, c.height).data,
    mask = new Uint8Array(data.length / 4);
  for (let i = 0; i < mask.length; i++)
    mask[i] = (data[4 * i] + data[4 * i + 1] + data[4 * i + 2]) / 3 < threshold;
  return detect(mask, c.width, c.height, width / c.width, min);
}
export async function recognize(image, progress) {
  const { createWorker } = await import("tesseract.js");
  const base = location.origin + "/";
  const worker = await createWorker("eng", 1, {
    workerPath: base + "ocr/worker.min.js",
    corePath: base + "ocr/",
    langPath: base,
    gzip: false,
    logger: progress,
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: "11" });
    const { data } = await worker.recognize(
      image,
      {},
      { blocks: true, text: true },
    );
    return (data.blocks || [])
      .flatMap((b) => b.paragraphs.flatMap((p) => p.lines))
      .filter((l) => l.text.trim().length >= 2)
      .slice(0, 100)
      .map((l) => ({
        name: l.text.trim().slice(0, 80),
        x: (l.bbox.x0 + l.bbox.x1) / 2,
        y: (l.bbox.y0 + l.bbox.y1) / 2,
      }));
  } finally {
    await worker.terminate();
  }
}

// Return centroids inside closed regions on a bounded raster. Door and
// window spans are treated as boundaries between connected rooms.
export function regions(f) {
  const scale = 360 / Math.max(f.w, f.d),
    W = Math.ceil(f.w * scale) + 9,
    H = Math.ceil(f.d * scale) + 9;
  const mask = new Uint8Array(W * H),
    queue = new Int32Array(W * H);
  for (let a of f.walls) {
    const n = Math.ceil(Math.hypot(a.x2 - a.x, a.y2 - a.y) * scale * 2);
    let t = Math.min(14, Math.max(1, Math.round((a.thick * scale) / 2)));
    for (let j = 0; j <= n; j++) {
      let x = 4 + Math.round(scale * (a.x + ((a.x2 - a.x) * j) / n)),
        y = 4 + Math.round(scale * (a.y + ((a.y2 - a.y) * j) / n));
      if (x < 1 || y < 1 || x >= W || y >= H) continue;
      for (let k = Math.max(0, y - t); k <= Math.min(H - 1, y + t); k++)
        mask.fill(
          1,
          k * W + Math.max(0, x - t),
          k * W + Math.min(W, x + t + 1),
        );
    }
  }
  const out = [];
  for (let i = 0; i < mask.length; i++)
    if (!mask[i]) {
      let n = 1,
        x = 0,
        y = 0,
        border = false,
        x1 = W,
        y1 = H,
        x2 = 0,
        y2 = 0;
      queue[0] = i;
      mask[i] = 1;
      for (let j = 0; j < n; j++) {
        let a = queue[j],
          u = a % W,
          v = Math.floor(a / W);
        x += u;
        y += v;
        x1 = Math.min(x1, u);
        x2 = Math.max(x2, u);
        y1 = Math.min(y1, v);
        y2 = Math.max(y2, v);
        if (!u || !v || u === W - 1 || v === H - 1) {
          border = true;
          continue;
        }
        for (let b of [a - 1, a + 1, a - W, a + W])
          if (!mask[b]) {
            mask[b] = 1;
            queue[n++] = b;
          }
      }
      if (border || n < 15 * scale * scale || n < 24) continue;
      let best = Infinity,
        j0 = 0;
      for (let j = 0; j < n; j++) {
        let q = queue[j],
          d = ((q % W) - x / n) ** 2 + (Math.floor(q / W) - y / n) ** 2;
        if (d < best) {
          best = d;
          j0 = q;
        }
      }
      out.push({
        x: round(((j0 % W) - 4) / scale),
        y: round((Math.floor(j0 / W) - 4) / scale),
        area: round(n / scale / scale),
        w: (x2 - x1 + 1) / scale,
        d: (y2 - y1 + 1) / scale,
        rect: n / ((x2 - x1 + 1) * (y2 - y1 + 1)),
      });
    }
  return out.sort((a, b) => b.area - a.area).slice(0, 80);
}
