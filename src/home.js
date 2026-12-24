import { startArm } from "./arm.js";

const root = document.documentElement, canvas = document.querySelector(".arm canvas"), button = document.querySelector(".play");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const spots = [[.95, .8], [-.95, .75], [.1, 1.3], [1.2, -.3], [-.7, .95]];
let turn = 0, arm;
try { arm = startArm(canvas, still); } catch { /* without WebGL the still picture stays */ }
if (arm) {
  root.classList.add("live");
  button.addEventListener("click", () => { if (!arm.busy()) arm.send(...spots[turn++ % spots.length]); });
  canvas.addEventListener("webglcontextlost", () => root.classList.remove("live"));
  if (!still) setTimeout(() => { if (!arm.busy()) arm.send(...spots[turn++]); }, 700);  // one move to show what it does
}
