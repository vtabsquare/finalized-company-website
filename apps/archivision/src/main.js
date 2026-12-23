import { openDesigner } from "./designer.js";
import { tour, generateRooms } from "./tour.js";
import { dae, geometry } from "./outputs.js";
import "./app.css";
import { suggest, layout } from "./layout.js";
import {
  createElement,
  Box,
  Scan,
  Footprints,
  Layers,
  ChevronDown,
  Undo2,
  Redo2,
  Upload,
  Download,
  MousePointer2,
  BrickWall,
  DoorOpen,
  PanelsTopLeft,
  Sofa,
  PaintBucket,
  Ruler,
  Minus,
  Plus,
  Maximize,
  RotateCw,
  Fullscreen,
  Sun,
  Moon,
  SlidersHorizontal,
  CircleCheck,
  CircleHelp,
  X,
  Trash2,
  Copy,
  Check,
  FileJson,
  Image,
  FileDown,
  FolderOpen,
  Pencil,
  SquarePlus,
  ScanText,
  Tag,
  Settings2,
  RefreshCw,
  MoveUp,
  MoveDown,
  MoveLeft,
  MoveRight,
  FileImage,
  Camera,
  Calculator,
  Video,
  PackageOpen,
  Hand,
  House,
  ArrowLeftRight,
  Save,
  Printer,
  SquareDashed,
  Compass,
  Sparkles,
} from "lucide";
import {
  demo,
  level,
  create,
  wall,
  opening,
  valid,
  spans,
  item,
  catalog,
  length,
  project,
  clamp,
  round,
  rescale,
  parseProject,
} from "./model.js";
import { readDXF, raster, scan, recognize } from "./detect.js";
import { viewer } from "./view.js";
import { glb, materialMap } from "./scene.js";
const $ = (id) => document.getElementById(id),
  $$ = (s) => document.querySelectorAll(s),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const icon = (n) => {
  let a = createElement(n);
  a.classList.add("lucide");
  return a.outerHTML;
};
const on = (id, fn) => {
  if ($(id)) $(id).onclick = fn;
};
const btn = (id, i, t, active = false) =>
  '<button id="' +
  id +
  '" class="' +
  (active ? "active" : "") +
  '" title="' +
  t +
  '" aria-label="' +
  t +
  '">' +
  icon(i) +
  "</button>";
const action = (id, i, t, sub = "") =>
  '<button class="action" id="' +
  id +
  '">' +
  icon(i) +
  "<span>" +
  esc(t) +
  (sub ? "<small>" + esc(sub) + "</small>" : "") +
  "</span></button>";
const field = (id, t, v, type = "number") =>
  '<label class="field">' +
  t +
  '<input id="' +
  id +
  '" type="' +
  type +
  '" ' +
  (type === "number" ? 'step="any"' : 'maxlength="68"') +
  ' value="' +
  esc(v) +
  '"></label>';
const toggle = (id, t, v) =>
  '<label class="switch">' +
  t +
  '<input type="checkbox" role="switch" id="' +
  id +
  '" ' +
  (v ? "checked" : "") +
  "></label>";
const grid = (s) => '<div class="grid mt">' + s + "</div>",
  block = (s) => '<div class="block">' + s + "</div>",
  submit = (s) => '<button class="primary full mt" id="go">' + s + "</button>";
const title = (t) =>
  '<div class="between"><h2>' +
  esc(t) +
  "</h2>" +
  btn("dismiss", X, "Close") +
  "</div>";
const mod = $("modal"),
  canvas = $("plan"),
  ctx = canvas.getContext("2d"),
  panel = document.querySelector("aside");
function dialog(t, html) {
  mod.innerHTML = title(t) + '<div class="body">' + html + "</div>";
  if (!mod.open) mod.showModal();
  on("dismiss", () => mod.close());
}
let timer;
function note(s) {
  clearTimeout(timer);
  $("notice").textContent = s;
  timer = setTimeout(() => ($("notice").textContent = ""), 3600);
}
function error(s) {
  if (mod.open) {
    let a = mod.querySelector(".error") || document.createElement("p");
    a.className = "error danger mt";
    a.textContent = s;
    mod.append(a);
  } else note(s);
}
function safe(fn) {
  return async () => {
    try {
      await fn();
    } catch (e) {
      error(e.message);
    }
  };
}
const save = (data, name, type = "application/octet-stream") => {
  let a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    data instanceof Blob ? data : new Blob([data], { type }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
let p = demo(),
  f = p.floors[0],
  mode = 1,
  tool = "Select",
  sel = null,
  start = null,
  drag = null,
  cursor = null,
  old = [],
  future = [],
  addMode = false;
let base = 1,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
  bg = null,
  src = "",
  placing = "",
  guided = false;
let stacked = false;
try {
  let stored = window.avStorage.restore();
  if (stored) {
    p = parseProject(stored);
    f = p.floors[p.active];
  }
} catch {}
const F = () => p.floors[p.active];
const view = viewer($("world"), (data) => {
  if (mode !== 1) return;
  sel =
    data.item != null
      ? { k: "items", i: data.item }
      : data.wall != null
        ? { k: "walls", i: data.wall }
        : null;
  inspect();
  if (sel) showPanel();
});
const maps = Object.fromEntries(
  ["Oak", "Walnut", "Stone"].map((key) => [
    key,
    materialMap(key).toDataURL("image/jpeg", 0.72),
  ]),
);
function snapshot() {
  old.push(structuredClone(p));
  if (old.length > 45) old.shift();
  future = [];
}
function persist() {
  $("name").textContent = p.name;
  $("undo").disabled = !old.length;
  $("redo").disabled = !future.length;
  try {
    window.avStorage.save(JSON.stringify(p));
    $("saved").innerHTML = icon(CircleCheck) + " Saved locally";
  } catch {
    $("saved").textContent = "Export to save";
  }
}
function history(back) {
  stacked = false;
  let a = back ? old : future,
    b = back ? future : old;
  if (!a.length) return;
  b.push(p);
  p = a.pop();
  sel = null;
  start = null;
  tool = "Select";
  refresh(true);
}
function change(fn, reset = false) {
  snapshot();
  try {
    fn();
    parseProject(JSON.stringify(p));
  } catch (e) {
    p = old.pop();
    f = F();
    sel = null;
    error(e.message);
    refresh();
    return;
  }
  refresh(reset);
}
function showPanel() {
  panel.classList.add("open");
}
function switchView(n, selected = "Select", stack = false) {
  stacked = stack;
  start = null;
  drag = null;
  tool = selected;
  sel = null;
  mode = n;
  panel.classList.remove("open");
  refresh(true);
}
function refresh(reset = false) {
  f = F();
  if (mode !== 1 || p.floors.length < 2) stacked = false;
  persist();
  controls();
  inspect();
  $("world").hidden = mode === 0;
  canvas.hidden = mode !== 0;
  $("labels").innerHTML =
    mode === 1 && !stacked && p.labels
      ? f.rooms.map((a) => "<span>" + esc(a.name) + "</span>").join("")
      : "";
  if (mode === 0) {
    view.stop();
    if (reset) fitPlan();
    drawPlan();
    $("needle").style.transform = "rotate(" + p.north + "deg)";
  } else view.update(p, f, mode === 2, reset, stacked);
}
function controls() {
  $("levels").innerHTML =
    '<button id="floor">' +
    icon(Layers) +
    (stacked ? "All floors" : esc(f.name)) +
    icon(ChevronDown) +
    "</button>";
  on("floor", floors);
  $("views").innerHTML = ["2D Plan", "3D View", "Walkthrough"]
    .map(
      (t, i) =>
        '<button id="v' +
        i +
        '" class="' +
        (i === mode ? "active" : "") +
        '">' +
        icon([Scan, Box, Footprints][i]) +
        t +
        "</button>",
    )
    .join("");
  [0, 1, 2].forEach((i) => on("v" + i, () => switchView(i)));
  const tools = {
    Select: MousePointer2,
    Pan: Hand,
    Wall: BrickWall,
    Door: DoorOpen,
    Window: PanelsTopLeft,
    Furniture: Sofa,
    Label: Tag,
    Measure: Ruler,
    Finishes: PaintBucket,
  };
  $("toolbox").innerHTML =
    mode === 2 || stacked
      ? ""
      : Object.entries(tools)
          .map(
            ([k, i]) =>
              (["Wall", "Measure"].includes(k) ? "<hr>" : "") +
              btn("tool" + k, i, k, tool === k),
          )
          .join("");
  Object.keys(tools).forEach((k) =>
    on("tool" + k, () => {
      if (k === "Finishes") {
        sel = null;
        tool = "Select";
        inspect();
        showPanel();
        return;
      }
      if (k === "Furniture") {
        furnish();
        return;
      }
      if (k === "Select" && mode === 1) {
        sel = null;
        inspect();
        return;
      }
      if (mode !== 0) switchView(0, k);
      else {
        tool = k;
        sel = null;
        start = null;
        controls();
        inspect();
        drawPlan();
      }
    }),
  );
  $("zoom").innerHTML =
    btn("minus", Minus, "Zoom out") +
    '<span id="zoomVal">100%</span>' +
    btn("plus", Plus, "Zoom in") +
    '<span class="divider"></span>' +
    btn("fit", Scan, "Fit to view") +
    (mode === 1 ? btn("rotate", RotateCw, "Rotate 45°") : "") +
    btn("expand", Fullscreen, "Full screen");
  on("plus", () => zoomBy(1.18));
  on("minus", () => zoomBy(1 / 1.18));
  on("fit", () => {
    if (mode) view.fit();
    else {
      fitPlan();
      drawPlan();
    }
  });
  on("rotate", view.rotate);
  on(
    "expand",
    safe(async () =>
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen(),
    ),
  );
  $("walkpad").innerHTML =
    mode === 2
      ? [MoveLeft, MoveUp, MoveDown, MoveRight]
          .map((i, j) =>
            btn("pad" + j, i, ["Left", "Forward", "Back", "Right"][j]),
          )
          .join("")
      : "";
  if (mode === 2)
    ["KeyA", "KeyW", "KeyS", "KeyD"].forEach((k, i) => {
      let a = $("pad" + i);
      a.onpointerdown = (e) => {
        a.setPointerCapture(e.pointerId);
        view.key(k, true);
      };
      a.onpointerup = a.onlostpointercapture = () => view.key(k, false);
    });
  $("hint").textContent =
    mode === 2
      ? "Drag to look around  ·  WASD or arrow keys to move"
      : mode === 1
        ? "Drag to orbit   ·   Right-drag to pan   ·   Scroll to zoom"
        : {
            Select:
              "Select or drag an object   ·   Scroll to zoom   ·   Right-drag to pan",
            Pan: "Drag to pan   ·   Scroll to zoom",
            Wall: "Click two endpoints   ·   Shift for a free angle   ·   Esc to finish",
            Measure: "Select two points to measure or set the scale",
            Door: "Click a wall to place a door",
            Window: "Click a wall to place a window",
            Label: "Click to add a room label",
            Furniture: "Click to place " + placing,
          }[tool];
}
function zoomBy(m) {
  if (mode) view.zoom(m);
  else {
    zoom = clamp(zoom * m, 0.15, 18);
    drawPlan();
  }
}
function current() {
  if (!sel) return null;
  let a = f[sel.k][sel.i];
  return sel.j == null ? a : a.open[sel.j];
}
function inspect() {
  const ins = $("inspector"),
    top =
      '<div class="between"><h2>' +
      (sel
        ? esc(current()?.type || (sel.k === "walls" ? "Wall" : "Room label"))
        : "Scene settings") +
      "</h2>" +
      (sel
        ? btn("clearSel", X, "Deselect")
        : '<button class="flat" id="settings" title="Project settings">' +
          icon(SlidersHorizontal) +
          "</button>") +
      "</div>";
  let a = current();
  if (stacked) {
    ins.innerHTML =
      block(
        '<h2>All floors</h2><p class="mt">Full-height model with all levels aligned at the upper-left plan origin.</p>',
      ) +
      block(
        action("front", House, "Front elevation") +
          action("back3D", Layers, "Return to " + f.name),
      );
    on("front", view.front);
    on("back3D", () => switchView(1));
    return;
  }
  if (a) {
    const props =
      sel.j != null
        ? { at: "Centre (ft)", width: "Width (ft)" }
        : sel.k === "walls"
          ? {
              x: "Start X",
              y: "Start Y",
              x2: "End X",
              y2: "End Y",
              thick: "Thickness (ft)",
            }
          : sel.k === "items"
            ? {
                x: "X (ft)",
                y: "Y (ft)",
                w: "Width (ft)",
                d: "Depth (ft)",
                angle: "Angle (°)",
                color: "Colour",
              }
            : { name: "Label", x: "X (ft)", y: "Y (ft)" };
    ins.innerHTML =
      block(
        top +
          grid(
            Object.entries(props)
              .map(([k, t]) =>
                field(
                  "attr" + k,
                  t,
                  typeof a[k] === "number" ? round(a[k]) : a[k],
                  k === "color" ? "color" : k === "name" ? "text" : "number",
                ),
              )
              .join(""),
          ) +
          (a.open
            ? '<p class="mt">Length · ' +
              round(length(a)) +
              " ft</p>" +
              a.open
                .map((o, i) =>
                  action(
                    "op" + i,
                    DoorOpen,
                    o.type + " · " + round(o.width) + " ft",
                    "Edit opening",
                  ),
                )
                .join("")
            : "") +
          '<div class="row mt"><button class="outline danger" id="del">' +
          icon(Trash2) +
          "Delete</button>" +
          (sel.k === "items"
            ? '<button class="outline" id="dup">' + icon(Copy) + "Copy</button>"
            : "") +
          '</div><button class="primary full mt" id="endEdit">Done</button>',
      ) +
      block(
        "<p>Coordinates are measured in feet from the top left of the plan. Drag objects or wall endpoints in 2D Plan.</p>",
      );
    for (let k in props)
      $("attr" + k).onchange = (e) =>
        change(() => {
          let value =
            typeof a[k] === "number" ? Number(e.target.value) : e.target.value;
          a[k] = value;
          if (sel.k === "walls" && !valid(f.walls[sel.i]))
            throw Error(
              "The opening must fit within the wall without overlapping another opening.",
            );
        });
    a.open?.forEach((o, j) =>
      on("op" + j, () => {
        sel.j = j;
        inspect();
      }),
    );
    on("del", remove);
    on("dup", () =>
      change(() => {
        f.items.push({ ...a, x: a.x + 1, y: a.y + 1 });
        sel.i = f.items.length - 1;
      }),
    );
    ["endEdit", "clearSel"].forEach((id) =>
      on(id, () => {
        sel = null;
        panel.classList.remove("open");
        inspect();
        if (!mode) drawPlan();
      }),
    );
    return;
  }
  const stat = (a, b) =>
    '<div class="stat"><small>' + a + "</small><b>" + b + "</b></div>";
  const colors = ["#faf9f5", "#e6dbc8", "#c2c9bc", "#a5b2be", "#585c63"];
  ins.innerHTML =
    block(
      top +
        grid(
          stat(
            "Floor area",
            Math.round(f.w * f.d).toLocaleString("en-IN") + " ft²",
          ) + stat("Wall height", round(f.h) + " ft"),
        ),
    ) +
    block(
      '<div class="creative"><button id="playTour" class="primary full">' +
        icon(Footprints) +
        'Guided walkthrough</button><div class="compact"><button id="still">' +
        icon(Camera) +
        'Render</button><button id="video">' +
        icon(Video) +
        'Video</button></div><button class="full outline" id="sketch">' +
        icon(PackageOpen) +
        "Export to SketchUp</button></div>",
    ) +
    (mode === 0 && f.image
      ? block(
          '<h3>Source plan</h3><label class="range">Opacity<input type="range" id="opacity" value="' +
            f.opacity * 100 +
            '"></label>' +
            action("scale", Ruler, "Calibrate scale") +
            action("ocr", ScanText, "Read text & dimensions") +
            action("rescan", RefreshCw, "Detect walls again"),
        )
      : "") +
    block(
      '<h3>Materials</h3><div class="sub">Flooring</div><div class="floors">' +
        Object.keys(maps)
          .map(
            (k) =>
              '<button id="' +
              k +
              '" class="' +
              (p.finish === k ? "chosen" : "") +
              '"><img alt="" src="' +
              maps[k] +
              '">' +
              k +
              "</button>",
          )
          .join("") +
        '</div><div class="sub">Wall colour</div><div class="swatches">' +
        colors
          .map(
            (v, i) =>
              '<button aria-label="' +
              ["Porcelain", "Sand", "Sage", "Mist", "Graphite"][i] +
              '" class="swatch ' +
              (p.paint === v ? "chosen" : "") +
              '" style="background:' +
              v +
              '" id="paint' +
              i +
              '"></button>',
          )
          .join("") +
        '<label class="swatch custom ' +
        (!colors.includes(p.paint) ? "chosen" : "") +
        '">' +
        icon(Plus) +
        '<input aria-label="Custom wall colour" type="color" id="paint" value="' +
        p.paint +
        '"></label></div>',
    ) +
    block(
      '<div class="between"><h3>Daylight</h3><span class="muted" id="intensity">' +
        p.light +
        '%</span></div><div class="range">' +
        icon(Moon) +
        '<input aria-label="Daylight" type="range" id="light" value="' +
        p.light +
        '">' +
        icon(Sun) +
        "</div>",
    ) +
    block(
      "<h3>Display</h3>" +
        toggle("furniture", "Furniture", p.furniture) +
        toggle("cut", "Cutaway walls", p.cut) +
        toggle("labelsToggle", "Room labels", p.labels) +
        toggle("dims", "2D dimensions", p.dimensions),
    ) +
    block(
      '<button class="outline full" id="addF">' +
        icon(Sofa) +
        'Add furniture</button><button class="full" id="auto">' +
        icon(Scan) +
        'Find rooms & furnish</button><button class="full" id="estimate">' +
        icon(Calculator) +
        'Cost estimate</button><button class="full dismiss" id="closeP">Close panel</button>',
    );
  on("closeP", () => panel.classList.remove("open"));
  on("auto", autoRooms);
  on("playTour", () => startTour(false));
  on("still", renderRoom);
  on("video", () => startTour(true));
  on("sketch", exportDae);
  on("estimate", estimate);
  on("settings", settings);
  on("addF", furnish);
  Object.keys(maps).forEach((k) => on(k, () => change(() => (p.finish = k))));
  colors.forEach((v, i) => on("paint" + i, () => change(() => (p.paint = v))));
  $("paint").onchange = (e) => change(() => (p.paint = e.target.value));
  $("light").oninput = (e) =>
    ($("intensity").textContent = e.target.value + "%");
  $("light").onchange = (e) => change(() => (p.light = +e.target.value));
  for (let [k, key] of Object.entries({
    furniture: "furniture",
    cut: "cut",
    labelsToggle: "labels",
    dims: "dimensions",
  }))
    $(k).onchange = (e) =>
      change(() => {
        p[key] = e.target.checked;
        if (key === "dimensions" && p.dimensions) {
          mode = 0;
          tool = "Select";
          start = null;
        }
      }, key === "dimensions");
  if ($("opacity")) {
    $("opacity").onchange = (e) =>
      change(() => (f.opacity = e.target.value / 100));
    on("scale", () => switchView(0, "Measure"));
    on("ocr", ocr);
    on("rescan", async () => {
      let c = document.createElement("canvas");
      c.width = bg.width;
      c.height = bg.height;
      c.getContext("2d").drawImage(bg, 0, 0);
      importPreview({ c }, null, 1, true);
    });
  }
}
function remove() {
  if (!sel) return;
  change(() => {
    if (sel.j != null) f.walls[sel.i].open.splice(sel.j, 1);
    else f[sel.k].splice(sel.i, 1);
    sel = null;
  });
}
function furnish() {
  dialog(
    "Add furniture",
    "<p>Choose an object, then click its position on the 2D plan.</p>" +
      grid(
        Object.keys(catalog)
          .map(
            (k) =>
              '<button id="put' + k + '" class="outline">' + k + "</button>",
          )
          .join(""),
      ),
  );
  Object.keys(catalog).forEach((k) =>
    on("put" + k, () => {
      mod.close();
      placing = k;
      switchView(0, "Furniture");
    }),
  );
}
function settings() {
  dialog(
    "Project settings",
    field("titleText", "Project name", p.name, "text") +
      grid(
        field("levelText", "Floor name", f.name, "text") +
          field("height", "Wall height (ft)", f.h) +
          field("width", "Plan width (ft)", round(f.w)) +
          field("depth", "Plan depth (ft)", round(f.d)) +
          field("northVal", "North offset (°)", p.north),
      ) +
      '<p class="mt">Plan width and depth set the slab bounds. Use Measure to rescale an existing drawing and its walls.</p>' +
      submit("Apply settings"),
  );
  on("go", () => {
    let w = +$("width").value,
      d = +$("depth").value,
      h = +$("height").value;
    if (w < 1 || w > 1000 || d < 1 || d > 1000 || h < 2 || h > 40)
      return error("Sides must be 1–1,000 ft and height 2–40 ft.");
    mod.close();
    change(() => {
      p.name = $("titleText").value.trim() || p.name;
      f.name = $("levelText").value.trim() || f.name;
      f.h = h;
      f.w = w;
      f.d = d;
      p.north = +$("northVal").value % 360;
    }, true);
  });
}
function floors() {
  dialog(
    "Floors",
    (p.floors.length > 1
      ? action("stack", House, "View all floors in 3D")
      : "") +
      '<div class="list">' +
      p.floors
        .map((a, i) =>
          action(
            "level" + i,
            i === p.active ? Check : Layers,
            a.name,
            round(a.w) + " × " + round(a.d) + " ft",
          ),
        )
        .join("") +
      "</div>" +
      action("newLevel", Plus, "Add blank floor") +
      action("copyLevel", Copy, "Duplicate this floor") +
      action("addImage", Upload, "Import another floor") +
      action("editLevel", Pencil, "Edit floor settings") +
      (p.floors.length > 1
        ? action("dropLevel", Trash2, "Remove this floor")
        : ""),
  );
  on("stack", () => {
    mod.close();
    switchView(1, "Select", true);
  });
  p.floors.forEach((a, i) =>
    on("level" + i, () => {
      p.active = i;
      mod.close();
      switchView(mode);
    }),
  );
  function add(a) {
    mod.close();
    change(() => {
      p.floors.push(a);
      p.active = p.floors.length - 1;
      sel = null;
      start = null;
      mode = 0;
      tool = "Select";
    }, true);
  }
  on("newLevel", () => add(level("Floor " + p.floors.length, f.w, f.d)));
  on("copyLevel", () => add({ ...structuredClone(f), name: f.name + " copy" }));
  on("addImage", () => importDialog(true));
  on("editLevel", settings);
  on("dropLevel", () => {
    mod.close();
    change(() => {
      p.floors.splice(p.active, 1);
      p.active = 0;
      sel = null;
    }, true);
  });
}
function estimate() {
  let area = p.floors.reduce((sum, a) => sum + a.w * a.d, 0);
  dialog(
    "Cost estimate",
    "<p>All floor rectangles, including open terraces, total " +
      round(area) +
      " ft². Enter your own blended rate for an indicative budget.</p>" +
      grid(
        field("area", "Chargeable area (ft²)", Math.round(area)) +
          field("rate", "Rate (₹ per ft²)", p.rate),
      ) +
      '<h2 id="cost" class="mt"></h2><p class="mt">The initial rate is an example. Adjust for open areas and local quotes. This calculation excludes any costs outside your rate.</p>' +
      submit("Save rate"),
  );
  let run = () =>
    ($("cost").textContent =
      "₹" +
      Math.round(
        Math.max(0, +$("area").value * +$("rate").value),
      ).toLocaleString("en-IN"));
  $("area").oninput = $("rate").oninput = run;
  run();
  on("go", () => {
    mod.close();
    change(() => (p.rate = +$("rate").value));
  });
}

function fitPlan() {
  zoom = 1;
  offsetX = offsetY = 0;
}
function trans() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  base =
    Math.min(
      (w - (w > 680 ? 176 : 54)) / f.w,
      Math.max(80, h - (w > 680 ? 212 : 285)) / f.d,
    ) * zoom;
  return [(w - f.w * base) / 2 + offsetX, (h - f.d * base) / 2 + offsetY];
}
function drawPlan() {
  if (mode !== 0) return;
  const [x, y] = trans(),
    dpr = Math.min(devicePixelRatio, 2),
    s = base;
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * x, dpr * y);
  if (src !== f.image) {
    src = f.image;
    bg = null;
    if (src) {
      let pic = new window.Image();
      pic.onload = () => {
        if (pic.src === src) {
          bg = pic;
          drawPlan();
        }
      };
      pic.src = src;
    }
  }
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, f.w, f.d);
  if (bg) {
    ctx.globalAlpha = f.opacity;
    ctx.drawImage(bg, 0, 0, f.w, f.d);
    ctx.globalAlpha = 1;
  }
  function line(a, b, c, d, col, t) {
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
    ctx.strokeStyle = col;
    ctx.lineWidth = t;
    ctx.stroke();
  }
  function text(t, x, y, col = "#4a536a") {
    ctx.font = "550 " + 12 / s + "px Inter, Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let w = ctx.measureText(t).width;
    ctx.fillStyle = "#fffffff0";
    ctx.fillRect(x - w / 2 - 4 / s, y - 9 / s, w + 8 / s, 18 / s);
    ctx.fillStyle = col;
    ctx.fillText(t, x, y);
  }
  if (!bg) {
    for (let i = 0; i < f.w; i += s > 8 ? 1 : 5)
      line(i, 0, i, f.d, "#eef0f4", 0.8 / s);
    for (let j = 0; j < f.d; j += s > 8 ? 1 : 5)
      line(0, j, f.w, j, "#eef0f4", 0.8 / s);
  }
  ctx.strokeStyle = "#c5c9d5";
  ctx.lineWidth = 1 / s;
  ctx.strokeRect(0, 0, f.w, f.d);
  if (p.furniture)
    for (let a of f.items) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate((a.angle * Math.PI) / 180);
      ctx.fillStyle = a.color + "bc";
      ctx.fillRect(-a.w / 2, -a.d / 2, a.w, a.d);
      ctx.strokeStyle = a === current() ? "#5645ff" : "#756452";
      ctx.lineWidth = (a === current() ? 3 : 1) / s;
      ctx.strokeRect(-a.w / 2, -a.d / 2, a.w, a.d);
      if (a.w * s > 42 && a.type !== "Rug") text(a.type, 0, 0);
      ctx.restore();
    }
  for (let [i, w] of f.walls.entries()) {
    let hot = sel?.k === "walls" && sel.i === i;
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.rotate(Math.atan2(w.y2 - w.y, w.x2 - w.x));
    for (let [a, b, k] of spans(w)) {
      let col = hot ? "#6048fa" : bg ? "#4e45cdd9" : "#343b48";
      if (!k) line(a, 0, b, 0, col, Math.max(w.thick, 2 / s));
      else if (k === "Window") {
        line(a, 0, b, 0, "#238dbd", w.thick);
        line(a, 0, b, 0, "white", w.thick * 0.46);
      } else {
        line(a, 0, a, a - b, "#a15f24", 0.13);
        ctx.beginPath();
        ctx.arc(a, 0, b - a, -Math.PI / 2, 0);
        ctx.strokeStyle = "#b59876";
        ctx.lineWidth = 1 / s;
        ctx.stroke();
      }
    }
    if ((p.dimensions && length(w) * s > 58) || hot)
      text(round(length(w)) + " ft", length(w) / 2, -14 / s);
    if (hot)
      for (let a of [0, length(w)]) {
        ctx.beginPath();
        ctx.arc(a, 0, 6 / s, 0, Math.PI * 2);
        ctx.fillStyle = "#6751ef";
        ctx.fill();
      }
    ctx.restore();
  }
  if (p.labels)
    for (let a of f.rooms)
      text(a.name, a.x, a.y, current() === a ? "#5c47ff" : "#181f33");
  text(round(f.w) + " ft", f.w / 2, -22 / s);
  text(round(f.d) + " ft", f.w + 23 / s, f.d / 2);
  if (start && cursor) {
    line(...start, ...cursor, "#6151ec", 2 / s);
    text(
      round(Math.hypot(cursor[0] - start[0], cursor[1] - start[1])) + " ft",
      cursor[0],
      cursor[1] - 15 / s,
    );
  }
  $("zoomVal").textContent = Math.round(zoom * 100) + "%";
}
function point(e) {
  let [x, y] = trans(),
    r = canvas.getBoundingClientRect(),
    a = (e.clientX - r.left - x) / base,
    b = (e.clientY - r.top - y) / base;
  if (tool === "Wall") {
    for (let w of f.walls)
      for (let [i, j] of [
        [w.x, w.y],
        [w.x2, w.y2],
      ])
        if (Math.hypot(a - i, b - j) < 10 / base) return [i, j];
    if (start && !e.shiftKey) {
      if (Math.abs(a - start[0]) < Math.abs(b - start[1])) a = start[0];
      else b = start[1];
    }
  }
  return [round(a), round(b)];
}
function nearest(x, y) {
  let i = -1,
    best = { d: Infinity };
  f.walls.forEach((w, j) => {
    let o = project(w, x, y);
    if (o.d < best.d) {
      i = j;
      best = o;
    }
  });
  return { ...best, i };
}
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onwheel = (e) => {
  e.preventDefault();
  zoomBy(e.deltaY > 0 ? 0.9 : 1.11);
};
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  let [x, y] = point(e);
  cursor = [x, y];
  if (e.button !== 0 || tool === "Pan") {
    drag = { pan: true, x: e.clientX, y: e.clientY, offsetX, offsetY };
    return;
  }
  if (tool === "Wall" || tool === "Measure") {
    if (!start) {
      start = [x, y];
      drawPlan();
      return;
    }
    let d = Math.hypot(x - start[0], y - start[1]),
      prev = start;
    start = null;
    if (d < 0.16) {
      drawPlan();
      return;
    }
    if (tool === "Wall") {
      change(() => f.walls.push(wall(...prev, x, y)));
      return;
    }
    drawPlan();
    dialog(
      "Measure & calibrate",
      "<p>The selected line measures " +
        round(d) +
        ' ft. Enter the known length to scale the whole drawing proportionally.</p><div class="mt">' +
        field("real", "Actual length (decimal feet)", round(d)) +
        "</div>" +
        submit("Set plan scale"),
    );
    on("go", () => {
      let factor = +$("real").value / d;
      mod.close();
      change(() => {
        rescale(f, factor);
        tool = "Select";
      }, true);
    });
    return;
  }
  let near = nearest(x, y),
    w = f.walls[near.i];
  if (["Door", "Window"].includes(tool)) {
    if (!w || near.d > Math.max(14 / base, w.thick))
      return note("Choose a solid section of a wall.");
    let width = Math.min(tool === "Door" ? 3 : 5, length(w) * 0.8),
      o = opening(tool, clamp(near.t, width / 2, length(w) - width / 2), width);
    if (!valid({ ...w, open: [...w.open, o] }))
      return note("Move away from the existing opening.");
    change(() => {
      w.open.push(o);
      sel = { k: "walls", i: near.i, j: w.open.length - 1 };
      tool = "Select";
    });
    showPanel();
    return;
  }
  if (tool === "Furniture") {
    change(() => {
      p.furniture = true;
      f.items.push(item(placing, x, y));
      sel = { k: "items", i: f.items.length - 1 };
      tool = "Select";
    });
    showPanel();
    return;
  }
  if (tool === "Label") {
    dialog(
      "Room label",
      field("labelName", "Name", "Living room", "text") + submit("Place label"),
    );
    on("go", () => {
      mod.close();
      change(() => {
        p.labels = true;
        f.rooms.push({ x, y, name: $("labelName").value });
        tool = "Select";
      });
    });
    return;
  }
  sel = null;
  let i = f.items.findLastIndex((a) => {
    let A = (-a.angle * Math.PI) / 180,
      u = x - a.x,
      v = y - a.y;
    return (
      Math.abs(u * Math.cos(A) - v * Math.sin(A)) <= a.w / 2 &&
      Math.abs(u * Math.sin(A) + v * Math.cos(A)) <= a.d / 2
    );
  });
  let j = f.rooms.findLastIndex(
    (a) => Math.abs(a.x - x) * base < 36 && Math.abs(a.y - y) * base < 10,
  );
  if (w && near.d < Math.max(w.thick / 2, 8 / base)) {
    sel = { k: "walls", i: near.i };
    let j = w.open.findIndex((a) => Math.abs(a.at - near.t) <= a.width / 2);
    if (j >= 0) sel.j = j;
  } else if (p.labels && j !== -1) sel = { k: "rooms", i: j };
  else if (p.furniture && i !== -1) sel = { k: "items", i };
  if (sel) {
    drag = {
      x,
      y,
      before: structuredClone(current()),
      end:
        sel.k !== "walls"
          ? 0
          : near.t * base < 12
            ? 1
            : (length(w) - near.t) * base < 12
              ? 2
              : 0,
    };
    if (innerWidth > 990) showPanel();
  }
  inspect();
  drawPlan();
};
canvas.onpointermove = (e) => {
  if (drag?.pan) {
    offsetX = drag.offsetX + e.clientX - drag.x;
    offsetY = drag.offsetY + e.clientY - drag.y;
    drawPlan();
    return;
  }
  cursor = point(e);
  if (drag && sel) {
    let [x, y] = cursor,
      b = drag.before,
      a = current(),
      dx = x - drag.x,
      dy = y - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) * base < 3) return;
    if (!drag.moved) {
      snapshot();
      drag.moved = true;
    }
    if (sel.j != null) {
      let w = f.walls[sel.i];
      a.at = clamp(project(w, x, y).t, a.width / 2, length(w) - a.width / 2);
    } else {
      if (drag.end !== 2) {
        a.x = round(b.x + dx);
        a.y = round(b.y + dy);
      }
      if (sel.k === "walls" && drag.end !== 1) {
        a.x2 = round(b.x2 + dx);
        a.y2 = round(b.y2 + dy);
      }
    }
  }
  if (start || drag) drawPlan();
};
canvas.onpointerup = canvas.onpointercancel = () => {
  if (drag?.moved) {
    try {
      parseProject(JSON.stringify(p));
      persist();
    } catch {
      p = old.pop();
      f = F();
      note("Move cancelled. Check the wall length and openings.");
    }
    inspect();
    drawPlan();
  } else if (drag && !drag.pan && sel && innerWidth <= 990) showPanel();
  drag = null;
};

function loadProject(q, m = 0) {
  snapshot();
  p = q;
  mod.close();
  switchView(m);
}
function putLevel(a, name) {
  if (!addMode) {
    let q = create(a);
    q.name = name.slice(0, 60) || "Imported house";
    loadProject(q);
  } else {
    mod.close();
    change(() => {
      a.name = "Floor " + p.floors.length;
      p.floors.push(a);
      p.active = p.floors.length - 1;
      sel = null;
      mode = 0;
      start = null;
      tool = "Select";
    }, true);
  }
}
function importDialog(add = false) {
  addMode = add;
  dialog(
    add ? "Import a floor" : "Import floor plan",
    '<button class="drop" id="pick">' +
      icon(Upload) +
      "Choose a file or drop it here<small>PNG, JPG, WebP, PDF, DXF" +
      (add ? "" : " or project JSON") +
      ' · 30 MB max</small></button><p class="mt">Use a clear top-down drawing. Review suggested walls and check a known dimension before using 3D View.</p><p class="mt">Files are processed in this browser.' +
      (add
        ? ""
        : " Export your current project first to keep a separate copy.") +
      "</p>",
  );
  mod
    .querySelector(".body")
    .insertAdjacentHTML(
      "beforeend",
      action(
        "trial",
        FileImage,
        "Try a sample floor plan",
        "Run detection on a 40 × 30 ft drawing",
      ),
    );
  on(
    "trial",
    safe(async () => {
      const res = await fetch("/example.png");
      await openFile(
        new File([await res.blob()], "Example plan.png", { type: "image/png" }),
      );
    }),
  );
  on("pick", () => $("file").click());
  $("pick").ondragover = (e) => e.preventDefault();
  $("pick").ondrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files[0]) openFile(e.dataTransfer.files[0]);
  };
}
$("file").onchange = (e) => {
  let file = e.target.files[0];
  e.target.value = "";
  if (file) openFile(file);
};
async function openFile(file, page = 1) {
  try {
    if (file.size > 30 * 1024 * 1024) throw Error("Choose a file under 30 MB.");
    if (/\.json$/i.test(file.name)) {
      if (addMode) throw Error("Choose a drawing to add a floor.");
      loadProject(parseProject(await file.text()), 1);
      return;
    }
    if (/\.dxf$/i.test(file.name)) {
      let data = await file.text();
      dialog(
        "DXF drawing",
        '<p>Import ASCII LINE and LWPOLYLINE segments as wall centre lines. Hide dimensions, fixtures and annotations in CAD before exporting.</p><select class="mt" id="units"><option value="0.003280839895">Millimetres</option><option value="3.280839895">Metres</option><option value="1">Feet</option><option value="0.08333333333">Inches</option></select>' +
          submit("Import drawing"),
      );
      on(
        "go",
        safe(() =>
          putLevel(readDXF(data, +$("units").value), file.name.split(".")[0]),
        ),
      );
      return;
    }
    dialog("Reading drawing", "<p>Preparing a local preview…</p>");
    let data = await raster(file, page);
    if (mod.open) importPreview(data, file, page);
  } catch (e) {
    error(e.message);
  }
}
function importPreview({ c, pages }, file, page = 1, retry = false) {
  dialog(
    "Review wall detection",
    '<canvas id="thumb"></canvas><div class="between"><strong id="count"></strong><small>Suggested walls in purple</small></div>' +
      (pages > 1
        ? '<label class="field mt">PDF page<input id="page" type="number" min="1" max="' +
          pages +
          '" value="' +
          page +
          '"></label>'
        : "") +
      (retry
        ? ""
        : grid(
            field("planWidth", "Full image width (ft)", addMode ? f.w : 40) +
              field("wallH", "Wall height (ft)", 10),
          )) +
      '<label class="range">Threshold<input id="threshold" type="range" min="30" max="235" value="132"></label><label class="range">Minimum length<input id="minPct" type="range" min="3" max="35" value="9"></label><p class="mt">' +
      (retry
        ? "This replaces current walls and openings. Furniture and labels stay in place."
        : "Width includes margins. Use the Measure tool after import to set an exact reference. Only horizontal and vertical lines are detected.") +
      "</p>" +
      (retry
        ? ""
        : '<button id="generate" class="primary full mt">' +
          icon(Box) +
          "Build furnished 3D home</button>") +
      (retry
        ? submit("Replace walls")
        : '<button id="go" class="outline full mt">Open in 2D editor</button>') +
      '<button class="full" id="trace">Trace manually</button>',
  );
  on(
    "generate",
    safe(() => done(false, true)),
  );
  let thumb = $("thumb"),
    ct = thumb.getContext("2d");
  thumb.width = c.width;
  thumb.height = c.height;
  const width = () => (retry ? f.w : +$("planWidth").value);
  function preview() {
    let w = width() || 40,
      walls = scan(c, w, +$("threshold").value, +$("minPct").value);
    ct.drawImage(c, 0, 0);
    ct.strokeStyle = "#8663ff";
    ct.lineWidth = Math.max(3, c.width / 255);
    for (let a of walls) {
      ct.beginPath();
      ct.moveTo((a.x * c.width) / w, (a.y * c.width) / w);
      ct.lineTo((a.x2 * c.width) / w, (a.y2 * c.width) / w);
      ct.stroke();
    }
    $("count").textContent = walls.length + " segments";
    return walls;
  }
  preview();
  for (let i of ["threshold", "minPct", "planWidth"])
    if ($(i)) $(i).oninput = preview;
  if ($("page"))
    $("page").onchange = (e) =>
      openFile(file, clamp(Math.round(+e.target.value), 1, pages));
  async function done(manual, automatic = false) {
    let w = width(),
      d = (w * c.height) / c.width,
      h = retry ? f.h : +$("wallH").value;
    if (Math.max(w, d) > 1000 || Math.min(w, d) < 1 || h < 2 || h > 40)
      return error("Plan sides must be 1–1,000 ft. Height must be 2–40 ft.");
    let walls = manual ? [] : preview().filter(valid);
    if (retry) {
      mod.close();
      change(() => {
        sel = null;
        f.walls = walls;
        tool = manual ? "Wall" : "Select";
      });
      return;
    }
    let a = level("Ground floor", w, d);
    a.h = h;
    a.image = c.toDataURL("image/jpeg", 0.94);
    a.walls = walls;
    if (automatic) {
      let labels = [],
        readOK = true;
      dialog(
        "Building your 3D home",
        '<p id="status3">Reading the floor plan…</p><progress id="readBar" class="full mt" max="1"></progress>',
      );
      const status = $("status3");
      try {
        let lines = await recognize(a.image, (m) => {
          if (!mod.open || $("status3") !== status) return;
          status.textContent =
            m.status === "recognizing text"
              ? "Reading room labels…"
              : "Preparing local text recognition…";
          $("readBar").value = m.progress || 0;
        });
        labels = lines.map((v) => ({
          ...v,
          x: (v.x * w) / c.width,
          y: (v.y * d) / c.height,
        }));
      } catch {
        readOK = false;
      }
      if (!mod.open || $("status3") !== status) return;
      const info = generateRooms(a, labels, true);
      if (a.items.length > 500) a.items = a.items.slice(0, 500);
      putLevel(a, file.name.replace(/\.[^.]+$/, ""));
      switchView(1);
      dialog(
        "Your 3D draft",
        "<p>" +
          info.rooms +
          " enclosed rooms · " +
          info.furnished +
          " furnished · " +
          info.doors +
          ' proposed doors</p><p class="mt">' +
          (readOK ? "" : "OCR unavailable. ") +
          (info.rooms
            ? info.guessed +
              " room uses were estimated from size. Check scale, clearances and door positions in the 2D plan."
            : "No enclosed room was found. Close gaps with Wall, then use Find rooms & furnish.") +
          "</p>" +
          submit(info.rooms ? "Explore 3D model" : "Edit 2D plan") +
          (info.rooms ? action("watchNow", Video, "Start guided tour") : ""),
      );
      on("go", () => {
        mod.close();
        if (!info.rooms) switchView(0);
      });
      on("watchNow", () => startTour(false));
      return;
    }
    putLevel(a, file.name.replace(/\.[^.]+$/, ""));
    if (manual) switchView(0, "Wall");
    else note("Check scale with Measure. Select extra lines to delete them.");
  }
  on("go", () => done(false));
  on("trace", () => done(true));
}
async function ocr() {
  if (!bg) return note("Wait for the image to load.");
  dialog(
    "Reading text locally",
    '<p id="progress">Loading English recognition data…</p>',
  );
  try {
    const input = bg,
      source = f;
    let lines = await recognize(input, (m) => {
      if ($("progress"))
        $("progress").textContent =
          m.status + " · " + Math.round(m.progress * 100) + "%";
    });
    if (!mod.open || !$("progress") || source !== f) return;
    dialog(
      "Review detected text",
      '<p>Check the spellings and measurements. Selected lines become editable plan labels. Use Measure for scale.</p><div class="list mt">' +
        (lines.length
          ? lines
              .map((l, i) =>
                toggle("line" + i, esc(l.name), /[a-z]{3}/i.test(l.name)),
              )
              .join("")
          : "No clear text found. Add labels with the tag tool.") +
        "</div>" +
        submit("Apply labels"),
    );
    on("go", () => {
      mod.close();
      change(() => {
        p.labels = true;
        lines.forEach((l, i) => {
          if ($("line" + i).checked)
            f.rooms.push({
              ...l,
              x: (l.x * f.w) / input.width,
              y: (l.y * f.d) / input.height,
            });
        });
      });
    });
  } catch (e) {
    error(
      "Text recognition failed. Try a clearer image or use manual labels. " +
        e.message,
    );
  }
}
function projectMenu() {
  dialog(
    "Project",
    (old.length ? action("undoProject", Undo2, "Undo last change") : "") +
      action(
        "designWithMira",
        Sparkles,
        "Design with Mira",
        "Review this floor or draft a new concept",
      ) +
      action(
        "edit",
        Settings2,
        "Project settings",
        "Rename, change size or set north",
      ) +
      action(
        "savecopy",
        Save,
        "Save project file",
        "Keep an editable copy with the original plan",
      ) +
      action("open", FolderOpen, "Open a project or drawing") +
      action("blank", SquarePlus, "New blank plan") +
      action(
        "sample",
        House,
        "Load Palm Grove Villa",
        "Three-level sample house",
      ) +
      action("guide", CircleHelp, "How to use VTAB SpaceWalk") +
      '<p class="mt">Only the latest project is autosaved in this browser. Download a copy before switching projects.</p>',
  );
  on("undoProject", () => {
    mod.close();
    history(true);
  });
  on("designWithMira", designWithMira);
  on("edit", settings);
  on("savecopy", saveJson);
  on("open", () => importDialog());
  on("guide", help);
  on("sample", () => loadProject(demo(), 1));
  on("blank", () => {
    loadProject(create());
    settings();
  });
}
function help() {
  dialog(
    "Studio guide",
    '<p><b>1. Import and calibrate</b><br>Choose a clear plan image or PDF. Adjust the purple detection overlay. Use the ruler to click both ends of a known length, then enter its size in decimal feet.</p><p class="mt"><b>2. Edit in 2D</b><br>Click two points with Wall. Hold Shift for diagonals. Use Select to drag objects and wall endpoints. Click a wall with Door or Window to add an opening. Delete removes a selection. Ctrl+Z undoes a change.</p><p class="mt"><b>3. Explore</b><br>Orbit with a drag and pan with the right button. Walkthrough uses full walls and free movement through obstacles. Use the floor menu to switch levels.</p><p class="mt"><b>4. Save</b><br>Export JSON to keep your editable design and source image. GLB uses metres. Dimensions and costs are illustrative until checked.</p><p class="mt">VTAB SpaceWalk 1.0 · VTAB Square · ' +
      (view.webgl ? "WebGL" : "Basic software preview") +
      "</p>",
  );
}
const filename = () => p.name.replace(/[^A-Za-z0-9_-]/g, "_");
function saveJson() {
  save(JSON.stringify(p, null, 2), filename() + ".json", "application/json");
  mod.close();
}
function exportsMenu() {
  dialog(
    "Export project",
    action(
      "json",
      FileJson,
      "Editable project",
      "JSON · all levels and uploaded plans",
    ) +
      action(
        "dae",
        PackageOpen,
        "SketchUp import",
        "COLLADA · editable groups for this floor",
      ) +
      action("ray", Camera, "Render a room", "Ray-traced PNG from this model") +
      action(
        "movie",
        Video,
        "Generate tour video",
        "Record a guided tour of this floor",
      ) +
      action("png", Camera, "Current view", "PNG image") +
      action(
        "print",
        Printer,
        "Print or save as PDF",
        "Current view with project and floor details",
      ) +
      action(
        "glb",
        Box,
        "3D model",
        "GLB · active level with full-height walls",
      ) +
      (p.floors.length > 1
        ? action(
            "all",
            Layers,
            "Stacked 3D model",
            "GLB · all levels at their common origin",
          )
        : "") +
      action(
        "record",
        Video,
        "Record walkthrough",
        "Capture a video as you navigate",
      ),
  );
  on("json", saveJson);
  on("dae", exportDae);
  on("ray", renderRoom);
  on("movie", () => startTour(true));
  for (let id of ["glb", "all"])
    on(
      id,
      safe(async () => {
        let a = $(id);
        a.disabled = true;
        a.textContent = "Building 3D model…";
        try {
          let data = await glb(p, id === "all");
          save(
            data,
            filename() + (id === "all" ? "-all" : "-floor") + ".glb",
            "model/gltf-binary",
          );
          mod.close();
        } finally {
          a.disabled = false;
        }
      }),
    );
  for (let id of ["png", "print"])
    on(
      id,
      safe(() => {
        if (mode) view.paint();
        let src = mode ? view.canvas : canvas,
          c = document.createElement("canvas");
        c.width = src.width;
        c.height = src.height;
        let ct = c.getContext("2d");
        ct.fillStyle = "#f1f3f6";
        ct.fillRect(0, 0, c.width, c.height);
        ct.drawImage(src, 0, 0);
        mod.close();
        if (id === "png") c.toBlob((b) => save(b, filename() + ".png"));
        else {
          let print = document.createElement("div");
          print.id = "printPage";
          print.innerHTML =
            '<img src="/vtab-square.webp" width="60" height="50" alt="" /><h2>' +
            esc(p.name) +
            " · " +
            esc(f.name) +
            "</h2><p>" +
            round(f.w) +
            " × " +
            round(f.d) +
            " ft · VTAB SpaceWalk</p>";
          print.append(c);
          document.body.append(print);
          window.print();
          print.remove();
        }
      }),
    );
  on("record", record);
}
let rec;
function record() {
  if (!window.MediaRecorder || !view.canvas.captureStream)
    return error("Video recording is unavailable in this browser.");
  mod.close();
  switchView(2);
  let chunks = [],
    stream = view.canvas.captureStream(25);
  rec = new MediaRecorder(stream);
  rec.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  rec.onstop = () => {
    save(
      new Blob(chunks, { type: rec.mimeType }),
      filename() + (rec.mimeType.includes("mp4") ? ".mp4" : ".webm"),
    );
    stream.getTracks().forEach((t) => t.stop());
    $("export").innerHTML = icon(Download) + "<span>Export</span>";
    rec = null;
  };
  rec.start();
  $("export").textContent = "Stop recording";
  note("Move around, then select Stop recording to download.");
}
$("project").lastElementChild.outerHTML = icon(ChevronDown);
for (let [k, i, t, fn] of [
  ["undo", Undo2, "", () => history(true)],
  ["redo", Redo2, "", () => history(false)],
  ["import", Upload, "Import plan", () => importDialog()],
  ["export", Download, "Export", () => (rec ? rec.stop() : exportsMenu())],
  ["panelToggle", SlidersHorizontal, "", showPanel],
  ["help", CircleHelp, "Help & shortcuts", help],
]) {
  $(k).innerHTML = icon(i) + (t ? "<span>" + t + "</span>" : "");
  on(k, fn);
}
function designWithMira() {
  openDesigner({
    p,
    dialog,
    mod,
    esc,
    saveCopy: (q, draft = false) =>
      save(
        JSON.stringify(q, null, 2),
        draft ? "SpaceWalk-proposal.json" : filename() + ".json",
        "application/json",
      ),
    apply: (q) => {
      loadProject(parseProject(JSON.stringify(q)), 1);
      note("Design applied · Undo to restore your previous plan");
    },
  });
}
$("mira").innerHTML = icon(Sparkles) + "<span>Design with Mira</span>";
on("mira", designWithMira);
on("project", projectMenu);
document.addEventListener("pointerdown", (e) => {
  if (!panel.contains(e.target) && !mod.open) panel.classList.remove("open");
});
window.addEventListener("keydown", (e) => {
  if (document.body.classList.contains("touring")) {
    if (e.key === "Escape") $("endTour").click();
    return;
  }
  if (mod.open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (
    (e.ctrlKey || e.metaKey) &&
    ["z", "y", "s"].includes(e.key.toLowerCase())
  ) {
    e.preventDefault();
    if (e.key === "s") saveJson();
    else history(e.key === "z" && !e.shiftKey);
    return;
  }
  if (e.key === "Delete" || e.key === "Backspace") remove();
  if (e.key === "Escape") {
    start = drag = sel = null;
    tool = "Select";
    panel.classList.remove("open");
    controls();
    inspect();
    if (!mode) drawPlan();
    else view.paint();
  }
  if (mode === 2) view.key(e.code, true);
});
window.addEventListener("keyup", (e) => view.key(e.code, false));
new ResizeObserver(() => (mode ? view.resize() : drawPlan())).observe(
  $("viewport"),
);
refresh(true);

function autoRooms() {
  let list = suggest(f);
  if (!list.length)
    return dialog(
      "Find rooms",
      "<p>No closed rooms found. Join the walls at their endpoints in 2D, then try again. Insert doors as openings within continuous walls.</p>",
    );
  let options = [
    "Unassigned",
    "Living room",
    "Bedroom",
    "Kitchen",
    "Dining",
    "Bath",
    "Study",
  ];
  dialog(
    "Find rooms & furnish",
    '<p>Review enclosed areas from largest to smallest. Select a use for each space. Auto-placement works in rectangular rooms. Check door clearance afterwards.</p><div class="list mt">' +
      list
        .map(
          (a, i) =>
            '<div class="between mt"><span class="grow">' +
            esc(a.name) +
            "<br><small>" +
            Math.round(a.area) +
            " ft² · " +
            round(a.w) +
            " × " +
            round(a.d) +
            '</small></span><select class="grow" aria-label="Use for room ' +
            (i + 1) +
            '" id="use' +
            i +
            '">' +
            options
              .map(
                (v) =>
                  "<option " +
                  (a.use === v ? "selected" : "") +
                  ">" +
                  v +
                  "</option>",
              )
              .join("") +
            "</select></div>",
        )
        .join("") +
      "</div>" +
      toggle("replaceLabels", "Replace labels with room names", true) +
      toggle(
        "replaceObjects",
        "Replace furniture on this floor",
        !f.items.length,
      ) +
      submit("Apply room layout"),
  );
  on("go", () => {
    let uses = list.map((a, i) => $("use" + i).value),
      objects = list.flatMap((a, i) => layout(a, uses[i]));
    let useLabels = $("replaceLabels").checked,
      useObjects = $("replaceObjects").checked;
    if (!useLabels && !useObjects)
      return error("Select labels or furniture to apply.");
    if (useObjects && !objects.length)
      return error("Choose a room use that fits, or apply labels only.");
    mod.close();
    change(() => {
      if (useLabels) {
        f.rooms = list.map((a, i) => ({
          name: uses[i] === "Unassigned" ? a.name : uses[i],
          x: a.x,
          y: a.y,
        }));
        p.labels = true;
      }
      if (useObjects) {
        f.items = objects;
        p.furniture = true;
      }
      mode = 1;
      sel = null;
      tool = "Select";
      panel.classList.remove("open");
    }, true);
  });
}

function exportDae() {
  dialog(
    "Edit in SketchUp",
    "<p>Download a COLLADA file of " +
      esc(f.name) +
      ' with separate groups for the walls and furnishings. In SketchUp, select <b>File → Import</b>, choose COLLADA (.dae), and import the model. Save as SKP from SketchUp.</p><p class="mt">Solid colours are included. Check scale on import. You can also save your complete project as JSON in Export.</p>' +
      submit("Download .dae"),
  );
  on(
    "go",
    safe(() => {
      save(dae(p, f), filename() + "-floor.dae", "model/vnd.collada+xml");
      mod.close();
    }),
  );
}
function renderRoom() {
  const plan = tour(f);
  let poses = plan.views.slice();
  if (mode === 2) poses.unshift({ ...view.pose(), name: "Current camera" });
  let current =
    mode === 2
      ? 0
      : Math.max(
          0,
          poses.findIndex((a) => /living|lounge/i.test(a.name)),
        );
  dialog(
    "Render an interior",
    '<p>Use the geometry and materials of this floor. Rendering runs on this device. Higher resolutions take longer.</p><label class="field mt">Camera<select id="roomShot">' +
      poses
        .map(
          (a, i) =>
            '<option value="' +
            i +
            '" ' +
            (i === current ? "selected" : "") +
            ">" +
            esc(a.name) +
            "</option>",
        )
        .join("") +
      '</select></label><label class="field mt">Resolution<select id="quality"><option value="640">Preview · 640 × 360</option><option value="1280">HD · 1280 × 720</option><option value="1920">Full HD · 1920 × 1080</option></select></label>' +
      submit("Start ray tracing") +
      '<button class="full mt" id="atRoom">Open camera in walkthrough</button>',
  );
  on("atRoom", () => {
    const a = poses[+$("roomShot").value];
    mod.close();
    switchView(2);
    view.goTo(a);
  });
  on(
    "go",
    safe(() => {
      let pose = {
          h: Math.min(5.15, f.h - 0.38),
          ...poses[+$("roomShot").value],
        },
        width = +$("quality").value,
        height = (width * 9) / 16;
      let quality = width === 640 ? 3 : width === 1280 ? 7 : 12;
      dialog(
        "Rendering " + pose.name,
        '<canvas id="resultView"></canvas><progress id="renderProgress" value="0" max="' +
          height +
          '" class="full mt"></progress><p class="mt" id="renderNote">Preparing lighting and surfaces…</p>' +
          submit("Save PNG"),
      );
      $("go").disabled = true;
      const canvas = $("resultView"),
        progress = $("renderProgress"),
        summary = $("renderNote"),
        button = $("go");
      canvas.width = width;
      canvas.height = height;
      let ct = canvas.getContext("2d"),
        g = geometry(p, f),
        workers = [],
        step = Math.min(navigator.hardwareConcurrency || 2, 4),
        done = 0;
      const terminate = () => workers.forEach((a) => a.terminate());
      mod.addEventListener("close", terminate, { once: true });
      for (let start = 0; start < step; start++) {
        let worker = new Worker(
          new URL("./render.worker.js", import.meta.url),
          { type: "module" },
        );
        workers.push(worker);
        worker.onerror = () => {
          terminate();
          summary.textContent =
            "This browser could not start the renderer. Try the latest Chrome or Edge.";
        };
        worker.onmessage = ({ data }) => {
          if (!mod.open || !canvas.isConnected) {
            terminate();
            return;
          }
          if (data.done) {
            done++;
            if (done === step) {
              terminate();
              summary.textContent =
                "Ray-traced image ready · " + width + " × " + height;
              button.disabled = false;
            }
            return;
          }
          ct.putImageData(new ImageData(data.row, width, 1), 0, data.y);
          progress.value++;
          summary.textContent =
            Math.round((progress.value / height) * 100) +
            "% rendered. Close this window to cancel.";
        };
        worker.postMessage({
          ...g,
          pose,
          light: p.light,
          width,
          height,
          start,
          step,
          quality,
          finish: p.finish,
        });
      }
      on("go", () => canvas.toBlob((b) => save(b, filename() + "-render.png")));
    }),
  );
}
function startTour(recording) {
  if (rec) return error("Stop the current recording first.");
  const path = tour(f);
  if (recording && (!window.MediaRecorder || !view.canvas.captureStream))
    return error("This browser cannot record video.");
  let cameras = [path.entry, ...path.views];
  dialog(
    recording ? "Generate walkthrough video" : "Guided walkthrough",
    "<p>" +
      esc(f.name) +
      " · " +
      path.views.length +
      " stops · about " +
      Math.ceil(path.duration) +
      ' seconds</p><p class="mt">' +
      (path.entry.name === "Entrance"
        ? "Starts at the door closest to the outer edge."
        : "No door detected. The tour starts inside the plan.") +
      (path.cuts
        ? " Includes " + path.cuts + " fades between unconnected areas."
        : "") +
      '</p><label class="field mt">Speed<select id="speed"><option value="1">Normal</option><option value=".65">Leisurely</option><option value="1.6">Fast</option></select></label>' +
      submit(recording ? "Record and download" : "Play tour") +
      (recording
        ? '<p class="mt">Keep the tab active while the tour plays. Your browser will download the recording when it finishes.</p>'
        : '<div class="sub">Jump to a room</div><div class="list">' +
          cameras
            .map((a, i) => action("stop" + i, Footprints, a.name))
            .join("") +
          "</div>"),
  );
  cameras.forEach((a, i) =>
    on("stop" + i, () => {
      mod.close();
      switchView(2);
      view.goTo(a);
    }),
  );
  on(
    "go",
    safe(async () => {
      const speed = +$("speed").value;
      mod.close();
      panel.classList.remove("open");
      document.body.classList.add("touring");
      switchView(2);
      const bar = document.createElement("div");
      bar.id = "tourbar";
      bar.innerHTML =
        '<b id="roomNow"></b><progress id="tourtime" class="grow" max="' +
        path.duration +
        '"></progress><button id="pauseTour">Pause</button><button id="endTour">' +
        (recording ? "Finish" : "Exit") +
        "</button>";
      document.body.append(bar);
      let paused = false,
        finished = false,
        time = 0,
        last = performance.now(),
        recorder,
        output,
        ct;
      view.goTo(path.frame(0));
      view.resize();
      view.paint();
      function end() {
        if (finished) return;
        finished = true;
        if (recorder && recorder.state !== "inactive") recorder.stop();
        bar.remove();
        document.body.classList.remove("touring");
        view.canvas.style.opacity = "";
        switchView(1);
      }
      on("endTour", end);
      if (recording) {
        try {
          output = document.createElement("canvas");
          output.width = 1280;
          output.height = 720;
          ct = output.getContext("2d");
          let stream = output.captureStream(24),
            chunks = [];
          const mime = [
            "video/webm;codecs=vp9",
            "video/webm",
            "video/mp4",
          ].find((m) => MediaRecorder.isTypeSupported(m));
          recorder = new MediaRecorder(
            stream,
            mime ? { mimeType: mime, videoBitsPerSecond: 6500000 } : {},
          );
          recorder.ondataavailable = (e) => {
            if (e.data.size) chunks.push(e.data);
          };
          recorder.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
            const blob = new Blob(chunks, { type: recorder.mimeType });
            if (blob.size)
              save(
                blob,
                filename() +
                  "-tour." +
                  (recorder.mimeType.includes("mp4") ? "mp4" : "webm"),
              );
            else
              note("No video produced. Keep this tab active while recording.");
          };
          recorder.start();
        } catch (e) {
          end();
          throw e;
        }
      }
      on("pauseTour", () => {
        paused = !paused;
        $("pauseTour").textContent = paused ? "Resume" : "Pause";
        if (recorder) {
          if (paused) recorder.pause();
          else recorder.resume();
        }
      });
      function tick(now) {
        if (finished) return;
        if (!paused) {
          time = Math.min(
            time + (Math.max(0, Math.min(now - last, 500)) * speed) / 1000,
            path.duration,
          );
          const a = path.frame(time);
          view.goTo(a);
          view.canvas.style.opacity = 1 - (a.fade || 0);
          $("roomNow").textContent = (recording ? "Recording · " : "") + a.name;
          $("tourtime").value = time;
          if (recording) {
            const cv = view.canvas,
              s = Math.max(output.width / cv.width, output.height / cv.height);
            ct.fillStyle = "#ebedef";
            ct.fillRect(0, 0, output.width, output.height);
            ct.globalAlpha = 1 - (a.fade || 0);
            ct.drawImage(
              cv,
              (output.width - s * cv.width) / 2,
              (output.height - s * cv.height) / 2,
              s * cv.width,
              s * cv.height,
            );
            ct.globalAlpha = 1;
          }
          if (time >= path.duration) {
            end();
            return;
          }
        }
        last = now;
        requestAnimationFrame(tick);
      }
      last = performance.now();
      requestAnimationFrame(tick);
    }),
  );
}
