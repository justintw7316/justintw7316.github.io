// Plays the same event for three planning methods at once. Every run was
// computed beforehand by the C++ planner. This file only draws the moves.
(() => {
  const box = document.querySelector(".fleet");
  const data = window.REPLAYS;
  if (!box || !data) return;
  const { width, height, map, jobs, interval, moves, runs } = data;
  const robots = jobs.length;
  const step = { s: 0, r: 1, l: -1, d: width, u: -width };
  const colour = { floor: "#28345c", shelf: "#4f5f96", robot: "#fff", late: "#ff7a45", done: "#8f9cc6", goal: "#a9b5da" };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lastEvent = Math.max(...Object.keys(runs).filter(k => k !== "none").map(k => +k.slice(1).split(".")[0]));

  // Positions of all robots at every step, computed once per distinct run.
  const cache = new Map();
  const unpack = index => {
    if (cache.has(index)) return cache.get(index);
    const text = moves[index], places = [jobs.map(j => j[0])], arrived = jobs.map(() => Infinity);
    for (let t = 0; t * robots < text.length; t++) {
      places.push(places[t].map((cell, i) => cell + step[text[t * robots + i]]));
    }
    places.forEach((row, t) => row.forEach((cell, i) => { if (cell === jobs[i][1]) arrived[i] = Math.min(arrived[i], t); }));
    const run = { places, arrived };
    cache.set(index, run);
    return run;
  };

  const yards = [...box.querySelectorAll(".yard")].map(el => ({
    el, canvas: el.querySelector("canvas"), out: el.querySelector("output"), run: null, changed: [],
  }));
  const play = box.querySelector("[data-play]"), slider = box.querySelector("[data-time]"), note = box.querySelector("[data-note]");
  let time = 0, end = 0, event = null, playing = false, before = 0, visible = false;

  const load = (key, from) => {
    event = key === "none" ? null : { kind: key[0], time: +key.slice(1).split(".")[0], id: +key.split(".")[1] };
    yards.forEach((yard, i) => {
      yard.run = unpack(runs[key][i][0]);
      yard.changed = runs[key][i][1];
    });
    const finish = yards.map(({ run }) => Math.max(...run.arrived.filter(Number.isFinite)));
    end = Math.min(Math.max(...finish) + 3, Math.max(...yards.map(y => y.run.places.length - 1)));
    slider.max = end;
    time = from;
    note.textContent = !event ? "Click an aisle to block it, or click a robot to stop it."
      : event.kind === "c" ? `Aisle blocked at step ${event.time}. Click another spot to try again.`
      : `Robot stopped for ${data.stop} steps at step ${event.time}. Click another spot to try again.`;
    draw();
  };

  const draw = () => {
    const now = Math.floor(time), part = time - now;
    for (const { canvas, out, run, changed } of yards) {
      const ratio = Math.min(devicePixelRatio || 1, 2), size = canvas.clientWidth / (width - 2);
      const w = Math.round(canvas.clientWidth * ratio), h = Math.round(size * (height - 2) * ratio);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const g = canvas.getContext("2d");
      g.setTransform(size * ratio, 0, 0, size * ratio, -size * ratio, -size * ratio);  // one unit is one cell, without the outer wall
      g.fillStyle = colour.floor;
      g.fillRect(0, 0, width, height);
      g.fillStyle = colour.shelf;
      for (let row = 1; row < height - 1; row++) {
        for (let from = 1; from < width - 1; from++) {
          let to = from;
          while (to < width - 1 && map[row * width + to] === "@") to++;
          if (to > from) { g.beginPath(); g.roundRect(from + .04, row + .12, to - from - .08, .76, .14); g.fill(); from = to; }
        }
      }
      const at = (t, i) => run.places[Math.min(t, run.places.length - 1)][i];
      jobs.forEach(([, goal], i) => {
        if (run.arrived[i] <= time) return;
        g.strokeStyle = colour.goal; g.lineWidth = .09;
        g.beginPath(); g.arc(goal % width + .5, Math.floor(goal / width) + .5, .24, 0, 7); g.stroke();
      });
      if (event && event.kind === "c" && time >= event.time) {
        const x = event.id % width, y = Math.floor(event.id / width);
        g.fillStyle = colour.late; g.beginPath(); g.roundRect(x + .04, y + .04, .92, .92, .12); g.fill();
        g.strokeStyle = colour.floor; g.lineWidth = .15; g.lineCap = "round";
        g.beginPath(); g.moveTo(x + .3, y + .3); g.lineTo(x + .7, y + .7); g.moveTo(x + .7, y + .3); g.lineTo(x + .3, y + .7); g.stroke();
      }
      let late = 0;
      jobs.forEach(([, , deadline], i) => {
        const a = at(now, i), b = at(now + 1, i);
        const x = (a % width) * (1 - part) + (b % width) * part, y = Math.floor(a / width) * (1 - part) + Math.floor(b / width) * part;
        const isLate = Math.min(run.arrived[i], time) > deadline, done = run.arrived[i] <= time;
        late += isLate;
        g.fillStyle = isLate ? colour.late : done ? colour.done : colour.robot;
        g.beginPath(); g.roundRect(x + .1, y + .1, .8, .8, .22); g.fill();
        if (event && time >= event.time && changed.includes(i)) {
          g.strokeStyle = colour.robot; g.lineWidth = .08; g.beginPath(); g.arc(x + .5, y + .5, .62, 0, 7); g.stroke();
        }
        if (event && event.kind === "s" && event.id === i && time >= event.time && time < event.time + data.stop) {
          g.fillStyle = colour.floor; g.fillRect(x + .34, y + .32, .11, .36); g.fillRect(x + .55, y + .32, .11, .36);
        }
      });
      const others = event && time >= event.time ? changed.length : 0;
      const stuck = time >= end ? run.arrived.filter(t => !Number.isFinite(t)).length : 0;
      out.innerHTML = `<b>${late}</b> late <b>${others}</b> others rerouted` + (stuck ? ` <b>${stuck}</b> never arrived` : "");
    }
    slider.value = time;
    slider.style.setProperty("--p", `${100 * time / end}%`);
    slider.setAttribute("aria-valuetext", `Step ${Math.floor(time)} of ${end}`);
  };

  const tick = stamp => {
    if (!playing || !visible) return;
    time = Math.min(end, time + Math.min(.1, Math.max(0, stamp - before) / 1000) * 5);
    before = stamp;
    draw();
    if (time >= end) return set(false);
    requestAnimationFrame(tick);
  };
  const set = on => {
    playing = on;
    play.textContent = on ? "Pause" : time >= end ? "Replay" : "Play";
    before = performance.now();
    if (on) requestAnimationFrame(tick);
  };
  // One event per run. A second one goes back to just before the first.
  const eventTime = () => event ? event.time : Math.min(lastEvent, Math.max(interval, Math.ceil(time / interval) * interval));
  const cause = (kind, id) => {
    const when = eventTime(), key = `${kind}${when}.${id}`;
    if (!runs[key]) { note.textContent = "Nothing can happen there. Try an open aisle."; return; }
    load(key, Math.max(0, event || time > when ? when - 2 : time));
    set(!calm);
    if (calm) { time = end; draw(); set(false); }
  };
  yards.forEach(({ canvas, run }, index) => canvas.addEventListener("click", e => {
    const r = canvas.getBoundingClientRect(), size = r.width / (width - 2);
    const x = (e.clientX - r.left) / size + 1, y = (e.clientY - r.top) / size + 1;
    // A robot within reach of the click is meant before the floor under it.
    const places = yards[index].run.places, row = places[Math.min(Math.round(time), places.length - 1)];
    const robot = row.findIndex(c => Math.hypot(c % width + .5 - x, Math.floor(c / width) + .5 - y) < .75);
    if (robot >= 0) return cause("s", robot);
    const cell = Math.floor(y) * width + Math.floor(x);
    if (map[cell] === "@") { note.textContent = "That is a shelf. Click an aisle or a robot."; return; }
    cause("c", cell);
  }));

  const examples = box.dataset.examples.split(" ");
  let next = 0;
  box.querySelector("[data-example]").addEventListener("click", () => {
    next = (next + 1) % examples.length;
    load(examples[next], 0);
    set(!calm);
  });
  play.addEventListener("click", () => { if (time >= end) time = 0; set(!playing); });
  slider.addEventListener("input", () => { set(false); time = +slider.value; draw(); set(false); });
  new ResizeObserver(draw).observe(yards[0].canvas);
  box.classList.add("ready");
  load(examples[0], 0);
  if (calm) { time = end; draw(); set(false); }
  new IntersectionObserver(([entry]) => {
    const first = !visible && entry.isIntersecting && time === 0 && !calm;
    visible = entry.isIntersecting;
    if (first) set(true); else if (visible && playing) set(true);
  }, { threshold: .3 }).observe(box);
})();
