// Renders the still of the Aislekeeper warehouse for the home page.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

window.go = (canvas, data, runKey, time) => {
  const { width: W, height: H, map, jobs, moves, runs } = data, n = jobs.length;
  const step = { s: 0, r: 1, l: -1, d: W, u: -W }, text = moves[runs[runKey][2][0]];
  let at = jobs.map(j => j[0]), turn = jobs.map(() => 0);
  const arrived = jobs.map(() => false);
  for (let t = 0; t < time; t++) at = at.map((c, i) => {
    const m = text[t * n + i]; if (m !== "s") turn[i] = { r: 0, u: Math.PI / 2, l: Math.PI, d: -Math.PI / 2 }[m];
    if (c + step[m] === jobs[i][1]) arrived[i] = true; return c + step[m]; });
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  r.setSize(1200, 1500, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
  const s = new THREE.Scene(); s.background = new THREE.Color("#33416f"); s.fog = new THREE.Fog("#33416f", 20, 38);
  s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .55;
  const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .55, ...o });
  const add = (g, m, x, y, z, p = s) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  add(new THREE.PlaneGeometry(120, 120), mat("#46568c", { roughness: .8 }), 0, 0, 0).rotation.x = -Math.PI / 2;
  const post = mat("#24305a"), board = mat("#8794c2"), box = [mat("#e9edf8"), mat("#c3cce6"), mat("#a9b5da")], X = c => c % W - 16, Z = c => Math.floor(c / W) - 7;
  let k = 7; const rnd = () => (k = k * 16807 % 2147483647) / 2147483647;
  for (let row = 1; row < H - 1; row++) for (let a = 1; a < W - 1; a++) {
    let b = a; while (b < W - 1 && map[row * W + b] === "@") b++;
    if (b === a) continue;
    const len = b - a, cx = a + len / 2 - .5 - 16, z = row - 7;
    for (const y of [.18, .62]) add(new THREE.BoxGeometry(len - .1, .05, .74), board, cx, y, z);
    for (let x = 0; x <= len; x += 3) for (const d of [-.34, .34]) add(new THREE.BoxGeometry(.06, .7, .06), post, Math.min(a + x, b - .1) - .45 - 16, .35, z + d);
    for (const y of [.205, .645]) for (let x = 0; x < len; x += .5) if (rnd() < .78) { const h = .2 + rnd() * .24; add(new RoundedBoxGeometry(.4, h, .56, 2, .02), box[Math.floor(rnd() * 3)], a + x - 16 - .2, y + h / 2, z); }
    a = b;
  }
  const white = mat("#ffffff", { roughness: .35, clearcoat: .5 }), dark = mat("#1b2444"), orange = mat("#ee5a28", { roughness: .45 });
  at.forEach((c, i) => {
    const g = new THREE.Group(); g.position.set(X(c), 0, Z(c)); g.rotation.y = turn[i]; s.add(g);
    add(new RoundedBoxGeometry(.78, .2, .62, 4, .07), white, 0, .2, 0, g); add(new RoundedBoxGeometry(.6, .06, .5, 3, .02), dark, 0, .32, 0, g);
    for (const x of [-.22, .22]) for (const d of [-.29, .29]) { const w = add(new THREE.CylinderGeometry(.1, .1, .07, 24), dark, x, .1, d, g); w.rotation.x = Math.PI / 2; }
    if (!arrived[i]) add(new RoundedBoxGeometry(.46, .34, .42, 3, .03), orange, 0, .52, 0, g);
  });
  const e = +runKey.split(".")[1], bar = new THREE.Group(); bar.position.set(X(e), 0, Z(e)); s.add(bar);
  for (const d of [-.36, .36]) add(new THREE.BoxGeometry(.07, .8, .07), dark, 0, .4, d, bar);
  add(new RoundedBoxGeometry(.08, .22, .92, 2, .02), orange, 0, .66, 0, bar); add(new RoundedBoxGeometry(.08, .16, .92, 2, .02), white, 0, .36, 0, bar);
  const sun = new THREE.DirectionalLight("#fff", 2.6); sun.position.set(-9, 16, 8); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 }); s.add(sun);
  const cam = new THREE.PerspectiveCamera(30, .8, .1, 100); const [px, py, pz, tx, ty, tz] = window.view || [9, 11, 16, 1.5, 0, 0];
  cam.position.set(px, py, pz); cam.lookAt(tx, ty, tz); r.render(s, cam);
};
