import { start } from "./scene.js";

const $ = q => document.querySelector(q), root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (p, a, b) => clamp((p - a) / (b - a));
const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// The opening picture. The drive plays once as the robot saw it, then the picture
// opens to show where the robot really was. After that only the divider moves.
function opening() {
  const hero = $(".hero"), canvas = hero.querySelector("canvas"), knob = $(".knob"), tag = $(".gap"), button = $(".play");
  let view;
  try { view = start(canvas); } catch { return; }  // without WebGL the still picture stays
  root.classList.add("live");
  const { state, BEGIN, END } = view;
  const DRIVE = 4.8, HOLD = .4, OPEN = 1.2, LENGTH = DRIVE + HOLD + OPEN;  // seconds
  let clock = still ? LENGTH : 0, split = .5, last = 0, playing = !still, visible = true, queued = false;

  function frame(now) {
    queued = false;
    if (playing) {
      if (last) clock = Math.min(LENGTH, clock + Math.min(.05, (now - last) / 1000));
      last = now;
      if (clock === LENGTH) stop();
    }
    state.t = BEGIN + (END - BEGIN) * part(clock, 0, DRIVE);
    state.split = 1 + (split - 1) * ease(part(clock, DRIVE + HOLD, LENGTH));
    view.draw();
    hero.style.setProperty("--split", `${state.split * 100}%`);
    hero.classList.toggle("open", clock === LENGTH);
    const [x, y] = view.project((view.goal[0] + view.end[0]) / 2, (view.goal[1] + view.end[1]) / 2);
    tag.style.transform = `translate(${x}px, ${y}px)`;
    tag.classList.toggle("on", clock === LENGTH && x > canvas.clientWidth * state.split + 40);
    if (playing && visible) ask();
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  function stop() { playing = false; last = 0; button.textContent = clock === LENGTH ? "Replay" : "Play"; }
  function play() { if (clock === LENGTH) clock = 0; playing = true; last = 0; button.textContent = "Pause"; ask(); }
  button.textContent = playing ? "Pause" : "Replay";
  button.addEventListener("click", () => playing ? (stop(), ask()) : play());

  const set = v => { split = clamp(v, .03, .97); knob.setAttribute("aria-valuenow", Math.round(split * 100)); ask(); };
  knob.addEventListener("pointerdown", e => { knob.setPointerCapture(e.pointerId); });
  knob.addEventListener("pointermove", e => { if (knob.hasPointerCapture(e.pointerId)) { const b = canvas.getBoundingClientRect(); set((e.clientX - b.x) / b.width); } });
  knob.addEventListener("keydown", e => {
    const by = { ArrowLeft: -.04, ArrowRight: .04, Home: -1, End: 1 }[e.key];
    if (by) { e.preventDefault(); set(split + by); }
  });
  new ResizeObserver(() => { view.resize(); ask(); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; if (visible) ask(); }).observe(canvas);
  canvas.addEventListener("webglcontextlost", () => root.classList.remove("live"));
}

// One dot for every recorded drive, placed at its true distance from the goal.
function drives() {
  const NS = "http://www.w3.org/2000/svg", names = { false: "False arrival", real: "Real arrival", failed: "Reported failure" };
  const make = (tag, set, parent) => { const n = document.createElementNS(NS, tag); for (const k in set) n.setAttribute(k, set[k]); parent.append(n); return n; };
  const tip = $(".tip");
  for (const svg of document.querySelectorAll("[data-drives]")) {
    const list = window.DRIVES[svg.dataset.drives];
    const fill = () => {
      const w = svg.clientWidth, narrow = w < 600, r = narrow ? 4.5 : 6.5, x = m => r + 2 + Math.sqrt(m / 2.75) * (w - 2 * r - 4);  // square root scale: more room near the goal
      const done = [];
      list.map((d, i) => [...d, i]).sort((a, b) => a[0] - b[0]).forEach(([m, turn, kind, i]) => {
        let y = 0; const cx = x(m);
        while (done.some(q => Math.hypot(q.cx - cx, q.y - y) < 2 * r + 1.5)) y += 1;
        done.push({ cx, y, m, turn, kind, i });
      });
      const h = Math.max(...done.map(d => d.y)) + 2 * r + 46, base = h - 34 - r;
      svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.style.height = `${h}px`;
      make("rect", { x: 0, y: 0, width: x(.3), height: base + r + 6, class: "inside" }, svg);
      for (const m of narrow ? [0, .3, 1, 2] : [0, .1, .3, 1, 2]) make("text", { x: m ? x(m) : 0, y: h - 6, "text-anchor": m ? "middle" : "start" }, svg).textContent = m === .3 ? "0.3 m limit" : m ? `${m} m` : "Goal";
      done.forEach(({ cx, y, m, turn, kind, i }) => {
        const c = make("circle", { cx, cy: base - y, r: kind === "failed" ? r - 1 : r, class: kind }, svg);
        c.addEventListener("pointerenter", () => {
          const b = c.getBoundingClientRect();
          tip.textContent = `Drive ${i + 1}: ${names[kind].toLowerCase()}, ${m.toFixed(2)} m from the goal, ${turn.toFixed(2)} rad off heading`;
          tip.style.transform = `translate(${clamp(b.x + b.width / 2, 130, innerWidth - 130)}px, ${b.y - 10}px) translate(-50%, -100%)`; tip.classList.add("on");
        });
        c.addEventListener("pointerleave", () => tip.classList.remove("on"));
      });
    };
    fill(); new ResizeObserver(fill).observe(svg.parentElement);
  }
}

opening();
drives();
