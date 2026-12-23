// Local concept designer. All geometry uses SpaceWalk's feet and wall centre lines.
import {
  level,
  create,
  wall,
  item,
  opening,
  round,
  clamp,
  spans,
  length,
  parseProject,
} from "./model.js";
import { suggest } from "./layout.js";

export const collections = {
  "Quiet luxury": {
    finish: "Walnut",
    paint: "#f6eee2",
    light: 79,
    tones: ["#c5ab8e", "#486058", "#e1d0b8", "#825d45"],
    idea: "Walnut and ivory give the rooms a warm base. Deep green upholstery adds contrast.",
  },
  "Coastal light": {
    finish: "Oak",
    paint: "#fafbf7",
    light: 91,
    tones: ["#b2c9ca", "#587992", "#eee7dc", "#c09b70"],
    idea: "Pale oak and chalk white make the space feel lighter. Blue accents tie the seating and bedrooms together.",
  },
  "Urban stone": {
    finish: "Stone",
    paint: "#e5e6e5",
    light: 83,
    tones: ["#7b8189", "#96583e", "#d5ccc5", "#534b45"],
    idea: "Stone, graphite and terracotta create contrast between hard surfaces and soft seating.",
  },
};
export const defaults = {
  w: 30,
  d: 50,
  beds: 3,
  baths: 2,
  facing: "North",
  extra: "None",
  style: "Quiet luxury",
  priority: "Lounge",
};
const styles = Object.keys(collections);
export function readBrief(raw, previous, current = false) {
  const q = raw
    .toLowerCase()
    .replace(/[-–]/g, " ")
    .replace(/\b(one|two|three|four|five|six)\b/g, (word) =>
      String(["", "one", "two", "three", "four", "five", "six"].indexOf(word)),
    );
  const b = { ...previous },
    used = [];
  const take = (k, v) => {
    b[k] = v;
    used.push(k);
  };
  const size = q.match(
    /(\d+(?:\.\d+)?)\s*(?:ft|feet|['’])?\s*(?:x|×|by|\*)\s*(\d+(?:\.\d+)?)/,
  );
  const beds = q.match(/(\d+)\s*(?:bhk|b\s*h\s*k|bed(?:\s*room)?s?)\b/),
    baths = q.match(/(\d+)\s*(?:bath(?:\s*room)?s?|toilets?|washrooms?)\b/);
  const face = q.match(/\b(north|south|east|west)\b/);
  if (
    /\b(duplex|upstairs|parking|garage|balcon\w+|terrace|basement|storeys?|stories|vastu|vaastu|setbacks?|pool|stairs?|attached|ensuite|multi\s*floor|\d+\s*(?:floors?|levels?)|ground\s*\+|g\s*\+|court\s*yard)\b/.test(
      q,
    ) ||
    /\b(first|second|third) floor\b|\bg\s*\+\s*\d/.test(q)
  )
    throw Error(
      "I can draw a single floor with shared baths. Add parking, stairs, attached baths and other custom spaces in the editor. Site and Vastu requirements need separate review.",
    );
  if (/\bmet(?:re|er)s?\b|\d\s*m\b|\bsq\.?\s*m\b/.test(q))
    throw Error(
      "I use feet. Please enter the buildable width × depth in feet.",
    );
  if (size) {
    take("w", +size[1]);
    take("d", +size[2]);
  }
  if (beds) {
    take("beds", +beds[1]);
    if (!baths) take("baths", +beds[1] >= 3 ? 2 : 1);
  }
  if (baths) take("baths", +baths[1]);
  if (/\b(?:north|south)\s*(?:east|west)\b/.test(q))
    throw Error(
      "Choose a cardinal direction and set the exact north offset later in Project settings.",
    );
  if (face) take("facing", face[1][0].toUpperCase() + face[1].slice(1));
  if (
    /\b(no|remove|without) (?:the |a )?(study|office|pooja|puja|extra)/.test(q)
  )
    take("extra", "None");
  else if (/study|office|pooja|puja/.test(q)) {
    if (/study|office/.test(q) && /pooja|puja/.test(q))
      throw Error("Choose either a study or a pooja room for this concept.");
    take("extra", /study|office/.test(q) ? "Study" : "Pooja");
  }
  if (/\b(coastal|oak|beach|light|airy|bright|scandinavian)\b/.test(q))
    take("style", styles[1]);
  else if (/\b(stone|urban|modern|industrial|grey|gray)\b/.test(q))
    take("style", styles[2]);
  else if (/\b(walnut|warm|premium|luxur\w*|elegant|hotel)\b/.test(q))
    take("style", styles[0]);
  if (
    /(larger|bigger|spacious|more|large|prioriti[sz]e)\s+(?:the )?(?:master |primary )?bed|privacy|private wing/.test(
      q,
    )
  )
    take("priority", "Bedrooms");
  else if (/lounge|entertain|larger living|living space|bigger living/.test(q))
    take("priority", "Lounge");
  const design =
    used.some((k) => k !== "style") ||
    /new (layout|plan|home|house|concept)/.test(q);
  if (
    !design &&
    /\b(review|assess|check|improve|furnish\w*|upgrade|restyle|this plan|current plan|recommend\w*|suggest\w*)\b/.test(
      q,
    )
  ) {
    current = true;
    used.push("current");
  }
  if (!used.length && !design)
    throw Error(
      "Try “Review my plan”, “Make it coastal” or “30 × 50, 3 BHK with a study”. You can also edit the options below.",
    );
  return { brief: b, current: !design && current };
}

function dress(q, style) {
  const { finish, paint, light, tones } = collections[style];
  Object.assign(q, { finish, paint, light, furniture: true });
  for (const a of q.floors[q.active].items) {
    const i = ["Sofa", "Bed", "Rug", "Cabinet"].indexOf(a.type);
    if (i >= 0) a.color = tones[i];
    if (["Bench", "Chair"].includes(a.type)) a.color = tones[1];
    if (["Kitchen", "TV", "Island", "Desk", "Table", "Coffee"].includes(a.type))
      a.color = tones[3];
  }
}
function bounds(a) {
  const angle = (a.angle * Math.PI) / 180,
    c = Math.abs(Math.cos(angle)),
    s = Math.abs(Math.sin(angle));
  // The bed model includes two integrated side tables.
  const w = a.w + (a.type === "Bed" ? 3.3 : 0);
  return { x: a.x, y: a.y, w: w * c + a.d * s, d: w * s + a.d * c };
}
function overlap(a, b, g = 0) {
  return (
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 + g &&
    Math.abs(a.y - b.y) < (a.d + b.d) / 2 + g
  );
}
function edges(f) {
  const walls = [],
    doors = [];
  for (const v of f.walls) {
    const l = length(v),
      dx = (v.x2 - v.x) / l,
      dy = (v.y2 - v.y) / l;
    for (const [a, b, t] of spans(v)) {
      const depth = t === "Door" ? 5.2 : v.thick;
      const r = {
        x: v.x + ((a + b) * dx) / 2,
        y: v.y + ((a + b) * dy) / 2,
        w: Math.abs(dx) * (b - a) + Math.abs(dy) * depth,
        d: Math.abs(dy) * (b - a) + Math.abs(dx) * depth,
      };
      (t === "Door" ? doors : walls).push(r);
    }
  }
  return { walls, doors };
}
// Try orientations and keep clearance at the openings. Never move a client's belongings.
function decorate(f, zones) {
  const { walls, doors } = edges(f);
  let solids = f.items.filter((a) => a.type !== "Rug").map(bounds);
  for (const z of zones) {
    const { x, y, w, d, use } = z;
    if (z.rect < 0.94 || !use) continue;
    function put(type, moves, custom = {}) {
      if (f.items.length >= 500) return;
      for (const [u, v, angle = 0] of moves) {
        const a = Object.assign(
          item(type, round(x + u), round(y + v), angle),
          custom,
        );
        const box = bounds(a);
        if (
          Math.abs(box.x - x) + box.w / 2 > w / 2 - 0.27 ||
          Math.abs(box.y - y) + box.d / 2 > d / 2 - 0.27
        )
          continue;
        if (
          walls.some((r) => overlap(box, r, 0.04)) ||
          doors.some((r) => overlap(box, r, 0.12))
        )
          continue;
        if (
          type === "Rug" &&
          f.items.some((r) => r.type === "Rug" && overlap(box, bounds(r)))
        )
          continue;
        if (type !== "Rug" && solids.some((r) => overlap(box, r, 0.12)))
          continue;
        f.items.push(a);
        if (type !== "Rug") solids.push(box);
        return a;
      }
    }
    const ends = (dist, shift = 0) => [
      [shift, -d / 2 + dist, 0],
      [shift, d / 2 - dist, 180],
      [w / 2 - dist, shift, 90],
      [-w / 2 + dist, shift, -90],
    ];
    const corners = (s) => [
      [-w / 2 + s, -d / 2 + s],
      [w / 2 - s, -d / 2 + s],
      [w / 2 - s, d / 2 - s],
      [-w / 2 + s, d / 2 - s],
    ];
    const rug = () =>
      put("Rug", [[0, 0]], {
        w: Math.min(9, w - 1.6),
        d: Math.min(7, d - 1.6),
      });
    if (z.accents) {
      if (!z.accents.has("Rug") && ["Bedroom", "Living room"].includes(use))
        rug();
      if (!z.accents.has("Lamp") && ["Study", "Living room"].includes(use))
        put("Lamp", corners(1.45));
      if (!z.accents.has("Plant") && use !== "Bath") put("Plant", corners(1.6));
      continue;
    }
    if (use === "Bedroom") {
      const bed =
        put("Bed", [...ends(4.05), ...ends(4.3)], {
          w: round(Math.min(6.4, Math.max(4.6, Math.min(w, d) - 4.35))),
        }) || put("Bed", ends(3.83), { w: 5, d: 6.6 });
      if (bed) rug();
      if (Math.max(w, d) >= 12)
        put(
          "Cabinet",
          ends(1.4).filter((m) => !bed || m[2] !== bed.angle),
        );
      put("Plant", corners(1.45));
    }
    if (use === "Living room") {
      const sofa = put("Sofa", ends(2.1));
      if (sofa) {
        rug();
        const a = (sofa.angle * Math.PI) / 180;
        put("Coffee", [[-0.4 * Math.sin(a), 0.4 * Math.cos(a)]]);
        put(
          "TV",
          ends(1.35).filter((m) => Math.abs(m[2] - sofa.angle) === 180),
        );
      }
      put("Lamp", corners(1.4));
      put("Plant", corners(1.55));
    }
    if (use === "Dining") {
      const table = put("Table", [
        [0, 0],
        [0, 0, 90],
      ]);
      if (table)
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            put(
              "Chair",
              table.angle
                ? [[j * 2.75, i * 1.5, j * 90]]
                : [[i * 1.5, j * 2.75, j > 0 ? 180 : 0]],
            );
      put("Plant", corners(1.65));
    }
    if (use === "Kitchen") {
      const unit = put("Kitchen", ends(1.55), { w: Math.min(9, w - 1.2) });
      if (unit && w >= 11 && d >= 11) put("Island", [[0, 0, unit.angle]]);
    }
    if (use === "Bath") {
      put("Bath", ends(1.85));
      put("Toilet", ends(1.85));
    }
    if (use === "Study") {
      let a = put("Desk", ends(1.6));
      if (a)
        put(
          "Chair",
          ends(3.85)
            .filter((m) => m[2] === a.angle)
            .map(([u, v, t]) => [u, v, t + 180]),
        );
      put("Plant", corners(1.4));
    }
    if (use === "Pooja") {
      put("Cabinet", ends(1.35));
      put("Rug", [[0, 0.5]], { w: 3.5, d: 2.5 });
    }
  }
}

export function review(f) {
  const out = [],
    open = f.walls.flatMap((v) => v.open),
    { doors } = edges(f);
  const blocked = doors.filter((box) =>
    f.items.some((a) => a.type !== "Rug" && overlap(bounds(a), box)),
  ).length;
  if (!f.walls.length)
    out.push("No walls yet. Import a plan or use New concept to draw one.");
  else if (!doors.length)
    out.push(
      "No doors found. Add an entry and room connections in 2D before walking through.",
    );
  if (blocked)
    out.push(
      `Check furniture near ${blocked} door opening${blocked === 1 ? "" : "s"}. The approximate 2.6 ft approach zone overlaps an item.`,
    );
  if (f.walls.length && !open.some((o) => o.type === "Window"))
    out.push(
      "No windows marked. Check daylight and ventilation along exterior walls.",
    );
  if (!f.rooms.length && f.walls.length)
    out.push(
      "Label enclosed rooms in 2D so I can match furniture to their use.",
    );
  if (f.image)
    out.push(
      "Confirm the image scale with Measure before relying on furniture sizes.",
    );
  return out;
}

export function improve(p, style, fill = true) {
  if (!Object.hasOwn(collections, style)) throw Error("Choose a listed style.");
  const q = structuredClone(p),
    f = q.floors[q.active],
    before = f.items.length;
  if (
    fill &&
    f.walls.length &&
    f.walls.length <= 300 &&
    f.rooms.length &&
    Math.max(f.w, f.d) >= 5 &&
    f.walls.every((v) => length(v) < Math.max(f.w, f.d) * 2)
  ) {
    const zones = suggest(f).filter(
      (z) => z.use !== "Unassigned" && z.w > 4 && z.d > 4,
    );
    for (const z of zones) {
      const contents = f.items.filter(
        (a) => Math.abs(a.x - z.x) < z.w / 2 && Math.abs(a.y - z.y) < z.d / 2,
      );
      if (contents.some((a) => !["Rug", "Plant", "Lamp"].includes(a.type)))
        z.accents = new Set(contents.map((a) => a.type));
    }
    decorate(f, zones);
  }
  dress(q, style);
  const added = f.items.length - before;
  return {
    project: q,
    notes: [
      collections[style].idea,
      added
        ? `I added ${added} pieces in labelled rooms on ${f.name}. Existing furniture stays in place.`
        : fill
          ? "I found no more suitable labelled rooms to furnish. Existing pieces stay in place."
          : "I kept the furniture arrangement and changed the palette.",
      ...review(f),
    ],
  };
}

const minimum = { Bedroom: 10, Kitchen: 8.5, Bath: 6.5, Study: 7, Pooja: 6 };
const sum = (a) => a.reduce((n, k) => n + minimum[k], 0);
// Search two wings, balancing room depth and keeping the kitchen next to dining.
function divide(b) {
  const rooms = [
    ...Array(b.beds).fill("Bedroom"),
    ...Array(b.baths).fill("Bath"),
  ];
  if (b.extra !== "None") rooms.push(b.extra);
  let best = Infinity,
    wings;
  for (let i = 1; i < 2 ** rooms.length; i++) {
    const a = ["Kitchen"],
      c = [];
    rooms.forEach((k, j) => ((1 << j) & i ? c : a).push(k));
    const score =
      Math.max(sum(a), sum(c)) +
      0.28 * Math.abs(sum(a) - sum(c)) +
      (b.baths === 2 && (!a.includes("Bath") || !c.includes("Bath")) ? 2 : 0);
    if (score < best) {
      wings = [a, c];
      best = score;
    }
  }
  const order = { Kitchen: 0, Study: 1, Pooja: 1, Bath: 2, Bedroom: 3 };
  return wings.map((v) => v.sort((a, b) => order[a] - order[b]));
}
export function concept(b) {
  const { w, d, beds, baths, style, extra, priority, facing } = b;
  if (
    !Number.isInteger(beds) ||
    beds < 1 ||
    beds > 4 ||
    !Number.isInteger(baths) ||
    baths < 1 ||
    baths > 3
  )
    throw Error(
      "I can fit 1–4 bedrooms and 1–3 bathrooms. Choose a count in that range.",
    );
  if (
    !Number.isFinite(w) ||
    !Number.isFinite(d) ||
    Math.min(w, d) < 24 ||
    Math.max(w, d) > 90 ||
    Math.min(w, d) > 60
  )
    throw Error(
      "Use a rectangular footprint with a short side of 24–60 ft and a long side up to 90 ft.",
    );
  if (
    !Object.hasOwn(collections, style) ||
    !["Study", "Pooja", "None"].includes(extra) ||
    !["North", "South", "East", "West"].includes(facing)
  )
    throw Error("Select a listed style, extra room and direction.");
  const wide = w > d,
    W = Math.min(w, d),
    D = Math.max(w, d);
  const f = level("Ground floor", W, D),
    q = create(f),
    wings = divide(b);
  const required = Math.max(...wings.map(sum)),
    minFront = wide ? 14 : 11;
  if (D < required + minFront)
    throw Error(
      `This split needs about ${Math.ceil(required + minFront)} ft on the longer side. Try fewer rooms or a deeper footprint.`,
    );
  const social = priority === "Lounge";
  const front = round(
    clamp(
      (D - required - minFront) * (social ? 0.58 : 0.19) + minFront,
      minFront,
      Math.min(D - required, wide ? 24 : 22),
    ),
  );
  const aisle = clamp(W * 0.14, 4, 5.5),
    half = round((W - aisle) / 2),
    right = W - half;
  const zones = [];
  function zone(use, x, y, width, depth) {
    let n = zones.filter((a) => a.use === use).length + 1;
    let name =
      use === "Bedroom"
        ? n === 1
          ? "Main bedroom"
          : "Bedroom " + n
        : use === "Bath"
          ? "Bath " + n
          : use;
    const r = { x: round(x + width / 2), y: round(y + depth / 2), name };
    f.rooms.push(r);
    zones.push({ ...r, w: width, d: depth, use, rect: 1 });
  }
  function edge(x, y, x2, y2, ...ops) {
    const v = wall(x, y, x2, y2);
    v.open = ops;
    f.walls.push(v);
  }
  const windowAt = (t, a = 5) => opening("Window", t, a);
  const entry = (t) => opening("Door", t, 3.6);
  const start = wide ? 4.1 : 0;
  if (!social) wings.reverse();
  edge(
    0,
    0,
    W,
    0,
    windowAt(half / 2),
    windowAt(W - half / 2),
    ...(wide ? [] : [entry(W / 2)]),
  );
  edge(0, D, W, D, windowAt(half / 2), windowAt(W - half / 2));
  for (const [i, wing] of wings.entries()) {
    const inside = i ? right : half,
      outside = i ? W : 0,
      left = i ? right : 0;
    const use = wing.includes("Kitchen") ? "Dining" : "Living room";
    zone(use, left, start, half, front - start);
    edge(
      outside,
      0,
      outside,
      front,
      ...(wide && !i
        ? [entry(2.35), windowAt(front * 0.68, 4)]
        : [windowAt(front / 2)]),
    );
    const surplus = D - front - sum(wing);
    const weight = (k) =>
      k === "Bedroom" ? 2.4 : k === "Kitchen" ? 1.4 : k === "Bath" ? 0.55 : 1;
    const total = wing.reduce((n, k) => n + weight(k), 0);
    let y = front;
    for (const [j, k] of wing.entries()) {
      const bottom =
        j === wing.length - 1
          ? D
          : round(y + minimum[k] + (surplus * weight(k)) / total);
      const size = bottom - y;
      edge(left, y, left + half, y);
      edge(
        inside,
        y,
        inside,
        bottom,
        opening("Door", k === "Bedroom" ? size - 2.15 : size / 2, 3),
      );
      edge(
        outside,
        y,
        outside,
        bottom,
        windowAt(size / 2, Math.min(k === "Bath" ? 2.5 : 5.5, size - 2)),
      );
      zone(k, left, y, half, size);
      y = bottom;
    }
  }
  decorate(f, zones);
  if (wide) {
    // Transpose the drawing to keep the specified entrance on the upper edge.
    f.w = w;
    f.d = d;
    for (const a of [...f.walls, ...f.items, ...f.rooms, ...zones]) {
      [a.x, a.y] = [a.y, a.x];
      if (a.x2 !== undefined) [a.x2, a.y2] = [a.y2, a.x2];
      if (a.angle !== undefined) a.angle = -90 - a.angle;
      if (a.use) [a.w, a.d] = [a.d, a.w];
    }
  }
  q.north = { North: 0, East: -90, South: 180, West: 90 }[facing];
  q.name = style + " · " + beds + " BHK";
  q.labels = true;
  dress(q, style);
  parseProject(JSON.stringify(q));
  return {
    project: q,
    zones,
    notes: [
      `I placed the ${facing.toLowerCase()} entrance at the top. The ${round(aisle - 0.45)} ft central passage connects every enclosed room to the open living and dining area.`,
      `I kept the kitchen beside dining and put bedrooms toward the back of the passage. The ${social ? "lounge" : "bedroom"} option gives ${social ? "the open area" : "private rooms"} first choice of spare depth.`,
      collections[style].idea,
      ...review(f),
    ],
  };
}

// Answer questions about the visible draft without applying changes.
export function respond(text, q, zones) {
  const s = text.toLowerCase().trim(),
    f = q.floors[q.active];
  if (
    !/^(what|how|why|which|where|tell me|explain|compare|is there|are there|show me)\b/.test(
      s,
    )
  )
    return "";
  const openings = f.walls.flatMap((v) => v.open),
    windows = openings.filter((v) => v.type === "Window").length;
  if (/door|window|daylight|ventilat|improve|check/.test(s)) {
    const warnings = review(f);
    return (
      `I count ${openings.length - windows} doors and ${windows} windows on ${f.name}. ` +
      (warnings.join(" ") ||
        "No furniture overlaps the doorway zones I checked. Confirm door swings, daylight and ventilation on site.")
    );
  }
  if (/size|large|area|footprint|dimension|big|sq\.?\s*ft/.test(s)) {
    const kind = /bed|bath|living|kitchen|pooja|dining|study/.exec(s)?.[0];
    if (kind) {
      const matches = zones?.filter((z) => z.name.toLowerCase().includes(kind));
      if (!matches?.length)
        return "I don’t have a measured zone for that room. Use Measure in 2D to verify it.";
      return (
        matches
          .map((z) => z.name + " ≈ " + round(z.w) + " × " + round(z.d) + " ft")
          .join(" · ") + ". These are approximate zone dimensions."
      );
    }
    return `The ${round(f.w)} × ${round(f.d)} ft rectangle covers ${round(f.w * f.d)} sq ft. This includes walls and circulation. Usable space will be smaller.`;
  }
  if (/compare|layout|option|prefer|difference|privacy|design/.test(s)) {
    return zones
      ? "A puts dining on the kitchen side and gives more depth to the shared area when space permits. B swaps the wings and reserves more of the spare depth for enclosed rooms. Try B for a quieter bedroom wing."
      : "I preserve the current walls and openings. Choose New concept to compare two layouts. You can save a proposal separately before using it.";
  }
  if (/style|palette|colou?r|finish|material|premium|luxur/.test(s))
    return (
      `This draft uses ${q.finish.toLowerCase()} flooring. ` +
      Object.values(collections).find((v) => v.finish === q.finish).idea
    );
  if (/rooms?|bed|bath/.test(s))
    return f.rooms.length
      ? "I see these room labels on this floor: " +
          f.rooms
            .slice(0, 16)
            .map((a) => a.name)
            .join(", ") +
          "."
      : "No rooms are labelled. Add room labels in 2D to guide furnishing.";
  return "";
}
