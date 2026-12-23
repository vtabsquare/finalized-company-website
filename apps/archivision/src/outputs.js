import * as T from "three";
import { model, dispose } from "./scene.js";
const fixed = (v) => Number(v.toFixed(6));
// Bake transforms, preserving one named node per wall or object.
export function geometry(p, f) {
  const root = model(p, f, { full: true, exporting: true });
  root.updateMatrixWorld();
  let groups = [],
    triangles = [],
    colors = [],
    types = [],
    V = new T.Vector3();
  for (const obj of root.children) {
    let name =
      obj.userData.wall != null
        ? "Wall"
        : obj.userData.item != null
          ? f.items[obj.userData.item].type
          : "Floor";
    let from = colors.length / 3;
    obj.traverse((m) => {
      if (!m.isMesh) return;
      const attribute = m.geometry.attributes.position,
        index = m.geometry.index?.array,
        mat = m.material;
      const color = mat.map
        ? new T.Color(
            (name === "Floor" && from > 650) || p.finish === "Stone"
              ? "#deded8"
              : p.finish === "Oak"
                ? "#ddbc94"
                : "#936849",
          )
        : mat.color;
      const n = index?.length || attribute.count;
      for (let k = 0; k < n; k++) {
        V.fromBufferAttribute(attribute, index ? index[k] : k).applyMatrix4(
          m.matrixWorld,
        );
        triangles.push(V.x, V.y, V.z);
        if (k % 3 === 0) {
          colors.push(color.r, color.g, color.b);
          types.push(mat.transparent ? 2 : mat.map ? 1 : 0);
        }
      }
    });
    groups.push({ from, to: colors.length / 3, name });
  }
  dispose(root);
  return {
    groups,
    pos: new Float32Array(triangles),
    colors: new Float32Array(colors),
    types: new Uint8Array(types),
  };
}
export function dae(p, f) {
  let { groups, pos, colors } = geometry(p, f),
    nodes = [],
    meshes = [],
    mats = new Map(),
    effects = [],
    refs = [];
  groups.forEach(({ name, from, to }, j) => {
    if (from === to) return;
    const g = "g" + j,
      vertices = [],
      byMaterial = new Map(),
      points = new Map();
    for (let i = from; i < to; i++) {
      const col = Array.from(colors.subarray(i * 3, i * 3 + 3), (v) =>
        fixed(v ** (1 / 2.2)),
      ).join(" ");
      if (!mats.has(col)) {
        let id = "m" + mats.size;
        mats.set(col, id);
        effects.push(
          '<effect id="' +
            id +
            'fx"><profile_COMMON><technique sid="common"><lambert><diffuse><color>' +
            col +
            " 1</color></diffuse></lambert></technique></profile_COMMON></effect>",
        );
        refs.push(
          '<material id="' +
            id +
            '" name="' +
            id +
            '"><instance_effect url="#' +
            id +
            'fx"/></material>',
        );
      }
      let id = mats.get(col);
      if (!byMaterial.has(id)) byMaterial.set(id, []);
      let idx = [];
      for (let k = i * 9; k < i * 9 + 9; k += 3) {
        let q = [pos[k], -pos[k + 2], pos[k + 1]]
          .map((v) => fixed(v * 0.3048))
          .join(" ");
        if (!points.has(q)) {
          points.set(q, points.size);
          vertices.push(q);
        }
        idx.push(points.get(q));
      }
      if (new Set(idx).size === 3) byMaterial.get(id).push(...idx);
    }
    let tris = "",
      materials = "";
    for (let [id, indices] of byMaterial) {
      if (!indices.length) continue;
      tris +=
        '<triangles material="' +
        id +
        '" count="' +
        indices.length / 3 +
        '"><input semantic="VERTEX" source="#' +
        g +
        'v" offset="0"/><p>' +
        indices.join(" ") +
        "</p></triangles>";
      materials +=
        '<instance_material symbol="' + id + '" target="#' + id + '"/>';
    }
    meshes.push(
      '<geometry id="' +
        g +
        '" name="' +
        name +
        j +
        '"><mesh><source id="' +
        g +
        's"><float_array id="' +
        g +
        'a" count="' +
        vertices.length * 3 +
        '">' +
        vertices.join(" ") +
        '</float_array><technique_common><accessor source="#' +
        g +
        'a" count="' +
        vertices.length +
        '" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source><vertices id="' +
        g +
        'v"><input semantic="POSITION" source="#' +
        g +
        's"/></vertices>' +
        tris +
        "</mesh></geometry>",
    );
    nodes.push(
      '<node id="node' +
        j +
        '" name="' +
        name +
        j +
        '"><instance_geometry url="#' +
        g +
        '"><bind_material><technique_common>' +
        materials +
        "</technique_common></bind_material></instance_geometry></node>",
    );
  });
  let time = new Date().toISOString();
  return (
    '<?xml version="1.0" encoding="utf-8"?><COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1"><asset><created>' +
    time +
    "</created><modified>" +
    time +
    '</modified><unit name="meter" meter="1"/><up_axis>Z_UP</up_axis></asset><library_effects>' +
    effects.join("") +
    "</library_effects><library_materials>" +
    refs.join("") +
    "</library_materials><library_geometries>" +
    meshes.join("") +
    '</library_geometries><library_visual_scenes><visual_scene id="house">' +
    nodes.join("") +
    '</visual_scene></library_visual_scenes><scene><instance_visual_scene url="#house"/></scene></COLLADA>'
  );
}
