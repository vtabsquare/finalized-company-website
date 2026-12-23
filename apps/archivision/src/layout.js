import { regions } from "./detect.js";
import { item } from "./model.js";
export function suggest(f) {
  let result = [];
  for (let [i, r] of regions(f).entries()) {
    let label = f.rooms.find(
      (a) =>
        Math.abs(a.x - r.x) < r.w / 2 &&
        Math.abs(a.y - r.y) < r.d / 2 &&
        /bed|bath|living|kitchen|dining|study|office|lounge|toilet/i.test(
          a.name,
        ),
    );
    let name = label?.name || "Room " + (i + 1);
    let use = /bed/i.test(name)
      ? "Bedroom"
      : /bath|toilet/i.test(name)
        ? "Bath"
        : /kitchen/i.test(name)
          ? "Kitchen"
          : /dining/i.test(name)
            ? "Dining"
            : /office|study/i.test(name)
              ? "Study"
              : /living|lounge/i.test(name)
                ? "Living room"
                : "Unassigned";
    result.push({ ...r, name, use });
  }
  return result;
}
export function layout(a, use) {
  let items = [];
  if (a.rect < 0.9) return items;
  function add(type, x = 0, y = 0, angle = 0) {
    let v = item(type, a.x + x, a.y + y, angle),
      w = angle % 180 ? v.d : v.w,
      d = angle % 180 ? v.w : v.d;
    if (
      Math.abs(x) + w / 2 + 0.12 < a.w / 2 &&
      Math.abs(y) + d / 2 + 0.12 < a.d / 2
    )
      items.push(v);
  }
  let t = -a.d / 2,
    l = -a.w / 2;
  if (use === "Bedroom") {
    add("Rug", 0, t + 5);
    add("Bed", 0, t + 4);
    if (a.w > 13) add("Plant", l + 1.3, t + 1.3);
    if (a.d > 11) add("Cabinet", 0, -t - 1.25, 180);
  }
  if (use === "Bath") {
    add("Bath", 0, t + 1.9);
    if (a.d > 6.5) add("Toilet", 0, -t - 1.6, 180);
  }
  if (use === "Living room") {
    add("Rug");
    add("Sofa", 0, t + 2);
    if (a.d > 8) add("Coffee", 0, 0.35);
    if (a.d > 9) add("TV", 0, -t - 1.25, 180);
    if (a.w > 11) add("Plant", l + 1.2, t + 1.3);
  }
  if (use === "Kitchen") {
    add("Kitchen", 0, t + 1.5);
    if (a.d > 10) add("Island", 0, 1.5);
  }
  if (use === "Dining") {
    add("Table");
    for (let j of [-1, 1])
      for (let k of [-1, 1]) add("Chair", j * 1.5, k * 2.65, k === 1 ? 180 : 0);
  }
  if (use === "Study") {
    add("Desk", 0, t + 1.5);
    add("Chair", 0, t + 3.7, 180);
  }
  return items;
}
