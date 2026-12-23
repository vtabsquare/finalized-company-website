import test from "node:test";
import assert from "node:assert/strict";
import {
  concept,
  improve,
  readBrief,
  defaults,
  respond,
  review,
} from "../src/architect.js";
import {
  create,
  level,
  wall,
  opening,
  demo,
  item,
  valid,
  parseProject,
} from "../src/model.js";
import { tour } from "../src/tour.js";
test("A client can refine one concept, switch palette and ask for room dimensions", () => {
  const first = readBrief(
    "North-facing 30 × 50 ft, three bedrooms, two baths and a home office",
    defaults,
    true,
  );
  assert.equal(first.current, false);
  const brief = readBrief("make it coastal", first.brief).brief;
  assert.deepEqual(brief, {
    ...defaults,
    extra: "Study",
    style: "Coastal light",
  });
  const a = concept(brief),
    b = concept(readBrief("bigger bedrooms", brief).brief);
  assert.equal(a.project.finish, "Oak");
  assert.equal(a.project.north, 0);
  assert.ok(
    a.zones.find((r) => r.use === "Dining").d >
      b.zones.find((r) => r.use === "Dining").d,
  );
  assert.match(
    respond("What size is the study?", a.project, a.zones),
    /Study .* ft/,
  );
  assert.match(respond("How much area?", a.project, a.zones), /1500 sq ft/);
  assert.equal(readBrief("review my plan", brief).current, true);
  assert.equal(
    readBrief("30x50 3bhk, add a pooja", defaults).brief.extra,
    "Pooja",
  );
});
for (const [w, d, beds, baths, extra] of [
  [24, 28, 1, 1, "Study"],
  [40, 30, 2, 1, "None"],
  [30, 50, 3, 2, "Study"],
  [40, 60, 4, 3, "Pooja"],
]) {
  test(`Furnished ${w} × ${d} plan supports a continuous tour and JSON round trip`, () => {
    const { project: q } = concept({
      ...defaults,
      w,
      d,
      beds,
      baths,
      extra,
      facing: "East",
    });
    const f = q.floors[0];
    assert.equal(q.north, -90);
    assert.deepEqual([f.w, f.d], [w, d]);
    assert.ok(f.walls.every(valid));
    assert.equal(f.items.filter((a) => a.type === "Bed").length, beds);
    assert.equal(f.items.filter((a) => a.type === "Toilet").length, baths);
    assert.equal(
      f.walls.flatMap((v) => v.open).filter((o) => o.type === "Door").length,
      beds + baths + 2 + (extra !== "None"),
    );
    assert.deepEqual(review(f), []);
    const trip = tour(f);
    assert.equal(trip.entry.name, "Entrance");
    assert.equal(trip.cuts, 0);
    assert.equal(trip.views.length, f.rooms.length);
    assert.deepEqual(parseProject(JSON.stringify(q)), q);
  });
}
test("Unsupported requests and impractical room counts get an explanation", () => {
  for (const request of [
    "two floors",
    "duplex with garage",
    "10m by 14m",
    "north east facing",
    "hello",
    "Vastu compliant villa",
  ])
    assert.throws(() => readBrief(request, defaults));
  for (const v of [
    { w: 20 },
    { d: 25, beds: 4 },
    { beds: 5 },
    { baths: 0 },
    { w: NaN },
    { style: "bogus" },
  ])
    assert.throws(() => concept({ ...defaults, ...v }));
});
test("Style preview keeps wall geometry, other floors and original objects intact", () => {
  const p = demo(),
    before = structuredClone(p),
    r = improve(p, "Urban stone");
  assert.deepEqual(p, before);
  assert.equal(r.project.finish, "Stone");
  assert.deepEqual(r.project.floors.slice(1), p.floors.slice(1));
  assert.deepEqual(r.project.floors[0].walls, p.floors[0].walls);
  for (const [i, { color, ...old }] of p.floors[0].items.entries()) {
    const { color: next, ...v } = r.project.floors[0].items[i];
    assert.deepEqual(old, v);
  }
});
test("Mira furnishes a labelled room and flags obstructions without moving furniture", () => {
  const f = level("Test", 16, 14);
  f.walls = [
    wall(0, 0, 16, 0),
    wall(16, 0, 16, 14),
    wall(16, 14, 0, 14),
    wall(0, 14, 0, 0),
  ];
  f.rooms = [{ name: "Master bedroom", x: 8, y: 7 }];
  assert.match(review(f).join(" "), /No doors/);
  f.walls[1].open = [opening("Door", 11)];
  const p = create(f);
  assert.equal(
    improve(p, defaults.style, false).project.floors[0].items.length,
    0,
  );
  const q = improve(p, defaults.style).project;
  assert.ok(q.floors[0].items.some((a) => a.type === "Bed"));
  assert.equal(f.items.length, 0);
  f.items.push(item("Sofa", 14, 11));
  assert.match(review(f).join(" "), /1 door opening/);
});
