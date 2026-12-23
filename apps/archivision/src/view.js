import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { model, dispose } from "./scene.js";
import { clamp, project } from "./model.js";
export function viewer(host, select, preview = false) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
  } catch {}
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(0xfff5e4, 2.25),
    sky = new T.HemisphereLight(0xfffcf7, 0xe4e4fd, 2);
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 4000),
    eye = new T.PerspectiveCamera(72, 1, 0.035, 2400);
  let stacked = false;
  let cam = ortho,
    g,
    f,
    p,
    walk = false,
    armed = false,
    down,
    yaw = 0,
    pitch = -0.1,
    base = 1,
    dirty = false,
    keys = {},
    last = 0;
  let pointer = new T.Vector2(),
    ray = new T.Raycaster();
  let cv = renderer?.domElement || document.createElement("canvas");
  host.append(cv);
  cv.style.touchAction = "none";
  let ctrl = new OrbitControls(ortho, cv);
  ctrl.maxPolarAngle = Math.PI * 0.485;
  ctrl.minZoom = 0.2;
  ctrl.maxZoom = 20;
  ctrl.enableDamping = false;
  ctrl.addEventListener("change", draw);
  scene.add(sky, sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00018;
  sun.shadow.radius = 3;
  let plane = new T.Mesh(
    new T.PlaneGeometry(5000, 5000),
    new T.ShadowMaterial({ opacity: 0.17 }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -0.71;
  plane.receiveShadow = true;
  scene.add(plane);
  if (renderer) {
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
  }
  function resize() {
    let W = host.clientWidth,
      H = host.clientHeight;
    if (!W || !H || !f) return;
    if (renderer) renderer.setSize(W, H);
    else {
      cv.width = W;
      cv.height = H;
    }
    let ratio = W / H;
    eye.aspect = ratio;
    eye.updateProjectionMatrix();
    let wh = f.w * 0.91 + f.d * 0.45 + 2,
      hh = (f.w * 0.45 + f.d * 0.91) * 0.78 + (p.cut ? 4 : f.h) * 0.65 + 2;
    base = Math.max(
      wh / (W * (W > 650 ? 0.84 : 0.86)),
      hh / (H * (H > 580 ? 0.75 : 0.69)),
    );
    Object.assign(ortho, {
      left: (-base * W) / 2,
      right: (base * W) / 2,
      top: (base * H) / 2,
      bottom: (-base * H) / 2,
    });
    ortho.updateProjectionMatrix();
    draw();
  }
  function fit() {
    if (walk) {
      let best = -Infinity;
      for (let j = 1; j < 10; j++)
        for (let i = 1; i < 10; i++) {
          let x = (i * f.w) / 10,
            y = (j * f.d) / 10,
            score =
              Math.min(
                ...f.walls.map((w) => project(w, x, y).d),
                x,
                y,
                f.w - x,
                f.d - y,
                6,
              ) -
              Math.abs(y - f.d * 0.73) * 0.32 -
              Math.abs(x - f.w * 0.43) * 0.22;
          if (score > best) {
            best = score;
            eye.position.set(x, Math.min(f.h - 0.3, 5.25), y);
          }
        }
      yaw = 0;
      pitch = -0.32;
      const sofa = p.furniture && f.items.find((a) => a.type === "Sofa");
      if (sofa) {
        const r = (sofa.angle * Math.PI) / 180;
        const dx = 6 * Math.cos(r) - 7 * Math.sin(r),
          dz = 6 * Math.sin(r) + 7 * Math.cos(r);
        const x = sofa.x + dx,
          z = sofa.y + dz;
        if (
          x > 0 &&
          z > 0 &&
          x < f.w &&
          z < f.d &&
          !f.walls.some((w) =>
            [0.25, 0.5, 0.75, 1].some(
              (t) => project(w, sofa.x + t * dx, sofa.y + t * dz).d < 0.4,
            ),
          )
        ) {
          eye.position.x = x;
          eye.position.z = z;
          yaw = Math.atan2(dx, dz);
        }
      }
      eye.fov = 72;
      eye.updateProjectionMatrix();
    } else {
      ctrl.target.set(f.w / 2, p.cut ? 1.3 : f.h * 0.45, f.d / 2);
      ortho.position
        .copy(ctrl.target)
        .add(
          new T.Vector3(0.48, stacked ? 0.56 : 1.36, 1)
            .normalize()
            .multiplyScalar(Math.max(100, Math.max(f.w, f.d) * 2)),
        );
      ortho.zoom = 1;
      ortho.updateProjectionMatrix();
      ctrl.update();
    }
    draw();
  }
  function update(P, F, walking, reset = false, stack = false) {
    stacked = stack;
    if (stack) {
      P = { ...P, cut: false };
      F = {
        w: Math.max(...P.floors.map((a) => a.w)),
        d: Math.max(...P.floors.map((a) => a.d)),
        h: P.floors.reduce((s, a) => s + a.h + 0.65, 0),
      };
    }
    p = P;
    f = F;
    walk = walking;
    cam = walk ? eye : ortho;
    ctrl.enabled = !walk;
    keys = {};
    if (g) {
      scene.remove(g);
      dispose(g);
    }
    if (stacked) {
      g = new T.Group();
      let elevation = 0;
      for (const level of p.floors) {
        let floor = model(p, level, { full: true });
        floor.position.y = elevation;
        g.add(floor);
        elevation += level.h + 0.65;
      }
    } else g = model(p, f, { walk });
    scene.add(g);
    let d = Math.max(f.w, f.d, f.h);
    sun.position.set(f.w / 2 - d * 0.48, d * 1.36, f.d / 2 + d * 0.32);
    sun.target.position.set(f.w / 2, 0, f.d / 2);
    Object.assign(sun.shadow.camera, {
      left: -d * 0.8,
      right: d * 0.8,
      top: d * 0.8,
      bottom: -d * 0.8,
      near: 0.1,
      far: d * 3,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.intensity = p.light * 0.028;
    sky.intensity = 1.48 + p.light * 0.009;
    if (reset) fit();
    resize();
  }
  function paint() {
    if (!f || !host.clientWidth) return;
    if (walk) eye.rotation.set(pitch, yaw, 0, "YXZ");
    cam.updateMatrixWorld();
    if (renderer) renderer.render(scene, cam);
    else fallback(cv, cam, g, p, f);
    if (preview) return;
    let el = document.getElementById("needle");
    el.style.transform =
      "rotate(" +
      ((p.north || 0) -
        ((walk ? yaw : ctrl.getAzimuthalAngle()) * 180) / Math.PI) +
      "deg)";
    let label = document.getElementById("zoomVal");
    if (label)
      label.textContent =
        Math.round(walk ? 7200 / eye.fov : ortho.zoom * 100) + "%";
    let labels = document.querySelectorAll("#labels span");
    labels.forEach((el, i) => {
      let a = f.rooms[i];
      if (!a) return;
      let v = new T.Vector3(a.x, 1, a.y).project(cam);
      el.style.left = (v.x + 1) * 50 + "%";
      el.style.top = (1 - v.y) * 50 + "%";
    });
  }
  function draw() {
    if (!dirty) {
      dirty = true;
      requestAnimationFrame(() => {
        dirty = false;
        paint();
      });
    }
  }
  function zoom(m) {
    if (walk) {
      eye.fov = clamp(eye.fov / m, 32, 100);
      eye.updateProjectionMatrix();
    } else {
      ortho.zoom = clamp(ortho.zoom * m, 0.2, 20);
      ortho.updateProjectionMatrix();
    }
    draw();
  }
  cv.addEventListener("pointerdown", (e) => {
    down = [e.clientX, e.clientY];
    armed = true;
    if (walk) cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener("pointermove", (e) => {
    if (walk && armed) {
      yaw -= (e.clientX - down[0]) * 0.006;
      pitch = clamp(pitch - (e.clientY - down[1]) * 0.006, -1.45, 1.45);
      down = [e.clientX, e.clientY];
      draw();
    }
  });
  cv.addEventListener("pointercancel", () => (armed = false));
  cv.addEventListener("pointerup", (e) => {
    armed = false;
    if (
      stacked ||
      walk ||
      !down ||
      Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4 ||
      e.button !== 0
    )
      return;
    let rect = cv.getBoundingClientRect();
    pointer.set(
      ((e.clientX - rect.left) * 2) / rect.width - 1,
      1 - ((e.clientY - rect.top) * 2) / rect.height,
    );
    ray.setFromCamera(pointer, cam);
    let obj = ray
      .intersectObject(g, true)
      .find(
        (h) =>
          h.object.material !== undefined &&
          !h.object.material.isMeshBasicMaterial,
      )?.object;
    while (obj && !Object.keys(obj.userData).length) obj = obj.parent;
    select(obj?.userData || {});
  });
  function key(code, on) {
    if (!walk || !f) return;
    keys[code] = on;
    if (on && !last) {
      last = performance.now();
      requestAnimationFrame(step);
    }
  }
  function step(t) {
    let delta = Math.min(0.08, (t - last) / 1000) * 8;
    last = t;
    let x = 0,
      z = 0;
    if (keys.KeyW || keys.ArrowUp) z--;
    if (keys.KeyS || keys.ArrowDown) z++;
    if (keys.KeyA || keys.ArrowLeft) x--;
    if (keys.KeyD || keys.ArrowRight) x++;
    if (!x && !z) {
      last = 0;
      return;
    }
    eye.position.x = clamp(
      eye.position.x + delta * (x * Math.cos(yaw) + z * Math.sin(yaw)),
      -10,
      f.w + 10,
    );
    eye.position.z = clamp(
      eye.position.z + delta * (z * Math.cos(yaw) - x * Math.sin(yaw)),
      -10,
      f.d + 10,
    );
    draw();
    requestAnimationFrame(step);
  }
  if (!preview) window.addEventListener("blur", () => (keys = {}));
  return {
    disposePreview() {
      if (!preview) return;
      f = null;
      ctrl.dispose();
      dispose(scene);
      sun.shadow.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
      cv.remove();
    },
    pose() {
      return {
        x: eye.position.x,
        y: eye.position.z,
        h: eye.position.y,
        yaw,
        pitch,
      };
    },
    goTo(pt) {
      yaw = pt.yaw;
      pitch = pt.pitch;
      eye.position.set(pt.x, pt.h ?? Math.min(5.15, f.h - 0.38), pt.y);
      draw();
    },
    front() {
      ortho.position
        .copy(ctrl.target)
        .add(new T.Vector3(0, 0.05, Math.max(100, Math.max(f.w, f.d) * 2)));
      ctrl.update();
    },
    update,
    resize,
    fit,
    zoom,
    key,
    canvas: cv,
    paint,
    stop() {
      keys = {};
      walk = false;
    },
    rotate() {
      let v = ortho.position.clone().sub(ctrl.target);
      v.applyAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 4);
      ortho.position.copy(ctrl.target).add(v);
      ctrl.update();
    },
    webgl: !!renderer,
  };
}

// CPU fallback for browsers where hardware acceleration is unavailable.
// Draw into a z-buffer with UV sampling and a light-space depth map.
let buffer,
  cacheShadow = null,
  shadowKey;
const textureCache = new WeakMap();
function fallback(c, cam, g, p, f) {
  const scale = cam.isPerspectiveCamera
    ? Math.min(1, 860 / c.width)
    : Math.min(1.6, 1850 / Math.max(c.width, c.height));
  buffer ??= document.createElement("canvas");
  let W = (buffer.width = Math.round(c.width * scale)),
    H = (buffer.height = Math.round(c.height * scale));
  let ctx = buffer.getContext("2d"),
    im = ctx.createImageData(W, H),
    pix = im.data,
    depth = new Float32Array(W * H).fill(2);
  g.updateMatrixWorld();
  let radius = Math.max(f.w, f.d, f.h) * 0.86;
  const lamp = new T.OrthographicCamera(
    -radius,
    radius,
    radius,
    -radius,
    0.1,
    radius * 6,
  );
  let L = new T.Vector3(-0.72, 1.24, 0.49).normalize(),
    center = new T.Vector3(f.w / 2, 0, f.d / 2);
  lamp.position.copy(center).addScaledVector(L, radius * 2.5);
  lamp.lookAt(center);
  lamp.updateMatrixWorld();
  let lightProj = new T.Matrix4().multiplyMatrices(
    lamp.projectionMatrix,
    lamp.matrixWorldInverse,
  );
  let S = 1280,
    lit = 0.52 + p.light / 145;
  function pass(camera, ww, hh, zbuf, shadow) {
    let proj = new T.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    g.traverse((m) => {
      if (
        !m.isMesh ||
        m.material.isMeshBasicMaterial ||
        (shadow && m.material.transparent)
      )
        return;
      let geom = m.geometry,
        pos = geom.attributes.position,
        norm = geom.attributes.normal,
        index = geom.index?.array,
        mat = m.material,
        uv = geom.attributes.uv;
      let mvp = new T.Matrix4().multiplyMatrices(proj, m.matrixWorld),
        mp = new T.Matrix4().multiplyMatrices(lightProj, m.matrixWorld);
      let vec = new T.Vector3(),
        q = new T.Vector3(),
        pts = [],
        col = mat.color.clone().convertLinearToSRGB(),
        tex = mat.map,
        texture;
      if (tex) {
        if (!textureCache.has(tex)) {
          let a = tex.image;
          textureCache.set(
            tex,
            a.getContext("2d").getImageData(0, 0, a.width, a.height).data,
          );
        }
        texture = textureCache.get(tex);
      }
      for (let i = 0; i < pos.count; i++) {
        vec.fromBufferAttribute(pos, i);
        const inv =
          1 /
          (mvp.elements[3] * vec.x +
            mvp.elements[7] * vec.y +
            mvp.elements[11] * vec.z +
            mvp.elements[15]);
        q.copy(vec).applyMatrix4(mp);
        vec.applyMatrix4(mvp);
        let pt = {
          x: ((vec.x + 1) * ww) / 2,
          y: ((1 - vec.y) * hh) / 2,
          z: vec.z,
          lx: (((q.x + 1) * S) / 2) * inv,
          ly: (((1 - q.y) * S) / 2) * inv,
          lz: q.z * inv,
          inv,
          u: uv.getX(i) * inv,
          v: uv.getY(i) * inv,
        };
        vec.fromBufferAttribute(norm, i).transformDirection(m.matrixWorld);
        pt.shade =
          (0.64 + 0.095 * vec.y + 0.31 * Math.max(0, vec.dot(L))) *
          (0.75 + lit * 0.23);
        pts.push(pt);
      }
      for (let i = 0; i < (index?.length || pos.count); i += 3) {
        let a = pts[index ? index[i] : i],
          b = pts[index ? index[i + 1] : i + 1],
          d = pts[index ? index[i + 2] : i + 2];
        if (!shadow && camera.isPerspectiveCamera) {
          const inside = (v) => v.inv > 0 && v.z >= -1;
          if (!inside(a) || !inside(b) || !inside(d)) {
            let clipped = [],
              prev = d;
            for (const next of [a, b, d]) {
              if (inside(prev) !== inside(next)) {
                let t =
                    (camera.near - 1 / prev.inv) /
                    (1 / next.inv - 1 / prev.inv),
                  inter = { inv: 1 / camera.near, z: -1 };
                for (const key of ["x", "y", "u", "v", "lx", "ly", "lz"])
                  inter[key] =
                    (((1 - t) * prev[key]) / prev.inv +
                      (t * next[key]) / next.inv) /
                    camera.near;
                inter.shade = (1 - t) * prev.shade + t * next.shade;
                clipped.push(inter);
              }
              if (inside(next)) clipped.push(next);
              prev = next;
            }
            for (let k = 1; k < clipped.length - 1; k++)
              triangle(clipped[0], clipped[k], clipped[k + 1]);
            continue;
          }
        }
        triangle(a, b, d);
      }
      function triangle(a, b, d) {
        let x1 = b.x - a.x,
          y1 = b.y - a.y,
          x2 = d.x - a.x,
          y2 = d.y - a.y,
          det = x1 * y2 - y1 * x2;
        if (
          det >= -1e-7 ||
          Math.max(a.z, b.z, d.z) > 1 ||
          Math.min(a.z, b.z, d.z) < -1
        )
          return;
        let left = Math.max(0, Math.ceil(Math.min(a.x, b.x, d.x))),
          right = Math.min(ww - 1, Math.floor(Math.max(a.x, b.x, d.x))),
          top = Math.max(0, Math.ceil(Math.min(a.y, b.y, d.y))),
          bot = Math.min(hh - 1, Math.floor(Math.max(a.y, b.y, d.y)));
        if (left > right || top > bot) return;
        for (let y = top; y <= bot; y++)
          for (let x = left; x <= right; x++) {
            let v = ((x - a.x) * y2 - (y - a.y) * x2) / det,
              w = ((y - a.y) * x1 - (x - a.x) * y1) / det,
              u = 1 - v - w;
            if (u < -0.000001 || v < -0.000001 || w < -0.000001) continue;
            let idx = y * ww + x,
              z = a.z * u + b.z * v + d.z * w;
            if (z >= zbuf[idx]) continue;
            zbuf[idx] = z;
            if (shadow) continue;
            let t = 1 / (a.inv * u + b.inv * v + d.inv * w),
              shade = a.shade * u + b.shade * v + d.shade * w;
            let sx = Math.round((a.lx * u + b.lx * v + d.lx * w) * t),
              sy = Math.round((a.ly * u + b.ly * v + d.ly * w) * t),
              sz = (a.lz * u + b.lz * v + d.lz * w) * t - 0.00085;
            let blocked = 0;
            for (let k = -1; k <= 1; k++)
              for (let j = -1; j <= 1; j++)
                if (cacheShadow[(sy + k) * S + sx + j] < sz) blocked++;
            shade *= 1 - blocked * 0.023 * lit;
            let R = col.r * 255,
              G = col.g * 255,
              B = col.b * 255;
            if (texture) {
              let U =
                  Math.floor(
                    (((a.u * u + b.u * v + d.u * w) * t * tex.repeat.x) % 1) *
                      1024,
                  ) & 1023,
                V =
                  Math.floor(
                    (((a.v * u + b.v * v + d.v * w) * t * tex.repeat.y) % 1) *
                      1024,
                  ) & 1023,
                i = ((1023 - V) * 1024 + U) * 4;
              R = texture[i];
              G = texture[i + 1];
              B = texture[i + 2];
            }
            pix[4 * idx] = R * shade;
            pix[4 * idx + 1] = G * shade;
            pix[4 * idx + 2] = B * shade;
            pix[4 * idx + 3] = 255;
          }
      }
    });
  }
  if (shadowKey !== g) {
    cacheShadow = new Float32Array(S * S).fill(2);
    pass(lamp, S, S, cacheShadow, true);
    shadowKey = g;
  }
  pass(cam, W, H, depth, false);
  if (!cam.isPerspectiveCamera) {
    let unit = 2 / (cam.far - cam.near),
      steps = [1, 4, 10, 17].flatMap((n) => [n, -n, W * n, -W * n]);
    for (let i = 0; i < depth.length; i++)
      if (depth[i] < 1) {
        let occ = 0;
        for (let j of steps) {
          let diff = (depth[i] - depth[i + j]) / unit;
          if (diff > 0.38 && diff < 3) occ += 0.019;
        }
        if (occ > 0) for (let k = 0; k < 3; k++) pix[i * 4 + k] *= 1 - occ;
      }
  }
  ctx.putImageData(im, 0, 0);
  let out = c.getContext("2d");
  out.clearRect(0, 0, c.width, c.height);
  out.drawImage(buffer, 0, 0, c.width, c.height);
  c.style.filter = cam.isPerspectiveCamera
    ? "none"
    : "drop-shadow(1px 10px 10px #30291f20) drop-shadow(1px 3px 3px #30291f13)";
}
