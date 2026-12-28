# Portfolio site

Open `index.html` in a browser. The site is static, makes no outside requests and needs no server.

| File | Purpose |
|---|---|
| `index.html`, `assets/site.css` | Home page |
| `src/home.js`, `src/arm.js` | Robot arm on the home page: inverse kinematics and block moves, drawn with Three.js |
| `src/vouch.js`, `src/scene.js` | Drive replay and dot plots on the Vouch page |
| `assets/home.js`, `assets/vouch.js` | Built from `src/`. Do not edit them directly. |
| `assets/run.js`, `assets/drives.js` | Recorded drive and the results of 80 drives, taken from the Vouch experiments |
| `vouch/index.html`, `assets/case.css`, `assets/drive.css`, `assets/math.css`, `assets/case.js`, `assets/replay.js` | Vouch case study |
| `aislekeeper/index.html`, `assets/fleet.css`, `assets/aisle.js` | Aislekeeper page with the interactive replay |
| `assets/replays.js` | Robot moves for every possible event, written by `export_replays` in the Aislekeeper project (`maps/demo_warehouse.map`, 14 robots, seed 2) after `window.REPLAYS=` |
| `src/fleet-image.js` | Draws `assets/img/fleet.webp` from the same data |
| `assets/video/vouch-film.mp4`, `assets/img/vouch.webp` | Blender renders of a recorded Gazebo drive |
| Equations in `vouch/index.html` | Rendered ahead of time with KaTeX, so the page needs no math script |
| `assets/img/arm.webp`, `assets/img/opening.webp` | Shown when WebGL or JavaScript is unavailable |

After changing anything in `src/`, run `npm install && npm run build` inside `src/`.

The link preview tags in the three pages contain the full site address, https://justintw7316.github.io/. Change them if the site moves.
