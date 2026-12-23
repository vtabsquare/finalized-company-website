import { length, project, opening, clamp, valid, spans } from "./model.js";
import { suggest, layout } from "./layout.js";
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const mix = (a, b, t) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
function along(w, at) {
  return mix(w, { x: w.x2, y: w.y2 }, at / length(w));
}
function solids(f) {
  const lines = [];
  for (const w of f.walls)
    for (const [a, b, k] of spans(w))
      if (k !== "Door") {
        let q = along(w, b);
        lines.push({ ...along(w, a), x2: q.x, y2: q.y, thick: w.thick });
      }
  return lines;
}
function clear(lines, a, b, r = 0.21) {
  const steps = Math.ceil(dist(a, b) / 0.32) || 1;
  for (let i = 0; i <= steps; i++) {
    const v = mix(a, b, i / steps);
    if (lines.some((w) => project(w, v.x, v.y).d < w.thick * 0.5 + r))
      return false;
  }
  return true;
}
export function generateRooms(f, labels, addDoors = true) {
  f.rooms = labels;
  const zones = suggest(f);
  let unknown = [
      "Living room",
      "Bedroom",
      "Kitchen",
      "Dining",
      "Bath",
      "Study",
    ].filter((t) => !zones.some((z) => z.use === t)),
    guessed = 0;
  f.rooms = [];
  f.items = [];
  let count = 0;
  for (let a of zones) {
    let use = a.use;
    if (use === "Unassigned") {
      use = unknown.shift() || (a.area < 68 ? "Bath" : "Bedroom");
      guessed++;
    }
    f.rooms.push({ x: a.x, y: a.y, name: use });
    const objects = layout(a, use);
    if (objects.length) count++;
    f.items.push(...objects);
  }
  let doors = 0;
  if (addDoors && zones.length > 0 && f.walls.length < 170) {
    // Make a tentative entry followed by interior links between adjacent rectangular regions.
    const candidates = (z, side) => ({
      x: z.x + side[0] * (z.w / 2 + 0.25),
      y: z.y + side[1] * (z.d / 2 + 0.25),
    });
    const dirs = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ];
    const add = (z, dir, external) => {
      let pt = candidates(z, dir),
        options = f.walls
          .map((w) => ({ w, ...project(w, pt.x, pt.y) }))
          .filter(
            (a) =>
              a.d < 0.8 &&
              length(a.w) > 4 &&
              (dir[0]
                ? Math.abs(a.w.x - a.w.x2) < 0.06
                : Math.abs(a.w.y - a.w.y2) < 0.06),
          )
          .sort((a, b) => a.d - b.d);
      for (let a of options) {
        let w = a.w,
          A = length(w),
          span = dir[0] ? z.d : z.w;
        if (span < 4.2) continue;
        let intersect = f.walls
          .map((v) => [project(w, v.x, v.y), project(w, v.x2, v.y2)])
          .flat()
          .filter((n) => n.d < 0.65);
        if (
          w.open.some(
            (o) => o.type === "Door" && Math.abs(o.at - a.t) < span / 2,
          )
        )
          return true;
        for (let offset of [1, -1, 0]) {
          let at = clamp(a.t + offset * (span / 2 - 2.35), 2, A - 2),
            op = opening("Door", at, 3);
          if (
            Math.abs(at - a.t) > span / 2 - 1.8 ||
            intersect.some((n) => Math.abs(n.t - at) < 1.85) ||
            !valid({ ...w, open: [...w.open, op] })
          )
            continue;
          let pos = along(w, at);
          if (
            !external &&
            !zones.some(
              (b) =>
                b !== z &&
                Math.abs(pos.x + dir[0] - b.x) < b.w / 2 &&
                Math.abs(pos.y + dir[1] - b.y) < b.d / 2,
            )
          )
            continue;
          w.open.push(op);
          doors++;
          return true;
        }
      }
      return false;
    };
    let first = zones.find((z) => z.use === "Living room") || zones[0];
    for (let z of [first, ...zones.filter((b) => b !== first)]) {
      let ok = false;
      for (let dir of dirs) {
        let pt = candidates(z, dir);
        if (
          Math.min(pt.x, pt.y, f.w - pt.x, f.d - pt.y) <
            Math.min(f.w, f.d) * 0.1 &&
          add(z, dir, true)
        ) {
          ok = true;
          break;
        }
      }
      if (ok) break;
    }
    for (let z of zones.filter((z) => z !== first))
      for (let dir of dirs) {
        let pt = candidates(z, dir);
        if (
          zones.some(
            (b) =>
              b !== z &&
              Math.abs(pt.x + dir[0] - b.x) < b.w / 2 &&
              Math.abs(pt.y + dir[1] - b.y) < b.d / 2,
          ) &&
          add(z, dir, false)
        )
          break;
      }
  }
  return { rooms: zones.length, furnished: count, guessed, doors };
}
export function tour(f) {
  const lines = solids(f);
  const list = f.rooms
    .filter((r) => !/^\s*\d+\s*['’".]/.test(r.name))
    .map((r) => ({ ...r }));
  if (!list.length) list.push(...suggest(f));
  if (!list.length) list.push({ name: "Interior", x: f.w / 2, y: f.d / 2 });
  let door = null,
    best = Infinity;
  for (let w of f.walls)
    for (let o of w.open)
      if (o.type === "Door") {
        let pos = along(w, o.at),
          d = Math.min(pos.x, pos.y, f.w - pos.x, f.d - pos.y);
        if (d < best) {
          best = d;
          door = pos;
        }
      }
  let start = door || { x: f.w / 2, y: f.d * 0.87 };
  const entry = {
    ...start,
    name: door ? "Entrance" : "Starting point",
    yaw: 0,
    pitch: -0.15,
  };
  const sofa = f.items.find((i) => i.type === "Sofa");
  const views = [];
  for (let target of list.slice(0, 40)) {
    const living =
      /living|lounge/i.test(target.name) && sofa && dist(target, sofa) < 12;
    const aim = living ? sofa : target;
    let best = -Infinity,
      shot;
    for (let i = 0; i < 24; i++)
      for (let radius of [10, 8, 6, 4, 2, 1]) {
        const ang = (i * Math.PI) / 12,
          pt = {
            x: aim.x + radius * Math.sin(ang),
            y: aim.y + radius * Math.cos(ang),
          };
        if (
          pt.x < 0.8 ||
          pt.y < 0.8 ||
          pt.x > f.w - 0.8 ||
          pt.y > f.d - 0.8 ||
          !clear(lines, pt, aim, 0.08)
        )
          continue;
        const blocked = f.items.some(
          (a) =>
            a.type !== "Rug" &&
            Math.abs(a.x - pt.x) < a.w / 2 + 0.3 &&
            Math.abs(a.y - pt.y) < a.d / 2 + 0.3,
        );
        const score =
          radius -
          (blocked ? 5 : 0) +
          (living
            ? 5 * Math.cos(ang + (sofa.angle * Math.PI) / 180 - 0.49)
            : 0.9 * Math.cos(ang - 0.56)) -
          0.08 * dist(pt, start);
        if (score > best) {
          best = score;
          shot = {
            ...pt,
            yaw: ang,
            pitch: -Math.atan2(2.4, radius + 1),
            name: target.name,
          };
        }
      }
    views.push(shot || { ...target, yaw: 0, pitch: -0.25 });
  }
  let ordered = [entry],
    pool = [...views];
  while (pool.length) {
    const prev = ordered.at(-1);
    pool.sort((a, b) => dist(a, prev) - dist(b, prev));
    ordered.push(pool.shift());
  }
  const cell = Math.max(0.48, Math.max(f.w, f.d) / 130),
    W = Math.ceil(f.w / cell),
    H = Math.ceil(f.d / cell),
    blocked = new Uint8Array(W * H);
  function xy(i) {
    return { x: ((i % W) + 0.5) * cell, y: (Math.floor(i / W) + 0.5) * cell };
  }
  function cellOf(pt) {
    return (
      clamp(Math.floor(pt.y / cell), 0, H - 1) * W +
      clamp(Math.floor(pt.x / cell), 0, W - 1)
    );
  }
  for (let w of lines) {
    const n = Math.ceil((length(w) / cell) * 2);
    for (let i = 0; i <= n; i++) {
      let pt = along(w, (i / n) * length(w)),
        c = cellOf(pt),
        t = Math.ceil((w.thick / 2 + 0.48) / cell);
      for (let u = -t; u <= t; u++)
        for (let v = -t; v <= t; v++) {
          let j = c + u + W * v;
          if (j < 0 || j >= blocked.length) continue;
          let q = xy(j);
          if (dist(q, pt) < w.thick / 2 + 0.33) blocked[j] = 1;
        }
    }
  }
  function path(a, b) {
    if (clear(lines, a, b, 0.31)) return [a, b];
    let x = cellOf(a),
      end = cellOf(b),
      from = new Int32Array(W * H).fill(-1),
      q = [x];
    from[x] = x;
    for (let i = 0; i < q.length && from[end] < 0; i++) {
      let j = q[i];
      for (let k of [j - W, j - 1, j + 1, j + W])
        if (
          k >= 0 &&
          k < from.length &&
          from[k] < 0 &&
          (!blocked[k] || k === end) &&
          Math.abs((k % W) - (j % W)) <= 1
        ) {
          from[k] = j;
          q.push(k);
        }
    }
    if (from[end] < 0) return null;
    let raw = [b];
    for (let i = end; i !== x; i = from[i]) raw.push(xy(i));
    raw.push(a);
    raw.reverse();
    let out = [a];
    for (let i = 0; i < raw.length - 1; ) {
      let j = raw.length - 1;
      while (j > i + 1 && !clear(lines, raw[i], raw[j], 0.18)) j--;
      if (!clear(lines, raw[i], raw[j], 0.02)) return null;
      out.push(raw[j]);
      i = j;
    }
    return out;
  }
  let keys = [],
    time = 0,
    cuts = 0;
  function add(v, t, cut = false) {
    time += t;
    keys.push({ ...v, t: time, cut });
  }
  for (let i = 1; i < ordered.length; i++) {
    const a = ordered[i - 1],
      b = ordered[i],
      route = path(a, b);
    if (route) {
      for (let k = 1; k < route.length; k++) {
        let m = route[k - 1],
          n = route[k],
          yaw = Math.atan2(m.x - n.x, m.y - n.y);
        add(
          {
            ...m,
            name: i === 1 && k === 1 ? a.name : b.name,
            yaw,
            pitch: -0.12,
          },
          keys.length ? 0.77 : 0,
        );
        add(
          { ...n, name: b.name, yaw, pitch: -0.12 },
          clamp(dist(m, n) / 4, 0.35, 6),
        );
      }
      add(b, 1.15);
    } else {
      if (!keys.length) add(a, 0);
      add(b, 1.25, true);
      cuts++;
    }
    add({ ...b, yaw: b.yaw - 0.35 }, 2.3);
  }
  function frame(t) {
    let j = keys.findIndex((a) => a.t >= t);
    if (j === -1) return keys.at(-1);
    if (!j) return keys[0];
    let a = keys[j - 1],
      b = keys[j],
      r = clamp((t - a.t) / (b.t - a.t), 0, 1),
      u = r * r * (3 - 2 * r);
    if (b.cut)
      return { ...(r < 0.5 ? a : b), fade: Math.sin(Math.PI * r) ** 2 };
    return {
      ...mix(a, b, u),
      pitch: a.pitch + (b.pitch - a.pitch) * u,
      yaw:
        a.yaw +
        Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * u,
      name: b.name,
    };
  }
  return { frame, duration: time, views, entry, cuts };
}
