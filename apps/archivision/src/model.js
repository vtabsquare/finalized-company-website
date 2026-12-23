export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  round = (v) => Math.round(v * 100) / 100;
export const length = (w) => Math.hypot(w.x2 - w.x, w.y2 - w.y);
export function project(w, x, y) {
  const dx = w.x2 - w.x,
    dy = w.y2 - w.y,
    L = length(w) || 1,
    t = clamp(((x - w.x) * dx + (y - w.y) * dy) / L, 0, L);
  const a = w.x + (dx * t) / L,
    b = w.y + (dy * t) / L;
  return { x: a, y: b, t, d: Math.hypot(a - x, b - y) };
}
export function wall(x, y, x2, y2, thick = 0.45) {
  return { x, y, x2, y2, thick, open: [] };
}
export function opening(type, at, width = type === "Door" ? 3 : 5) {
  return { type, at, width };
}
export function valid(w) {
  return (
    length(w) > 0.15 &&
    w.open.every(
      (o, i) =>
        o.width > 0 &&
        o.at >= o.width / 2 &&
        o.at + o.width / 2 <= length(w) + 0.001 &&
        !w.open.some(
          (b, j) => i !== j && Math.abs(o.at - b.at) < (b.width + o.width) / 2,
        ),
    )
  );
}
export const catalog = {
  Sofa: [7, 3],
  Bed: [6.4, 7],
  Table: [5.6, 3],
  Chair: [1.7, 1.7],
  Coffee: [3.8, 2],
  Rug: [9, 6],
  Plant: [1.6, 1.6],
  Kitchen: [9, 2],
  Cabinet: [5, 1.6],
  TV: [6, 1.5],
  Stairs: [3.5, 10],
  Bath: [5, 2.6],
  Toilet: [1.6, 2.4],
  Desk: [4, 2],
  Island: [6, 3],
  Lamp: [1.4, 1.4],
  Tank: [5, 5],
  Bench: [5, 2],
};
export function item(type, x, y, angle = 0, color) {
  let [w, d] = catalog[type];
  return {
    type,
    x,
    y,
    angle,
    w,
    d,
    color:
      color ||
      {
        Plant: "#547c45",
        Sofa: "#e7ddcc",
        Bed: "#a3aba4",
        Rug: "#e5d5bc",
        Bath: "#e9eeed",
        Toilet: "#f5f6f4",
        Chair: "#b67d51",
        Tank: "#536474",
      }[type] ||
      "#ae7c52",
  };
}
export function level(name = "Ground floor", w = 38, d = 27) {
  return {
    name,
    w,
    d,
    h: 10,
    walls: [],
    items: [],
    rooms: [],
    image: "",
    opacity: 0.45,
  };
}
export function create(f = level()) {
  return {
    version: 1,
    name: "Untitled house",
    floors: [f],
    active: 0,
    finish: "Oak",
    paint: "#faf9f5",
    light: 75,
    furniture: true,
    cut: true,
    labels: false,
    dimensions: false,
    north: 0,
    rate: 2100,
  };
}
export function demo() {
  let f = level(),
    p = create(f);
  p.name = "Palm Grove Villa";
  for (let n = 0; n < 3; n++) {
    if (n) {
      f = level(n === 1 ? "First floor" : "Terrace");
      p.floors.push(f);
    }
    const W = (a, b, c, d, ...ops) => {
      let w = wall(a, b, c, d, 0.52);
      w.open = ops.map(([at, width, type = "Window"]) =>
        opening(type, at, width),
      );
      f.walls.push(w);
    };
    const I = (...a) => f.items.push(item(...a)),
      R = (x, y, name) => f.rooms.push({ name, x, y });
    W(
      0,
      0,
      38,
      0,
      ...(n === 2
        ? []
        : [
            [4, 5],
            [17, 3],
            [29, 8],
          ]),
    );
    W(
      0,
      0,
      0,
      27,
      ...(n === 2
        ? []
        : [
            [7, 6],
            [20, 7],
          ]),
    );
    W(
      38,
      0,
      38,
      27,
      ...(n === 2
        ? []
        : [
            [6, 6],
            [20, 6],
          ]),
    );
    W(
      0,
      27,
      38,
      27,
      ...(n === 2
        ? []
        : [
            [8, 8],
            [17, 4, n === 0 ? "Door" : "Window"],
            [26, 5],
            [34, 4],
          ]),
    );
    if (n === 2) {
      f.h = 3.5;
      I("Tank", 4, 4);
      I("Tank", 10, 4);
      I("Rug", 22, 13, 0, "#609762");
      Object.assign(f.items.at(-1), { w: 17, d: 19 });
      I("Bench", 8, 18);
      I("Plant", 4, 24);
      I("Plant", 34, 24);
      R(22, 13, "Play turf");
      continue;
    }
    W(13, 0, 13, 13);
    W(20.5, 0, 20.5, 13);
    W(0, 13, 20.5, 13, [10, 3, "Door"], [17, 3, "Door"]);
    I("Bed", 7.2, 4.1);
    I("Cabinet", 3.6, 11.75);
    I("Plant", 1.65, 2);
    I("Lamp", 11.6, 1.6);
    I("Rug", 7, 6);
    I("Bath", 16.8, 2);
    I("Toilet", 19, 6, 90);
    I("Cabinet", 14.3, 7, 90);
    R(7, 8.5, "Bedroom");
    R(16.8, 9, "Bath");
    W(31.5, 15, 31.5, 27);
    I("Stairs", 34.7, 21);
    R(34.6, 21, "Stairs");
    if (!n) {
      I("Kitchen", 26.5, 1.5);
      I("Kitchen", 36.5, 6, 90);
      I("Island", 28.5, 7);
      I("Plant", 34.2, 1.8);
      R(29, 10, "Kitchen");
      I("Table", 25, 18, 90);
      for (let a of [-1, 1]) {
        for (let b of [-1, 1]) I("Chair", 25 + a * 2.55, 18 + b * 1.46, a * 90);
        I("Chair", 25, 18 + a * 3.9, a === 1 ? 180 : 0);
      }
      R(25, 23, "Dining");
    } else {
      W(20.5, 13, 38, 13, [5.5, 3, "Door"]);
      I("Bed", 28, 4.5, 0, "#ab8268");
      I("Desk", 36, 7, 90);
      I("Chair", 34, 7, -90);
      I("Plant", 22, 2);
      R(28, 8, "Bedroom 2");
      I("Desk", 26, 25, 180);
      I("Chair", 26, 23, 180);
      R(25, 20, "Study");
    }
    I("Rug", 8, 20.8);
    I("Sofa", 8, 16);
    I("Coffee", 8, 20);
    I("Chair", 13.8, 20, 70, "#be6a42");
    I("TV", 8, 25.8, 180);
    I("Plant", 2, 24.7);
    I("Plant", 2, 15);
    I("Lamp", 12.55, 15);
    R(9, 22.7, n ? "Lounge" : "Living room");
  }
  return p;
}
export function rescale(f, factor) {
  if (
    !Number.isFinite(factor) ||
    factor <= 0 ||
    Math.max(f.w, f.d) * factor > 1000 ||
    Math.min(f.w, f.d) * factor < 1
  )
    throw Error(
      "Check your reference length. Use a plan between 1 and 1,000 feet per side.",
    );
  f.w *= factor;
  f.d *= factor;
  for (let o of [...f.walls, ...f.items, ...f.rooms]) {
    o.x *= factor;
    o.y *= factor;
  }
  for (let w of f.walls) {
    w.x2 *= factor;
    w.y2 *= factor;
    w.thick *= factor;
    for (let o of w.open) {
      o.at *= factor;
      o.width *= factor;
    }
  }
}
export function parseProject(raw) {
  const p = JSON.parse(raw);
  const num = (v, a = -1500, b = 1500) =>
      Number.isFinite(v) && v >= a && v <= b,
    str = (v) => typeof v === "string" && v.length < 180,
    hex = (v) => /^#[a-f0-9]{6}$/i.test(v);
  const ok = (a) => {
    if (!a) throw Error("Invalid VTAB SpaceWalk project");
  };
  ok(
    p.version === 1 &&
      str(p.name) &&
      Array.isArray(p.floors) &&
      p.floors.length <= 30 &&
      Number.isInteger(p.active) &&
      p.floors[p.active] &&
      hex(p.paint) &&
      ["Oak", "Walnut", "Stone"].includes(p.finish) &&
      num(p.light, 0, 100) &&
      num(p.north) &&
      num(p.rate, 0, 1e7),
  );
  for (let f of p.floors) {
    ok(
      str(f.name) &&
        num(f.w, 1, 1000) &&
        num(f.d, 1, 1000) &&
        num(f.h, 2, 40) &&
        num(f.opacity, 0, 1) &&
        (!f.image || /^data:image\/(jpeg|png|webp);base64,/.test(f.image)),
    );
    ok(
      f.walls.length <= 1200 && f.items.length <= 500 && f.rooms.length <= 500,
    );
    for (let a of [...f.walls, ...f.rooms, ...f.items])
      ok(num(a.x) && num(a.y));
    for (let a of f.rooms) ok(str(a.name));
    for (let a of f.items)
      ok(
        Object.hasOwn(catalog, a.type) &&
          num(a.w, 0.1, 200) &&
          num(a.d, 0.1, 200) &&
          hex(a.color) &&
          num(a.angle, -3600, 3600),
      );
    for (let a of f.walls)
      ok(
        num(a.x2) &&
          num(a.y2) &&
          num(a.thick, 0.001, 100) &&
          a.open.length <= 100 &&
          a.open.every(
            (o) =>
              ["Door", "Window"].includes(o.type) && num(o.at) && num(o.width),
          ) &&
          valid(a),
      );
  }
  return p;
}
// Produce solid spans and opening spans in wall-local feet.
export function spans(w) {
  let start = 0,
    result = [];
  for (let o of [...w.open].sort((a, b) => a.at - b.at)) {
    let a = o.at - o.width / 2;
    if (a > start) result.push([start, a]);
    result.push([a, a + o.width, o.type]);
    start = a + o.width;
  }
  if (length(w) > start) result.push([start, length(w)]);
  return result;
}
