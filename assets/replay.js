// Replays one recorded drive. The page already shows its last moment, so this only adds motion.
(() => {
  const { samples, moved, claimed, onboard, camera, goal, origin } = window.RUN;
  const begin = 1.9, end = 10.9;  // seconds into the recording: just before moving, just after the verdicts
  const px = (x, y) => [(x - origin[0]) * 100, (origin[1] - y) * 100];
  const line = points => points.length ? "M" + points.map(p => p.map(v => v.toFixed(1)).join(" ")).join("L") : "";

  const at = t => {  // the newest sample at time t, as a recording would give it
    let i = 0;
    while (i + 1 < samples.length && samples[i + 1][0] <= t) i++;
    return i;
  };

  function setUp(root) {
    const get = name => root.querySelector(`[data-${name}]`);
    const [play, slider, clock] = ["play", "slider", "clock"].map(get);
    const say = (name, text, kind) => {
      const node = get(name);
      if (!node || node.textContent === text) return;
      node.textContent = text;
      node.className = kind ? `v ${kind}` : "";
    };

    function show(t) {
      const i = at(t), now = samples[i];
      const truth = samples.slice(0, i + 1).map(s => [s[0], px(s[1], s[2])]);
      const before = truth.filter(p => p[0] < moved).map(p => p[1]);
      const after = truth.filter(p => p[0] >= moved).map(p => p[1]);
      get("truth").setAttribute("d", line(before) + line(after));
      get("jump").setAttribute("d", after.length ? line([before[before.length - 1], after[0]]) : "");
      get("belief").setAttribute("d", line(samples.slice(0, i + 1).map(s => px(s[4], s[5]))));
      const actual = px(now[1], now[2]), believed = px(now[4], now[5]);
      for (const [name, [x, y]] of [["truth-dot", actual], ["belief-dot", believed]]) {
        get(name).setAttribute("cx", x);
        get(name).setAttribute("cy", y);
      }
      get("measure").style.display = t >= camera ? "" : "none";
      get("labels").style.display = t >= claimed ? "" : "none";
      say("apart", `${Math.hypot(now[1] - now[4], now[2] - now[5]).toFixed(2)} m`);
      say("nav2", t >= claimed ? "Goal succeeded" : "Driving");
      say("onboard", t >= onboard ? "Confirmed" : t >= claimed ? "Checking" : "Waiting", t >= onboard && "yes");
      say("camera", t >= camera ? "Failed" : t >= claimed ? "Checking" : "Waiting", t >= camera && "no");
      slider.value = t;
      slider.setAttribute("aria-valuetext", `${t.toFixed(1)} seconds`);
      clock.textContent = `${t.toFixed(1)} s`;
    }

    let running = 0, time = end;
    const stop = () => { cancelAnimationFrame(running); running = 0; play.textContent = "Replay"; };
    play.addEventListener("click", () => {
      if (running) { stop(); play.textContent = "Play"; return; }
      if (time >= end) time = begin;
      play.textContent = "Pause";
      let last = performance.now();
      const step = now => {
        time = Math.min(end, time + (now - last) / 1000);
        last = now;
        show(time);
        if (time >= end) stop(); else running = requestAnimationFrame(step);
      };
      running = requestAnimationFrame(step);
    });
    slider.min = begin;
    slider.max = end;
    slider.addEventListener("input", () => {
      const wanted = +slider.value;
      if (running) stop();
      time = wanted;
      show(time);
      play.textContent = time >= end ? "Replay" : "Play";
    });
    root.show = show;
    show(end);
  }
  document.querySelectorAll(".replay").forEach(setUp);
})();
