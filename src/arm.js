// The home page's opening: a robot arm that moves blocks to wherever the visitor clicks.
// Joint angles are solved directly from the gripper position (two-link inverse kinematics).
import {
  CanvasTexture, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry,
  PMREMGenerator, Raycaster, RingGeometry, Scene, Shape, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const SHOULDER = .56, UPPER = 1.02, FORE = .94, TOOL = .4, SIDE = .2;  // link lengths in metres
const NEAR = .68, FAR = 1.52, SIZE = .22, HOVER = 1.02;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const turnTo = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));

const white = new MeshPhysicalMaterial({ color: "#eceef4", roughness: .42, clearcoat: .55, clearcoatRoughness: .22 });  // painted castings
const navy = new MeshPhysicalMaterial({ color: "#1a2350", roughness: .38, clearcoat: .3, clearcoatRoughness: .3 });      // plastic joint covers
const metal = new MeshStandardMaterial({ color: "#b9bdc7", metalness: 1, roughness: .32 });
const dark = new MeshStandardMaterial({ color: "#23262f", metalness: .6, roughness: .5 });
const rubber = new MeshStandardMaterial({ color: "#15171d", roughness: .9 });
const orange = new MeshPhysicalMaterial({ color: "#ee5a28", roughness: .55, clearcoat: .15, clearcoatRoughness: .5 });
const line = new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: .3 });
const spot = new MeshBasicMaterial({ color: "#ffffff" });

const scene = new Scene();
const add = (geometry, material, parent, x = 0, y = 0, z = 0) => {
  const m = new Mesh(geometry, material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m);
  return m;
};
const group = (parent, x = 0, y = 0, z = 0) => { const g = new Group(); g.position.set(x, y, z); parent.add(g); return g; };
const drum = (r, h, bevel = .015) => {  // a cylinder with softened edges, along z
  const s = new Shape(); s.absarc(0, 0, r - bevel, 0, Math.PI * 2);
  const g = new ExtrudeGeometry(s, { depth: h - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 48 });
  g.translate(0, 0, -h / 2 + bevel); return g;
};
const tube = (r1, r2, length) => { const g = new CylinderGeometry(r2, r1, length, 48); g.rotateZ(-Math.PI / 2); g.translate(length / 2, 0, 0); return g; };
const upright = g => { g.rotateX(-Math.PI / 2); return g; };
function brick(w, h, d, bevel) {
  const s = new Shape(), x = w / 2 - bevel, y = h / 2 - bevel;
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  const g = new ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 });
  g.translate(0, 0, -d / 2 + bevel); return g;
}

const ringOf = (r, h) => drum(r, h, .006);
const bolts = (parent, count, radius, z, size = .011) => {  // a circle of screws on the face of a joint
  for (let i = 0; i < count; i++) { const a = (i + .5) / count * Math.PI * 2; add(drum(size, .012, .003), metal, parent, Math.cos(a) * radius, Math.sin(a) * radius, z); }
};
function joint(parent, r, h, z) {  // casting, seams, cover and screws
  const g = group(parent, 0, 0, z);
  add(drum(r, h, .02), white, g);
  for (const s of [-1, 1]) {
    add(ringOf(r + .0015, .008), dark, g, 0, 0, s * (h / 2 - .045));
    add(ringOf(r * .86, .02), metal, g, 0, 0, s * (h / 2 + .002));
    add(drum(r * .8, .04, .014), navy, g, 0, 0, s * (h / 2 + .008));
    bolts(g, 6, r * .62, s * (h / 2 + .028), r * .06);
  }
  return g;
}
function link(parent, r1, r2, length, start, z = 0) {  // a tube with a metal collar at each end
  const g = group(parent, 0, 0, z);
  add(tube(r1, r2, length), white, g);
  const collar = (x, r) => { const c = new CylinderGeometry(r, r, .035, 48); c.rotateZ(Math.PI / 2); add(c, metal, g, x); const s = new CylinderGeometry(r + .001, r + .001, .007, 48); s.rotateZ(Math.PI / 2); add(s, dark, g, x + (x < length / 2 ? .03 : -.03)); };
  collar(start, r1 + .004); collar(length - start * .92, r2 + .005);
  return g;
}

// The arm. Each group is one joint.
const base = group(scene);
add(upright(drum(.31, .05, .008)), metal, scene, 0, .025);
add(upright(drum(.255, .07, .02)), navy, scene, 0, .08);
const plate = group(scene, 0, .05); plate.rotation.x = -Math.PI / 2; bolts(plate, 8, .283, .004, .015);
add(upright(drum(.2, .34, .02)), white, base, 0, .27);
add(upright(ringOf(.2015, .008)), dark, base, 0, .15); add(upright(ringOf(.206, .03)), metal, base, 0, .125);
const shoulder = group(base, 0, SHOULDER);
joint(shoulder, .17, .5, .05); link(shoulder, .115, .1, UPPER, .19, SIDE);
const elbow = group(shoulder, UPPER);
joint(elbow, .14, .42, SIDE / 2); link(elbow, .09, .075, FORE, .165);
const wrist = group(elbow, FORE);
joint(wrist, .105, .24, 0);
const tool = group(wrist);
add(tube(.07, .07, .12), white, tool, .06);
{ const c = new CylinderGeometry(.078, .078, .03, 48); c.rotateZ(Math.PI / 2); add(c, metal, tool, .185); }
add(brick(.08, .13, .3, .016), navy, tool, .235);
add(brick(.016, .06, .37, .003), metal, tool, .283);  // the rail the fingers slide on
const fingers = [1, -1].map(side => {
  const f = group(tool, .28); f.userData.side = side;
  add(brick(.045, .085, .06, .006), dark, f, .026, 0, side * .012);
  add(brick(.17, .06, .022, .005), metal, f, .11, 0, side * .012);
  add(brick(.1, .066, .013, .004), rubber, f, .142, 0, -side * .006);
  return f;
});
const blocks = [[1.05, .75, .5], [-.35, 1.2, .2], [-1.12, -.35, 1]].map(([x, z, turn]) => {
  const m = add(brick(SIZE, SIZE, SIZE, .014), orange, scene, x, SIZE / 2, z); m.rotation.y = turn; return m;
});
const flat = (a, b, material) => { const m = add(new RingGeometry(a, b, 96), material, scene, 0, .004); m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = false; return m; };
flat(FAR + .19, FAR + .2, line);
const marker = flat(.15, .166, spot); marker.visible = false;
const floor = add(new PlaneGeometry(40, 40), new MeshStandardMaterial({ color: "#33416f", roughness: .75 }), scene);
floor.rotation.x = -Math.PI / 2; floor.castShadow = false;

// Soft dark patches where objects meet the floor, which direct lights alone do not give.
const patch = document.createElement("canvas"); patch.width = patch.height = 128;
{ const c = patch.getContext("2d"), g = c.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, "rgba(8,11,30,.85)"); g.addColorStop(.45, "rgba(8,11,30,.42)"); g.addColorStop(1, "rgba(8,11,30,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
const soft = new CanvasTexture(patch);
const contact = size => { const m = flat(0, 1, new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false })); m.geometry = new PlaneGeometry(size, size); m.position.y = .002; return m; };
contact(1.15);
const under = blocks.map(() => contact(.5));
const ground = () => blocks.forEach((b, i) => { under[i].position.set(b.position.x, .002 + i * .0003, b.position.z); under[i].material.opacity = Math.max(0, 1 - (b.position.y - SIZE / 2) * 3); });

// Pose of the gripper: direction, distance and height, its own turn, and finger opening.
const now = { a: .5, r: 1.05, y: HOVER, turn: .5, open: 1 };
function pose() {
  const dx = now.r, dy = now.y + TOOL - SHOULDER, d = Math.min(Math.hypot(dx, dy), UPPER + FORE - .001);
  const lift = Math.atan2(dy, dx) + Math.acos((UPPER ** 2 + d * d - FORE ** 2) / (2 * UPPER * d));
  const bend = Math.acos((UPPER ** 2 + FORE ** 2 - d * d) / (2 * UPPER * FORE)) - Math.PI;
  base.rotation.y = now.a; shoulder.rotation.z = lift; elbow.rotation.z = bend;
  wrist.rotation.z = -Math.PI / 2 - lift - bend;  // the gripper always points down
  tool.rotation.x = now.a - now.turn;
  for (const f of fingers) f.position.z = f.userData.side * (SIZE / 2 + .018 + now.open * .045);
}

export function startArm(canvas, still) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace; renderer.toneMapping = NeutralToneMapping; renderer.setClearColor(0x33416f);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const small = Math.min(innerWidth, innerHeight) < 600, LIGHTS = small ? 4 : 9;
  const studio = new PMREMGenerator(renderer);
  scene.environment = studio.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .34; studio.dispose();
  for (let i = 0; i < LIGHTS; i++) {  // several offset lights make one soft shadow
    const a = i / LIGHTS * Math.PI * 2, l = new DirectionalLight("#fff4e6", 3 / LIGHTS);
    l.position.set(-3.2 + Math.cos(a) * .36, 6, 2.6 + Math.sin(a) * .36); l.castShadow = true;
    l.shadow.mapSize.setScalar(small ? 1024 : 2048); l.shadow.radius = 5; l.shadow.normalBias = .02; l.shadow.bias = -.0004;
    Object.assign(l.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 1, far: 14 });
    scene.add(l);
  }
  const camera = new PerspectiveCamera(26, 1, .1, 40);
  let W = 1, H = 1;
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    const tall = W / H < 1.1, far = tall ? 11.6 : 8.1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.position.set(-.12 * far, .5 * far, .86 * far); camera.lookAt(0, .55, 0);
    camera.setViewOffset(W, H, tall ? 0 : -W * .215, 0, W, H); camera.updateMatrixWorld();
  }

  const steps = [];  // the movements still to make
  let held = null, step = null, wanted = null, last = 0, next = 0, queued = false, visible = true;
  const topOf = (m, moving) => !blocks.some(b => b !== m && b !== moving && b.position.y > m.position.y && Math.hypot(b.position.x - m.position.x, b.position.z - m.position.z) < .05);
  const reach = (x, z) => { const r = Math.hypot(x, z) || 1, k = clamp(r, NEAR, FAR) / r; return [x * k, z * k]; };
  const over = (x, z) => ({ a: Math.atan2(-z, x), r: Math.hypot(x, z) });

  function send(x, z) {
    if (steps.length || step) return;
    let m; do { m = blocks[next++ % blocks.length]; } while (!topOf(m));
    [x, z] = reach(x, z);
    let y = SIZE / 2, turn = Math.atan2(-z, x);
    const below = blocks.filter(b => b !== m && topOf(b, m) && Math.hypot(b.position.x - x, b.position.z - z) < .38)[0];
    if (below) { x = below.position.x; z = below.position.z; y = below.position.y + SIZE; turn = below.rotation.y; }  // close to a block means on top of it
    const from = over(m.position.x, m.position.z), to = over(x, z);
    marker.visible = !below; marker.position.set(x, .004, z);
    const square = (t, a) => t + Math.round((a - t) / (Math.PI / 2)) * Math.PI / 2;  // a block looks the same every quarter turn
    const pick = square(m.rotation.y, from.a), put = square(turn, to.a);
    steps.push(
      { ...from, y: HOVER, turn: pick, open: 1, s: .95 }, { y: m.position.y, s: .5 },
      { open: 0, s: .18, end: () => { held = m; } }, { y: HOVER, s: .5 },
      { ...to, turn: put, s: 1.15 }, { y, s: .5 },
      { open: 1, s: .18, end: () => { held = null; m.position.set(x, y, z); m.rotation.y = put; marker.visible = false; } }, { y: HOVER, s: .5 });
    if (still) while (steps.length) finish(steps.shift());
    ask();
  }
  function finish(s) { const { s: _, end, ...to } = s; Object.assign(now, to); carry(); end?.(); }
  function carry() { if (held) { const x = Math.cos(now.a) * now.r, z = -Math.sin(now.a) * now.r; held.position.set(x, now.y, z); held.rotation.y = now.turn; } }

  function frame(time) {
    queued = false;
    const dt = last ? Math.min(.05, (time - last) / 1000) : 1 / 60; last = time;
    let busy = true;
    if (!step && steps.length) {
      const { s, end, ...to } = steps.shift();
      if (to.a !== undefined) { const a = turnTo(now.a, to.a), shift = a - to.a; to.a = a; if (to.turn !== undefined) to.turn += shift; }
      step = { from: { ...now }, to, s, end, t: 0 };
    }
    if (step) {
      step.t = Math.min(1, step.t + dt / step.s);
      const k = step.t ** 3 * (10 - 15 * step.t + 6 * step.t ** 2);  // starts and stops gently
      for (const key in step.to) now[key] = step.from[key] + (step.to[key] - step.from[key]) * k;
      carry();
      if (step.t === 1) { step.end?.(); step = null; }
    } else if (wanted && !still) {  // between jobs the gripper leans toward the pointer
      const to = over(...wanted), k = 1 - Math.exp(-dt * 5), a = turnTo(now.a, to.a) - now.a, r = to.r - now.r;
      now.a += a * k; now.turn += a * k; now.r += r * k;
      busy = Math.abs(a) + Math.abs(r) > .002;
    } else busy = false;
    pose(); ground(); renderer.render(scene, camera);
    if (busy && visible) ask(); else last = 0;
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(frame); } }

  const ray = new Raycaster(), level = new Plane(new Vector3(0, 1, 0), 0), hit = new Vector3();
  const pick = e => {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2((e.clientX - b.x) / b.width * 2 - 1, 1 - (e.clientY - b.y) / b.height * 2), camera);
    return ray.ray.intersectPlane(level, hit) ? reach(hit.x, hit.z) : null;
  };
  canvas.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    wanted = pick(e);
    if (wanted && !step && !steps.length) { marker.visible = true; marker.position.set(wanted[0], .004, wanted[1]); }
    ask();
  });
  canvas.addEventListener("pointerleave", () => { wanted = null; if (!step && !steps.length) marker.visible = false; ask(); });
  canvas.addEventListener("click", e => { const p = pick(e); if (p) send(...p); });
  new ResizeObserver(() => { resize(); ask(); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; if (visible) ask(); }).observe(canvas);
  resize(); pose();
  return { send, ask, blocks, busy: () => !!(step || steps.length), now };
}
