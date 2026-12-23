import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { scan, regions, readDXF } from "../src/detect.js";
import {
  demo,
  wall,
  valid,
  opening,
  level,
  parseProject,
  rescale,
  spans,
  project,
} from "../src/model.js";
import { layout, suggest } from "../src/layout.js";
import { glb } from "../src/scene.js";
test("duplex passes project validation and JSON round trip", () => {
  const p = demo();
  assert.deepEqual(parseProject(JSON.stringify(p)), p);
  assert.equal(p.floors.length, 3);
});
test("reject unknown furniture, bad coordinates and remote plan sources", () => {
  for (let fail of [
    (f) => (f.items[0].type = "not_a_fixture"),
    (f) => (f.walls[0].x = null),
    (f) => (f.image = "https://example.org/remote.png"),
  ]) {
    const p = demo();
    fail(p.floors[0]);
    assert.throws(() => parseProject(JSON.stringify(p)));
  }
});
test("true openings split the wall at the requested offsets", () => {
  const w = wall(0, 0, 12, 0);
  w.open = [opening("Window", 9, 4), opening("Door", 3, 2)];
  assert.equal(valid(w), true);
  assert.deepEqual(spans(w), [
    [0, 2],
    [2, 4, "Door"],
    [4, 7],
    [7, 11, "Window"],
    [11, 12],
  ]);
  w.open[0].at = 5;
  assert.equal(valid(w), false);
  w.open[0].at = 11;
  assert.equal(valid(w), false);
});
test("calibration scales wall endpoints, centres, openings and label positions", () => {
  let f = demo().floors[0];
  rescale(f, 2);
  assert.equal(f.w, 76);
  assert.equal(f.walls[0].x2, 76);
  assert.equal(f.walls[0].open[0].at, 8);
  assert.equal(f.rooms[0].x, 14);
  assert.throws(() => rescale(f, 0));
});
test("project to diagonal wall", () => {
  assert.equal(project(wall(0, 0, 3, 4), 3, 4).t, 5);
});
test("raster image to rooms to furniture", async () => {
  const c = createCanvas(1200, 900);
  c.getContext("2d").drawImage(await loadImage("public/example.png"), 0, 0);
  const f = level("Test", 40, 30);
  f.walls = scan(c, 40, 132, 9);
  assert.equal(f.walls.length, 7);
  assert.equal(regions(f).length, 5);
  f.rooms = [{ name: "LIVING ROOM", x: 12, y: 21 }];
  let a = suggest(f)[0];
  assert.equal(a.use, "Living room");
  assert.ok(layout(a, a.use).some((i) => i.type === "Sofa"));
  f.walls = [];
  assert.equal(regions(f).length, 0);
});
test("ASCII DXF units, origin and closed lightweight polyline", () => {
  const text = [
    0,
    "SECTION",
    2,
    "ENTITIES",
    0,
    "LWPOLYLINE",
    70,
    1,
    10,
    0,
    20,
    0,
    10,
    120,
    20,
    0,
    10,
    120,
    20,
    240,
    10,
    0,
    20,
    240,
    0,
    "ENDSEC",
    0,
    "EOF",
  ].join("\n");
  const f = readDXF(text, 1 / 12);
  assert.equal(f.w, 10);
  assert.equal(f.d, 20);
  assert.equal(f.walls.length, 4);
  assert.throws(() => readDXF("bad", 1));
});
test("binary GLB export preserves metre conversion and all three storeys", async () => {
  globalThis.document = {
    createElement: () =>
      Object.defineProperty(createCanvas(1, 1), "data", { value: undefined }),
  };
  globalThis.FileReader = class {
    async readAsArrayBuffer(blob) {
      this.result = await blob.arrayBuffer();
      this.onloadend?.();
    }
  };
  let b = await glb(demo(), true),
    data = new DataView(b);
  assert.equal(data.getUint32(0, true), 0x46546c67);
  assert.equal(data.getUint32(8, true), b.byteLength);
  let n = data.getUint32(12, true),
    json = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n)));
  const group = json.nodes[json.scenes[0].nodes[0]];
  assert.equal(group.matrix[0], 0.3048);
  assert.equal(group.children.length, 3);
  assert.ok(json.meshes.length > 100);
});
