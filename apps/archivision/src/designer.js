import {
  concept,
  improve,
  readBrief,
  respond,
  defaults,
  collections,
} from "./architect.js";
import { spans, length, round } from "./model.js";
import { viewer } from "./view.js";
import "./designer.css";

// Accessible plan preview with names from the project treated as plain text.
export function drawing(f, esc) {
  const size = Math.max(f.w, f.d) / 47;
  const path = f.walls
    .map((w) => {
      const L = length(w);
      return spans(w)
        .map(([a, b, t]) => {
          if (t === "Door") return "";
          return (
            '<line x1="' +
            (w.x + ((w.x2 - w.x) * a) / L) +
            '" y1="' +
            (w.y + ((w.y2 - w.y) * a) / L) +
            '" x2="' +
            (w.x + ((w.x2 - w.x) * b) / L) +
            '" y2="' +
            (w.y + ((w.y2 - w.y) * b) / L) +
            '" stroke="' +
            (t ? "#49a3b9" : "#203b38") +
            '" stroke-width="' +
            Math.max(t ? w.thick * 0.65 : w.thick, size * 0.18) +
            '"/>'
          );
        })
        .join("");
    })
    .join("");
  const items = [...f.items]
    .sort((a, b) => Number(b.type === "Rug") - Number(a.type === "Rug"))
    .map(
      (a) =>
        `<rect transform="translate(${a.x} ${a.y}) rotate(${a.angle})" x="${-a.w / 2}" y="${-a.d / 2}" width="${a.w}" height="${a.d}" fill="${esc(a.color)}" rx=".2" stroke="#514d4933" stroke-width=".08"><title>${esc(a.type)}</title></rect>`,
    )
    .join("");
  const labels = f.rooms
    .slice(0, 60)
    .map(
      (a) =>
        `<text x="${a.x}" y="${a.y}" font-size="${size}" stroke="white" stroke-width="${size * 0.32}" paint-order="stroke" fill="#173632" font-weight="650" text-anchor="middle" dominant-baseline="central">${esc(a.name.slice(0, 22))}</text>`,
    )
    .join("");
  return `<svg role="img" aria-label="Plan preview with furniture, walls and blue windows" viewBox="${-size * 2} ${-size * 2} ${f.w + size * 4} ${f.d + size * 4}"><rect width="${f.w}" height="${f.d}" fill="#fffdfa"/>${items}${path}${labels}</svg>`;
}

export function openDesigner({ p, dialog, mod, esc, saveCopy, apply }) {
  const $ = (id) => mod.querySelector("#" + id);
  let b = { ...defaults },
    current = !!p.floors[p.active].walls.length,
    fill = true,
    original = false,
    flat = false,
    proposal,
    preview,
    observer;
  const options = (list) =>
    list.map((x) => "<option>" + esc(x) + "</option>").join("");
  const select = (id, label, values) =>
    `<label>${label}<select id="mb-${id}">${options(values)}</select></label>`;
  const measure = (id, title) =>
    `<label>${title}<input id="mb-${id}" type="number" min="24" max="90" step=".5" inputmode="decimal"></label>`;
  const choices = Object.entries(collections)
    .map(
      ([style, v]) =>
        `<button data-style="${style}"><span class="tones">${[v.paint, ...v.tones].map((c) => '<i style="background:' + c + '"></i>').join("")}</span>${style}</button>`,
    )
    .join("");
  dialog(
    "Mira · Design assistant",
    `
 <div id="atelier">
 <section class="consult">
   <div class="mi-intro"><strong>What would you like to change?</strong><p>I can furnish a plan or draft a single-storey home. I use local design rules and work in feet.</p></div>
   <form id="mi-request">
   <textarea maxlength="360" rows="2" aria-label="Your design brief" id="mi-text" placeholder="30 × 50 ft, north-facing 3 BHK with a study and warm walnut interiors"></textarea>
   <button type="submit" title="Update design" aria-label="Update design">↑</button>
   </form>
   <div class="mi-prompts"><button>Review my plan</button><button>30×50 3 BHK</button><button>Make it coastal</button><button>What can I improve?</button></div>
   <p role="alert" id="mi-error"></p><p id="mi-answer" role="status"></p>
   <div class="mi-tabs"><button id="mi-keep">Current plan</button><button id="mi-new">New concept</button></div>
   <div id="mi-current">
   <label><input type="checkbox" id="mi-fill" checked> Furnish empty rooms and add accents</label>
   <p>Walls stay in place. Furniture updates apply to this floor. Paint, flooring and lighting affect all floors.</p>
   </div>
   <div id="mi-newfields">
   <p>Enter the building footprint after setbacks. The front edge is at the top.</p>
   <div class="mi-fields">${measure("w", "Width (ft)")}${measure("d", "Depth (ft)")}${select("facing", "Facing", ["North", "East", "South", "West"])}
   ${select("beds", "Bedrooms", [1, 2, 3, 4])}${select("baths", "Shared baths", [1, 2, 3])}${select("extra", "Extra room", ["None", "Study", "Pooja"])}</div>
   <div class="mi-tabs"><button id="mi-lounge">A · Social living</button><button id="mi-private">B · Private rooms</button></div>
   </div>
   <div class="mi-kicker">Interior palette</div>
   <div class="mi-styles">${choices}</div>
   <div class="mi-advice" aria-live="polite"><div class="mi-kicker">Mira’s design notes</div><div id="mi-notes"></div></div>
 </section>
 <section class="proposal">
   <div class="mi-head"><div><strong id="mi-title"></strong><p id="mi-summary"></p></div>
    <div class="mi-tabs"><button id="mi-3d">3D</button><button id="mi-2d">2D</button></div></div>
   <div class="mi-stage"><div id="mi-model"></div><div id="mi-plan"></div>
   <button id="mi-before"></button><small id="mi-hint"></small></div>
   <details id="mi-detail"><summary>Room dimensions · approximate</summary><div id="mi-rooms"></div></details>
   <div class="mi-end"><p id="mi-saveinfo"></p>
   <div class="mi-actions"><button id="mi-save">Save original</button><button id="mi-download">Save proposal</button><button id="mi-use">Apply in 3D</button></div>
   <p>Concept only. Have a qualified architect review dimensions, site constraints and local requirements before building.</p></div>
 </section>
 </div>`,
  );
  const el = $("atelier"),
    box = $("mi-model");
  const cleanup = () => {
    observer?.disconnect();
    preview?.disposePreview();
    preview = null;
  };
  mod.addEventListener("close", cleanup, { once: true });
  function pressed(id, v) {
    $(id).setAttribute("aria-pressed", String(v));
  }
  function sync() {
    $("mi-newfields").hidden = current;
    $("mi-current").hidden = !current;
    pressed("mi-keep", current);
    pressed("mi-new", !current);
    pressed("mi-lounge", b.priority === "Lounge");
    pressed("mi-private", b.priority === "Bedrooms");
    for (const k of ["w", "d", "beds", "baths", "extra", "facing"])
      $("mb-" + k).value = b[k];
    el.querySelectorAll("[data-style]").forEach((m) =>
      m.setAttribute("aria-pressed", String(m.dataset.style === b.style)),
    );
  }
  function show() {
    if (!proposal) return;
    const q = original ? p : proposal.project,
      f = q.floors[q.active];
    $("mi-title").textContent = original
      ? "Original · " + f.name
      : current
        ? b.style + " · " + f.name
        : b.beds + " BHK · " + b.facing + " facing";
    $("mi-summary").textContent =
      round(f.w) +
      " × " +
      round(f.d) +
      " ft · " +
      Math.round(f.w * f.d).toLocaleString("en-IN") +
      " sq ft footprint · " +
      f.items.length +
      " pieces";
    $("mi-before").hidden = !current;
    $("mi-before").textContent = original ? "Show proposal" : "Show original";
    $("mi-download").disabled = original;
    $("mi-use").disabled = original;
    $("mi-use").textContent = current ? "Apply in 3D" : "Use new plan";
    $("mi-hint").textContent = flat
      ? "Blue lines show windows"
      : "Drag to orbit · Scroll to zoom";
    pressed("mi-3d", !flat);
    pressed("mi-2d", flat);
    box.hidden = flat;
    $("mi-plan").hidden = !flat;
    if (flat) {
      $("mi-plan").innerHTML = drawing(f, esc);
    } else {
      if (!preview) {
        preview = viewer(box, () => {}, true);
        observer = new ResizeObserver(() => preview?.resize());
        observer.observe(box);
      }
      preview.update({ ...q, cut: true }, f, false, true);
    }
  }
  function fail(message) {
    $("mi-answer").textContent = "";
    $("mi-error").textContent = message;
    $("mi-download").disabled = true;
    $("mi-use").disabled = true;
    proposal = null;
    $("mi-model").hidden = true;
    $("mi-plan").hidden = true;
    $("mi-before").hidden = true;
    $("mi-detail").hidden = true;
    $("mi-title").textContent = "Adjust your brief";
    $("mi-summary").textContent = "";
    $("mi-hint").textContent = "No design applied";
    $("mi-notes").textContent = "";
    $("mi-saveinfo").textContent = "Your current plan is unchanged.";
  }
  function propose() {
    original = false;
    $("mi-answer").textContent = "";
    $("mi-error").textContent = "";
    sync();
    try {
      proposal = current ? improve(p, b.style, fill) : concept(b);
      $("mi-notes").innerHTML = proposal.notes
        .map((t) => "<p>" + esc(t) + "</p>")
        .join("");
      $("mi-saveinfo").textContent = current
        ? "Apply replaces the autosave. You can undo during this session."
        : "This replaces all floors in your autosave. Save the original first to keep a separate copy.";
      $("mi-detail").hidden = !proposal.zones;
      $("mi-rooms").innerHTML = (proposal.zones || [])
        .map(
          (z) =>
            `<div><span>${esc(z.name)}</span><b>${round(z.w)} × ${round(z.d)} ft</b></div>`,
        )
        .join("");
      show();
    } catch (e) {
      fail(e.message);
    }
  }
  function ask() {
    const input = $("mi-text");
    if (!input.value.trim()) return;
    try {
      const reply =
        proposal &&
        respond(
          input.value,
          original ? p : proposal.project,
          original ? null : proposal.zones,
        );
      if (reply) {
        $("mi-answer").textContent = reply;
        input.value = "";
        return;
      }
      const result = readBrief(input.value, b, current);
      b = result.brief;
      current = result.current;
      propose();
      if (proposal) {
        input.placeholder = "Refine it, e.g. bigger bedrooms or add a study";
        input.value = "";
      }
    } catch (e) {
      fail(e.message);
    }
  }
  $("mi-request").onsubmit = (e) => {
    e.preventDefault();
    ask();
  };
  $("mi-text").onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      ask();
    }
  };
  el.querySelectorAll(".mi-prompts button").forEach(
    (btn) =>
      (btn.onclick = () => {
        $("mi-text").value = btn.textContent;
        ask();
      }),
  );
  $("mi-keep").onclick = () => {
    current = true;
    propose();
  };
  $("mi-new").onclick = () => {
    current = false;
    propose();
  };
  $("mi-fill").onchange = (e) => {
    fill = e.target.checked;
    propose();
  };
  $("mi-lounge").onclick = () => {
    b.priority = "Lounge";
    propose();
  };
  $("mi-private").onclick = () => {
    b.priority = "Bedrooms";
    propose();
  };
  el.querySelectorAll("[data-style]").forEach(
    (m) =>
      (m.onclick = () => {
        b.style = m.dataset.style;
        propose();
      }),
  );
  el.querySelectorAll(".mi-fields select,.mi-fields input").forEach(
    (node) =>
      (node.onchange = () => {
        const k = node.id.slice(3);
        b[k] = ["w", "d", "beds", "baths"].includes(k)
          ? Number(node.value)
          : node.value;
        propose();
      }),
  );
  $("mi-3d").onclick = () => {
    flat = false;
    show();
  };
  $("mi-2d").onclick = () => {
    flat = true;
    show();
  };
  $("mi-before").onclick = () => {
    $("mi-answer").textContent = "";
    original = !original;
    show();
  };
  $("mi-save").onclick = () => saveCopy(p);
  $("mi-download").onclick = () => {
    if (proposal && !original) saveCopy(proposal.project, true);
  };
  $("mi-use").onclick = () => {
    if (!proposal || original) return;
    if (
      $("mi-text").value.trim() &&
      !confirm(
        "There is an unsent request. Apply only the design currently shown?",
      )
    )
      return;
    if (
      !current &&
      !confirm(
        "Replace the current project, including all floors, with this single-floor concept? You can undo until you leave the studio.",
      )
    )
      return;
    apply(proposal.project);
  };
  propose();
}
