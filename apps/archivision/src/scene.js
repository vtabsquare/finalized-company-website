import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { length, spans, clamp } from "./model.js";
const tau = Math.PI * 2;
const rad = (a) => (a * Math.PI) / 180;
function rng(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function materialMap(name) {
  let c = document.createElement("canvas");
  c.width = c.height = 1024;
  const x = c.getContext("2d"),
    r = rng(52),
    stone = name === "Stone",
    step = stone ? 256 : 64;
  x.fillStyle = stone ? "#b7b4ae" : "#8f6848";
  x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 1024; i += step) {
    let start = stone ? 0 : -Math.floor(r() * 340);
    while (start < 1024) {
      let w = stone ? 256 : 250 + Math.floor(r() * 185);
      x.fillStyle = name === "Oak" ? "#dcb88e" : stone ? "#dfdedb" : "#92674c";
      x.fillRect(start, i, w - 1, step - 1);
      x.fillStyle = "rgba(255,255,255," + r() * 0.24 + ")";
      x.fillRect(start, i, w - 1, step - 1);
      for (let k = 0; k < (stone ? 1000 : 70); k++) {
        x.fillStyle = "rgba(60,35,15," + r() * 0.085 + ")";
        x.fillRect(
          start + r() * w * 0.86,
          i + r() * step,
          stone ? 2 : r() * w * 0.3,
          r() * 2,
        );
      }
      start += w;
    }
  }
  return c;
}
const put = (g, o, x = 0, y = 0, z = 0) => {
  g.add(o);
  o.position.set(x, y, z);
  return o;
};
const group = (g, ...pos) => put(g, new T.Group(), ...pos);
export function model(
  p,
  f,
  { walk = false, full = false, exporting = false } = {},
) {
  const root = new T.Group(),
    cache = new Map(),
    mats = new Map(),
    low = p.cut && !walk && !full,
    H = low ? Math.min(3.15, f.h) : f.h;
  function mat(color) {
    if (color.isMaterial) return color;
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.84 }));
    return mats.get(color);
  }
  function mesh(g, geo, col, x, y, z) {
    let m = put(g, new T.Mesh(geo, mat(col)), x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  function box(g, x, y, z, w, h, d, col, r = 0) {
    if (Math.min(w, h, d) < 0.001) return;
    const key = [w, h, d, r].join(",");
    if (!cache.has(key))
      cache.set(
        key,
        r
          ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2, h / 2, d / 2))
          : new T.BoxGeometry(w, h, d),
      );
    return mesh(g, cache.get(key), col, x, y, z);
  }
  function cyl(g, x, y, z, r, h, col, b = r) {
    return mesh(g, new T.CylinderGeometry(r, b, h, 24), col, x, y, z);
  }
  const timber = p.finish === "Walnut" ? "#694534" : "#b08055",
    white = "#fffdf7",
    black = "#34393a",
    cream = "#f6efde",
    dark = "#504436";
  function flooring(type, w, d) {
    const tex = new T.CanvasTexture(materialMap(type));
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(w / 11, d / 11);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    return new T.MeshStandardMaterial({ map: tex, roughness: 0.72 });
  }
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  let ctx = shadowCanvas.getContext("2d");
  for (let a = 0; a < 64; a++) {
    ctx.fillStyle = "rgba(40,24,12,.011)";
    ctx.fillRect(a / 2, a / 2, 128 - a, 128 - a);
  }
  const shade = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shadowCanvas),
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  function contact(g, x, z, w, d, h = 0.012) {
    if (exporting) return;
    const m = put(g, new T.Mesh(new T.PlaneGeometry(w, d), shade), x, h, z);
    m.rotation.x = -Math.PI / 2;
  }
  box(
    root,
    f.w / 2,
    -0.34,
    f.d / 2,
    f.w + 0.72,
    0.63,
    f.d + 0.72,
    "#e9e7df",
    0.07,
  );
  box(
    root,
    f.w / 2,
    -0.05,
    f.d / 2,
    f.w,
    0.1,
    f.d,
    flooring(p.finish, f.w, f.d),
  );
  if (
    p.name === "Palm Grove Villa" &&
    !f.image &&
    f.w === 38 &&
    f.d === 27 &&
    f.h > 4 &&
    f.rooms.some((a) => a.name === "Bath")
  )
    box(root, 16.75, 0.004, 6.5, 7.5, 0.014, 13, flooring("Stone", 7.5, 13));
  const glass = new T.MeshStandardMaterial({
    color: "#8fc1da",
    transparent: true,
    opacity: 0.45,
    roughness: 0.15,
  });
  for (let w of f.walls) {
    let g = group(root, w.x, 0, w.y),
      t = w.thick + (Math.abs(w.x2 - w.x) < 0.001 ? 0.001 : 0);
    g.rotation.y = -Math.atan2(w.y2 - w.y, w.x2 - w.x);
    g.userData = { wall: f.walls.indexOf(w) };
    for (let [a, b, type] of spans(w)) {
      let L = b - a,
        x = (a + b) / 2;
      function solid(bottom, top) {
        if (top <= bottom) return;
        let left = a === 0 ? t * 0.48 : 0,
          right = b === length(w) ? t * 0.48 : 0;
        box(
          g,
          x + (right - left) / 2,
          (top + bottom) / 2,
          0,
          L + left + right,
          top - bottom,
          t,
          p.paint,
        );
        if (bottom === 0) {
          box(g, x, 0.13, 0, L, 0.26, t + 0.05, "#d6d1c9");
          contact(g, x, 0, L + 1.4, t + 1.65);
        }
        if (low && top === H)
          box(
            g,
            x + (right - left) / 2,
            H + 0.042,
            0,
            L + left + right,
            0.084,
            t + 0.025,
            "#53585a",
          );
      }
      if (!type) solid(0, H);
      else if (type === "Window") {
        let sill = Math.min(H * 0.42, low ? 1.2 : 2.6),
          top = Math.min(H, 7.5);
        solid(0, sill);
        solid(top, H);
        box(g, x, sill, 0, L, 0.12, t + 0.22, "#e8ebe8");
        box(g, x, (sill + top) / 2, 0, L, top - sill, 0.054, glass);
        for (let j = 0; j <= Math.ceil(L / 3.2); j++)
          box(
            g,
            a + (j * L) / Math.ceil(L / 3.2),
            (sill + top) / 2,
            0,
            0.084,
            top - sill,
            0.14,
            black,
          );
        for (let y of [sill + 0.1, top]) box(g, x, y, 0, L, 0.09, 0.15, black);
      } else {
        const top = Math.min(7, H);
        solid(top, H);
        for (let i of [a, b])
          box(g, i, top / 2, 0, 0.12, top, t + 0.075, timber);
        if (!low) box(g, x, top, 0, L, 0.12, t + 0.08, timber);
        let door = group(g, a, 0, 0);
        door.rotation.y = 1.36;
        box(door, L / 2, top / 2, 0, L, 0.98 * top, 0.105, timber);
        if (!low) box(door, L - 0.26, 3, 0, 0.25, 0.1, 0.34, black);
      }
    }
  }
  const r = rng(23);
  function plant(g, y = 0, size = 1, col = "#547846") {
    let a = group(g, 0, y, 0);
    a.scale.setScalar(size);
    cyl(a, 0, 0.52, 0, 0.65, 1.04, cream, 0.46);
    cyl(a, 0, 1.05, 0, 0.56, 0.04, dark);
    for (let i = 0; i < 21; i++) {
      let b = group(a, 0, 0.95, 0);
      b.rotation.y = i * 2.4;
      let h = 1.1 + r() * 2;
      let leaf = mesh(
        b,
        new T.SphereGeometry(1, 8, 6),
        [col, "#38623d", "#678b41", "#40623f"][i % 4],
        0.6,
        h * 0.48,
        0,
      );
      leaf.scale.set(0.27, h * 0.58, 0.115);
      leaf.rotation.z = -0.38 - r() * 0.49;
    }
  }
  function furniture(a) {
    const { type, x, y, color: C, w, d, angle } = a;
    let g = group(root, x, 0, y);
    g.rotation.y = -rad(angle);
    g.userData = { item: f.items.indexOf(a) };
    let B = (...v) => box(g, ...v),
      Y = (...v) => cyl(g, ...v);
    if (type !== "Rug") contact(g, 0, 0, w * 1.35 + 0.5, d * 1.35 + 0.5, 0.079);
    function legs(top, h = 0.16, col = dark) {
      for (let i of [-1, 1])
        for (let j of [-1, 1])
          B((w / 2 - 0.24) * i, top / 2, (d / 2 - 0.24) * j, h, top, h, col);
    }
    if (type === "Plant") {
      plant(g, 0, w / 1.6, C);
    }
    if (type === "Lamp") {
      Y(0, 0.1, 0, 0.56, 0.2, black);
      Y(0, 2.45, 0, 0.053, 4.9, "#ad8754");
      Y(0, 4.9, 0, 0.54, 1, cream, 0.78);
    }
    if (type === "Rug") {
      B(0, 0.031, 0, w, 0.06, d, C, 0.03);
      for (let j of [-1, 1])
        for (let t of [0.19, 0.32])
          B(j * (w / 2 - t), 0.064, 0, 0.035, 0.005, d - 0.1, "#b7a289");
    }
    if (type === "Sofa" || type === "Chair" || type === "Bench") {
      let sofa = type === "Sofa",
        chair = type === "Chair",
        n = sofa ? 3 : 1;
      legs(0.75);
      B(0, 0.83, 0, w, 0.68, d, C, 0.15);
      if (type !== "Bench") {
        B(0, 1.76, -d * 0.41, w, 1.68, d * 0.21, chair ? C : "#d1c3ad", 0.14);
        if (sofa)
          for (let i of [-1, 1])
            B(i * (w / 2 - 0.27), 1.46, 0, 0.56, 1.31, d, C, 0.18);
        for (let i = 0; i < n; i++) {
          let x = ((i - (n - 1) / 2) * (w - (sofa ? 1 : 0))) / n;
          B(
            x,
            1.34,
            0.18,
            (w - (sofa ? 1 : 0)) / n - 0.05,
            0.49,
            d * 0.8,
            C,
            0.2,
          );
          if (sofa)
            B(
              x,
              2.06,
              -0.79,
              (w - 1) / n - 0.05,
              1.32,
              0.66,
              C,
              0.2,
            ).rotation.x = -0.15;
        }
        if (sofa)
          for (let i of [-1, 1]) {
            let m = B(
              i * 2.18,
              1.98,
              -0.11,
              1.02,
              1.02,
              0.46,
              i === 1 ? "#ad5f3e" : "#858d74",
              0.21,
            );
            m.rotation.set(-0.35, i * -0.3, i * 0.22);
          }
      }
    }
    if (type === "Bed") {
      B(0, 0.56, 0, w, 1, d, timber, 0.12);
      B(0, 1.72, -d / 2, w + 0.18, 3.34, 0.29, "#996c4b", 0.09);
      B(0, 1.43, 0, w - 0.12, 0.86, d - 0.15, white, 0.21);
      B(0, 1.92, d * 0.13, w + 0.03, 0.38, d * 0.73, C, 0.17);
      B(0, 2.12, -d * 0.18, w + 0.06, 0.19, 0.82, cream, 0.09);
      B(0, 2.15, d * 0.32, w + 0.09, 0.13, 1.45, "#c69269", 0.05);
      for (let j of [-1, 1]) {
        B(j * w * 0.235, 2, -d * 0.35, w * 0.41, 0.57, d * 0.18, white, 0.25);
        B(j * (w * 0.5 + 0.89), 0.84, -d * 0.345, 1.49, 1.6, 1.5, timber, 0.07);
        Y(j * (w * 0.5 + 0.89), 1.98, -d * 0.345, 0.39, 0.7, cream, 0.48);
      }
    }
    if (["Table", "Coffee", "Desk"].includes(type)) {
      let h = type === "Coffee" ? 1.37 : 2.52;
      legs(h, 0.14, black);
      B(0, h, 0, w, 0.21, d, C, 0.1);
      if (type !== "Desk") {
        plant(g, h + 0.12, 0.26);
        for (let j of [-1, 1]) Y(j * w * 0.31, h + 0.133, 0, 0.34, 0.06, cream);
      } else {
        B(0, h + 0.61, -0.46, 1.75, 1.1, 0.09, black);
        B(0, h + 0.14, 0.17, 1.75, 0.08, 1.1, "#798187");
      }
    }
    if (["Kitchen", "TV", "Cabinet", "Island"].includes(type)) {
      let h = type === "TV" ? 1.43 : type === "Cabinet" ? 2.35 : 3;
      B(0, h / 2, 0, w, h, d, C, 0.04);
      let count = Math.ceil(w / 1.8);
      for (let i = 0; i < count; i++) {
        let a = ((i + 0.5) * w) / count - w / 2;
        B(
          a,
          h / 2,
          d / 2,
          w / count - 0.06,
          h - 0.15,
          0.075,
          type === "Kitchen" ? "#b7b7a3" : C,
        );
        B(a, h * 0.76, d / 2 + 0.066, 0.42, 0.06, 0.065, black);
      }
      B(0, h, 0, w + 0.16, 0.16, d + 0.17, type === "TV" ? C : "#f4f1e9", 0.06);
      if (type === "TV") {
        B(0, h + 1.46, 0.02, w * 0.86, 2.8, 0.15, black);
        B(0, h + 1.46, 0.11, w * 0.81, 2.59, 0.035, "#222632");
      }
      if (type === "Island") {
        plant(g, h + 0.1, 0.38);
        B(-w * 0.3, h + 0.11, 0, 1.29, 0.075, 1.7, timber, 0.035);
      }
      if (type === "Kitchen") {
        B(-w * 0.2, h + 0.103, 0, 2.2, 0.05, d * 0.78, black);
        for (let j of [-1, 1])
          for (let k of [-1, 1])
            Y(-w * 0.2 + j * 0.54, h + 0.14, k * 0.36, 0.27, 0.03, "#676969");
        B(w * 0.23, h + 0.1, 0, 2, 0.08, d * 0.73, "#a5aaaa", 0.04);
        Y(w * 0.23, h + 0.56, -0.83, 0.065, 1, black);
        B(w * 0.23, h + 1, -0.6, 0.1, 0.11, 0.5, black);
      }
    }
    if (type === "Stairs") {
      for (let j = 0; j < 16; j++) {
        let h = ((j + 1) * (low ? 3.5 : f.h)) / 16,
          z = d / 2 - ((j + 0.5) * d) / 16;
        B(0, h / 2, z, w, h, d / 16, cream);
        B(0, h, z, w + 0.06, 0.089, d / 16, C);
      }
    }
    if (type === "Toilet" || type === "Bath") {
      B(0, 0.83, 0, w, 1.62, d, C, 0.26);
      B(0, 1.651, 0, w * 0.79, 0.1, d * 0.71, "#b6ced1", 0.05);
      if (type === "Toilet") B(0, 1.6, -d * 0.39, w, 2, 0.48, white, 0.15);
    }
    if (type === "Tank") {
      Y(0, 2.5, 0, w / 2, 5, C);
      for (let i = 1; i < 6; i++) Y(0, i * 0.8, 0, w / 2 + 0.055, 0.13, black);
      Y(0, 5.1, 0, 1, 0.2, black);
    }
  }
  if (p.furniture) f.items.forEach(furniture);
  return root;
}
export function dispose(g) {
  let resources = new Set();
  g.traverse((o) => {
    if (o.geometry) {
      resources.add(o.geometry);
      resources.add(o.material);
      if (o.material.map) resources.add(o.material.map);
    }
  });
  resources.forEach((r) => r.dispose());
}
export async function glb(p, all = false) {
  const { GLTFExporter } = await import(
    "three/examples/jsm/exporters/GLTFExporter.js"
  );
  const scene = new T.Scene();
  let y = 0;
  for (let f of all ? p.floors : [p.floors[p.active]]) {
    const g = model(p, f, { full: true, exporting: true });
    g.name = f.name;
    g.position.y = y;
    y += f.h + 0.65;
    scene.add(g);
  }
  scene.scale.setScalar(0.3048);
  // Scale each building origin in metres, including vertical offsets.
  const container = new T.Group();
  container.scale.setScalar(0.3048);
  container.add(...[...scene.children]);
  try {
    return await new GLTFExporter().parseAsync(container, { binary: true });
  } finally {
    dispose(container);
  }
}
