// The opening scene: one recorded drive, shown as the robot believed it and as it really was.
// Wall, pillar and robot positions are in metres and come from the simulator's world file.
import {
  CatmullRomCurve3, CircleGeometry, CylinderGeometry,
  DirectionalLight, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RingGeometry,
  Scene, ShadowMaterial, Shape, SRGBColorSpace, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const { samples, moved, goal } = window.RUN;
const BEGIN = 1.9, END = 10.68;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => k * k * (3 - 2 * k);
const at = (x, y, h = 0) => new Vector3(x, h, -y);

// Each world has its own paint. Geometry and lighting are shared.
const PAINT = {
  truth:  { wall: "#f8f9fd", floor: "#d9dfee", pillar: "#ffffff", ground: "#26325f", shade: .2, body: "#f4693a", trim: "#232c50", trail: "#f4693a", goal: "#1b2444" },
  belief: { wall: "#6373ab", floor: "#42528a", pillar: "#7c8bbd", ground: "#0a1030", shade: .4, body: "#ffffff", trim: "#1b2550", trail: "#ffffff", goal: "#ffffff" },
};
const paint = {};
for (const name of ["wall", "floor", "pillar", "body", "trim"]) paint[name] = name === "body" ? new MeshPhysicalMaterial({ roughness: .4, clearcoat: .5, clearcoatRoughness: .25 }) : new MeshStandardMaterial({ roughness: .75 });
const hub = new MeshStandardMaterial({ color: "#b9bdc7", metalness: 1, roughness: .32 }), tyre = new MeshStandardMaterial({ color: "#15171d", roughness: .9 });
for (const name of ["trail", "goal"]) paint[name] = new MeshBasicMaterial();
const ground = new ShadowMaterial();
const ghostPaint = new MeshStandardMaterial({ color: "#42528a", roughness: .5 });
const ghostTrim = new MeshStandardMaterial({ color: "#1b2550", roughness: .8 });
const ghostLine = new MeshBasicMaterial({ color: "#42528a" });

const scene = new Scene();
const mesh = (geometry, material, parent = scene, cast = true) => {
  const m = new Mesh(geometry, material);
  m.castShadow = cast; m.receiveShadow = true; parent.add(m);
  return m;
};
const hexagon = (r, x = 0, y = 0) => Array.from({ length: 6 }, (_, i) => new Vector2(x + r * Math.cos(i * Math.PI / 3), y + r * Math.sin(i * Math.PI / 3)));
const solid = (shape, height, material, bevel = .025) => {
  const g = new ExtrudeGeometry(shape, { depth: height - bevel, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 40 });
  g.rotateX(-Math.PI / 2);
  return mesh(g, material);
};

// Arena. The real walls are about 1 m tall and are drawn lower so the floor stays visible.
const WALL = .3;
const ring = new Shape(hexagon(3.3)); ring.holes.push(new Shape(hexagon(2.93)));
solid(ring, WALL, paint.wall);
for (const [x, y, r] of [[3.5, 0, 1.172], [1.8, 2.7, .806], [1.8, -2.7, .806], [-1.8, 2.7, .806], [-1.8, -2.7, .806]])
  solid(new Shape(hexagon(r, x, y)), WALL + .001, paint.wall);
const floor = mesh(new CircleGeometry(3.1, 6), paint.floor, scene, false);
floor.rotation.x = -Math.PI / 2; floor.position.y = .004;
const post = new LatheGeometry([[0, .5], [.125, .5], [.139, .496], [.147, .488], [.15, .475], [.15, 0]].reverse().map(p => new Vector2(...p)), 48);
for (const x of [-1.1, 0, 1.1]) for (const y of [-1.1, 0, 1.1]) mesh(post, paint.pillar).position.copy(at(x, y));
const table = mesh(new PlaneGeometry(60, 60), ground, scene, false);
table.rotation.x = -Math.PI / 2;

// Goal: the 0.3 m circle an arrival must end inside.
for (const [a, b] of [[.285, .3], [0, .022]]) {
  const m = mesh(new RingGeometry(a, b, 72), paint.goal, scene, false);
  m.rotation.x = -Math.PI / 2; m.position.copy(at(goal[0], goal[1], .009));
}

// A TurtleBot3 Waffle, simplified to its plates, wheels and lidar.
function rounded(w, d, r) {
  const s = new Shape(), x = w / 2, y = d / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
function robot(body, trim) {
  const g = new Group();
  const plate = (w, d, h, y, mat) => { const m = solid(rounded(w, d, .05), h, mat, .008); g.add(m); m.position.y = y; };
  plate(.27, .24, .045, .03, body); plate(.21, .19, .03, .075, trim); plate(.27, .24, .035, .105, body);
  const wheel = new CylinderGeometry(.04, .04, .03, 32); wheel.rotateX(Math.PI / 2);
  for (const [x, z] of [[.055, .135], [.055, -.135], [-.075, .135], [-.075, -.135]]) {
    mesh(wheel, tyre, g).position.set(x, .04, z);
    const cap = new CylinderGeometry(.022, .022, .034, 32); cap.rotateX(Math.PI / 2); mesh(cap, hub, g).position.set(x, .04, z);
  }
  for (const x of [-.11, .11]) for (const z of [-.09, .09]) mesh(new CylinderGeometry(.006, .006, .07, 12), hub, g).position.set(x, .085, z);  // standoffs between the plates
  mesh(new CylinderGeometry(.045, .05, .02, 40), trim, g).position.set(-.02, .148, 0);
  mesh(new CylinderGeometry(.042, .042, .03, 40), body, g).position.set(-.02, .173, 0);
  mesh(new CylinderGeometry(.012, .012, .006, 20), trim, g).position.set(.1, .143, 0);
  scene.add(g);
  return g;
}
const main = robot(paint.body, paint.trim), ghost = robot(ghostPaint, ghostTrim);

// Trails are drawn as flat tubes and revealed by draw range.
function trail(points, material, height = .012) {
  const curve = new CatmullRomCurve3(points.map(p => at(p[0], p[1], height)), false, "centripetal");
  const seg = points.length * 6, m = mesh(new TubeGeometry(curve, seg, .011, 6), material, scene, false);
  m.receiveShadow = false; m.userData.count = seg * 36;
  return m;
}
const smoothed = (rows, x, y) => rows.map((_, i) => {  // the camera's 1 cm noise would make the line shake
  const near = rows.slice(Math.max(0, i - 2), i + 3);
  return [near.reduce((s, r) => s + r[x], 0) / near.length, near.reduce((s, r) => s + r[y], 0) / near.length];
});
const split = samples.findIndex(s => s[0] >= moved);
const beliefPath = smoothed(samples, 4, 5);
const truthPath = [...smoothed(samples.slice(0, split), 1, 2), ...smoothed(samples.slice(split), 1, 2)];
const trails = {
  belief: trail(beliefPath, paint.trail),
  before: trail(truthPath.slice(0, split), paint.trail, .017),
  after: trail(truthPath.slice(split), paint.trail),
  ghost: trail(beliefPath, ghostLine),
};
const gap = mesh(new CylinderGeometry(.006, .006, 1, 8), new MeshBasicMaterial({ color: "#1b2444" }), scene, false);

function where(t, path, heading) {
  let i = 0;
  while (i + 2 < samples.length && samples[i + 1][0] <= t) i++;
  const jump = path === truthPath && i === split - 1;
  const k = jump ? smooth(clamp((t - samples[i][0]) / (samples[i + 1][0] - samples[i][0]))) : clamp((t - samples[i][0]) / (samples[i + 1][0] - samples[i][0]));
  return { x: mix(path[i][0], path[i + 1][0], k), y: mix(path[i][1], path[i + 1][1], k), a: mix(samples[i][heading], samples[i + 1][heading], k), i: i + k, lift: jump ? Math.sin(k * Math.PI) * .35 : 0 };
}
const place = (g, p) => { g.position.copy(at(p.x, p.y, p.lift)); g.rotation.y = p.a; };
const reveal = (m, k) => { m.visible = k > 0; m.geometry.setDrawRange(0, Math.floor(m.userData.count * clamp(k) / 36) * 36); };

export function start(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.outputColorSpace = SRGBColorSpace; renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  renderer.setScissorTest(true); renderer.autoClear = false;
  const small = Math.min(innerWidth, innerHeight) < 600, LIGHTS = small ? 3 : 6;
  const studio = new PMREMGenerator(renderer);
  scene.environment = studio.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .42; studio.dispose();
  for (let i = 0; i < LIGHTS; i++) {  // several offset lights make one soft shadow
    const a = i / LIGHTS * Math.PI * 2, l = new DirectionalLight("#fff8ef", 2.3 / LIGHTS);
    l.position.set(-1.5 + Math.cos(a) * .55, 6.2, -5.2 + Math.sin(a) * .55); l.castShadow = true;
    l.shadow.mapSize.setScalar(small ? 1024 : 2048); l.shadow.radius = 5; l.shadow.normalBias = .02; l.shadow.bias = -.0004;
    Object.assign(l.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 1, far: 16 });
    scene.add(l);
  }
  const camera = new PerspectiveCamera(24, 1, .1, 60);
  const state = { t: END, split: .5, rise: 0, ghost: 0 };
  let W = 1, H = 1;

  function dress(name) {
    const p = PAINT[name];
    for (const k in paint) paint[k].color.set(p[k]);
    ground.color.set(p.ground); ground.opacity = p.shade;
    const real = name === "truth", b = where(state.t, beliefPath, 6), r = where(state.t, truthPath, 3);
    place(main, real ? r : b); place(ghost, b);
    // Until the move both robots are in the same place, so only one is drawn.
    const apart = state.ghost * clamp((state.t - moved + .03) / .15);
    ghost.visible = real && apart > .01; ghost.scale.setScalar(Math.max(.001, apart));
    const n = samples.length - 1;
    reveal(trails.belief, real ? 0 : b.i / n);
    reveal(trails.ghost, real && apart > .01 ? b.i / n : 0);
    reveal(trails.before, real ? r.i / (split - 1) : 0);
    reveal(trails.after, real ? (r.i - split) / (n - split) : 0);
    const from = at(goal[0], goal[1], .02), to = at(r.x, r.y, .02);
    gap.visible = real && state.t >= END - .05;
    gap.position.copy(from).add(to).multiplyScalar(.5); gap.scale.y = from.distanceTo(to);
    gap.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.clone().sub(from).normalize());
  }

  function aim() {
    const tall = W / H < .9, k = smooth(state.rise);
    const target = at(mix(tall ? .5 : .35, .25, k), mix(-1.13, -.75, k), 0);
    const far = mix(tall ? 12.5 : 9.6, tall ? 17 : 13.5, k), up = mix(.66, 1.5, k), turn = mix(tall ? .16 : .1, 0, k);
    camera.position.set(target.x - Math.cos(up) * Math.cos(turn) * far, Math.sin(up) * far, target.z + Math.cos(up) * Math.sin(turn) * far);
    camera.up.set(k > .5 ? 1 : 0, k > .5 ? .0001 : 1, 0); camera.lookAt(target);
    if (k <= .5) { camera.up.set(0, 1, 0); camera.lookAt(target); }
    camera.aspect = W / H;
    camera.setViewOffset(W, H, -W * (tall ? 0 : .06), -H * .02, W, H);
    camera.updateMatrixWorld();
  }

  function draw() {
    aim();
    const x = Math.round(W * state.split);
    if (x > 0) { dress("belief"); renderer.setClearColor(0x3a487a); renderer.setScissor(0, 0, x, H); renderer.clear(); renderer.render(scene, camera); }
    if (x < W) { dress("truth"); renderer.setClearColor(0xe6eaf5); renderer.setScissor(x, 0, W - x, H); renderer.clear(); renderer.render(scene, camera); }
  }
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H, false); renderer.setViewport(0, 0, W, H);
  }
  const project = (x, y, h = 0) => { const v = at(x, y, h).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  resize();
  return { state, draw, resize, project, BEGIN, END, end: truthPath[samples.length - 1], goal };
}
