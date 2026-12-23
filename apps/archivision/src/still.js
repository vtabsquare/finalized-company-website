import * as T from "three";
import { MeshBVH } from "three-mesh-bvh";
// Offline diffuse room rendering. Evaluate direct and occluded skylight for the actual model.
export function trace(
  {
    pos,
    colors,
    types,
    pose,
    light,
    width,
    height,
    start,
    step,
    quality,
    finish,
  },
  report,
) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  const tree = new MeshBVH(geo, { indirect: true, maxLeafTris: 8 });
  const ray = new T.Ray(),
    dir = new T.Vector3(),
    axis = new T.Vector3(),
    sample = new T.Vector3(),
    n = new T.Vector3();
  const origin = new T.Vector3(pose.x, pose.h, pose.y),
    rot = new T.Euler(pose.pitch, pose.yaw, 0, "YXZ");
  const F = Math.tan((61 * Math.PI) / 360);
  let seed = 932 * start + 578;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const sun = new T.Vector3(-0.71, 0.62, 0.42).normalize();
  let row = new Uint8ClampedArray(width * 4);
  const cast = (max = 2000) => tree.raycastFirst(ray, T.DoubleSide, 0.003, max);
  const sRGB = (t) =>
    Math.round(255 * Math.pow(Math.max(0, t / (0.88 + 0.18 * t)), 1 / 2.2));
  for (let y = start; y < height; y += step) {
    for (let x = 0; x < width; x++) {
      dir
        .set(
          ((2 * x + 1 - width) / height) * F,
          ((height - 2 * y - 1) / height) * F,
          -1,
        )
        .normalize()
        .applyEuler(rot);
      ray.set(origin, dir);
      const hit = cast();
      let R = 0.86,
        G = 0.89,
        B = 0.92;
      if (hit && types[hit.faceIndex] !== 2) {
        let i = hit.faceIndex * 3,
          a = hit.point;
        n.copy(hit.face.normal);
        if (n.dot(dir) > 0) n.negate();
        ray.origin.copy(a).addScaledVector(n, 0.008);
        let ambient = 0,
          shade = 0,
          bounce = 0;
        const direct = Math.max(n.dot(sun), 0);
        for (let k = 0; k < quality; k++) {
          axis.randomDirection();
          sample.copy(axis).add(n).normalize();
          ray.direction.copy(sample);
          let q = cast(12);
          ambient +=
            q && types[q.faceIndex] !== 2
              ? 1 - Math.exp(-0.42 * q.distance)
              : 1;
          if (q)
            bounce += colors[3 * q.faceIndex] * Math.exp(-0.3 * q.distance);
          if (direct > 0) {
            ray.direction.copy(sun).addScaledVector(axis, 0.07).normalize();
            let b = cast();
            if (!b || types[b.faceIndex] === 2) shade += direct;
          }
        }
        let brightness =
          (0.17 +
            (0.64 * ambient) / quality +
            (0.93 * shade) / quality +
            (0.12 * bounce) / quality) *
          (0.62 + light / 170);
        if (types[hit.faceIndex] === 1 && finish !== "Stone") {
          let plank = Math.floor(a.z * 1.45),
            seam = (a.x / 4 + plank * 0.37) % 1;
          brightness *=
            (a.z * 1.45) % 1 < 0.022 || seam < 0.006
              ? 0.65
              : 1 +
                0.06 * Math.sin(plank * 19) +
                0.027 * Math.sin(126 * a.z + Math.sin(a.x) * 1.9);
        }
        let grain = (random() - 0.5) * 0.015;
        R = colors[i] * brightness * 1.04 + grain;
        G = colors[i + 1] * brightness + grain;
        B = colors[i + 2] * brightness * 0.935 + grain;
      } else {
        let grad = 0.68 + Math.min(0.38, Math.max(0, dir.y + 0.32));
        R = 0.78 * grad;
        G = 0.94 * grad;
        B = 1.11 * grad;
      }
      row[x * 4] = sRGB(R);
      row[x * 4 + 1] = sRGB(G);
      row[x * 4 + 2] = sRGB(B);
      row[x * 4 + 3] = 255;
    }
    report(y, row);
  }
}
