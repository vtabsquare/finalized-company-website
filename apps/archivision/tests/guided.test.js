import { test } from "node:test";
import assert from "node:assert/strict";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { tour, generateRooms } from "../src/tour.js";
import { trace } from "../src/still.js";
import { dae, geometry } from "../src/outputs.js";
import { level, demo, valid } from "../src/model.js";
import { scan } from "../src/detect.js";
globalThis.document = { createElement: () => createCanvas(1, 1) };
test("one-step assisted generation creates five furnished spaces and tentative openings", async () => {
  const c = createCanvas(1200, 900);
  c.getContext("2d").drawImage(await loadImage("public/example.png"), 0, 0);
  const f = level("Test", 40, 30);
  f.walls = scan(c, 40, 132, 9);
  const r = generateRooms(f, []);
  assert.equal(r.rooms, 5);
  assert.equal(r.furnished, 5);
  assert.ok(r.doors >= 1 && f.walls.every(valid));
});
test("entrance tour includes every sample room and keeps camera coordinates finite", () => {
  const f = demo().floors[0],
    route = tour(f);
  assert.equal(route.entry.name, "Entrance");
  assert.equal(route.cuts, 0);
  assert.equal(route.views.length, f.rooms.length);
  for (let t = 0; t <= route.duration; t += 0.12) {
    const a = route.frame(t);
    assert.ok([a.x, a.y, a.yaw, a.pitch].every(Number.isFinite));
  }
});
test("COLLADA groups walls and furnishings by name and uses metres", () => {
  const p = demo(),
    xml = dae(p, p.floors[0]);
  assert.ok(
    xml.includes('meter="1"') &&
      xml.includes('name="Wall') &&
      xml.includes('name="Sofa') &&
      !xml.includes("NaN"),
  );
});
test("ray tracer produces a shaded, non-empty interior", () => {
  const p = demo(),
    f = p.floors[0],
    pose = { ...tour(f).views.at(-1), h: 5 };
  let values = new Set(),
    rows = 0;
  trace(
    {
      ...geometry(p, f),
      pose,
      width: 48,
      height: 27,
      start: 0,
      step: 1,
      quality: 1,
      finish: p.finish,
      light: p.light,
    },
    (y, row) => {
      rows++;
      row.forEach((v) => values.add(v));
    },
  );
  assert.ok(rows === 27 && values.size > 50);
});
