# Ludus & Sandals 3D

**Ludus & Sandals 3D** is a browser-based gladiator school (*ludus*) management and real-time 3D Colosseum arena game where you feed, train, and equip a roster of fighters, manage Roman market logistics, politics, and random events, and compete in arena duels and 7-day regional tournaments with *Pollice Verso* verdicts. The project is built strictly with pure HTML5, CSS3, native ES6 Modules (`import`/`export`), Three.js r128 via CDN, and synthesized Web Audio API sound effects—with no frameworks, bundlers, or `npm` packages. Developed by **Furkan Can Karakuş** and **Yiğit Aksoy**.

## How to Run

Opening `index.html` directly via double-click (`file://` protocol) will fail because modern browsers block native ES6 `<script type="module">` imports over `file://` due to CORS security policies. Serve the repository over a local HTTP server using one of the following methods:

1. **Python HTTP Server (Universal):** Open a terminal in the project root directory, run `python -m http.server 8000`, and navigate to `http://localhost:8000` in your browser.
2. **VS Code Live Server:** Open the project folder in Visual Studio Code, right-click `index.html`, and select **Open with Live Server**.
![alt text](image-1.png)
An active internet connection is required so the browser can load Three.js r128 from the CDN.

## Controls

| Input / UI Control | Action |
| --- | --- |
| `W`, `A`, `S`, `D` or `Arrow Keys` | Move gladiator across the 3D arena floor |
| `Mouse Move` (over arena canvas) | Aim gladiator toward the ground cursor (auto-faces opponent when off-canvas) |
| `Left Click` or `Quick Strike` button | Quick melee attack (`10` base Stamina + weapon stamina cost) |
| `Right Click`, `Shift + Left Click`, or `Heavy Blow` button | Heavy melee attack (`22` base Stamina + weapon stamina cost) |
| `Space` or `Dodge` button | Directional dash with brief invulnerability frames (`16` Stamina) |
| Hold `Shift` or hold `Hold Block` button | Guard against incoming strikes (`-65%` quick / `-45%` heavy damage) |
| `Q` or `Battle Cry` button | Taunt opponent to boost Crowd Hype, lower enemy Morale, and buff next hit by `+25%` (`8` Stamina) |
| `Surrender` button | Yield the match and enter the *Pollice Verso* mercy verdict |
| `🎥 Camera` button | Cycle between `3D Action`, `Wide Arena`, and `Close Chase` camera modes |
| `Semi-Auto Combat` checkbox | Toggle tactical AI control using the fighter's selected stance (`Balanced`, `Aggressive`, `Defensive`, `Showman`) |
| `🔊 / 🔇` and `↺` buttons (Top HUD) | Mute/unmute Web Audio sound effects or reset `localStorage` save progress back to Day 1 |

## Project Structure

```text
ludus&sandals/
├── index.html
├── README.md
├── css/
│   └── style.css
└── js/
    ├── audio.js
    ├── combat.js
    ├── data.js
    ├── gladiator.js
    ├── ludus.js
    ├── main.js
    ├── renderer.js
    ├── state.js
    └── ui.js
```

- `index.html` — Application markup for the Top HUD, Ludus management tabs, 3D Arena view, shared modal, toast container, Three.js r128 CDN tag, and ES6 module entry point.
- `README.md` — Project overview, local server instructions, verified controls, and repository structure.
- `css/style.css` — Responsive stylesheet for the Roman Ludus interface, resource bars, 3D canvas overlay, modal dialogs, and toast notifications.
- `js/main.js` — Main entry point coordinating Ludus updates, the `requestAnimationFrame` arena loop, *Pollice Verso* judgment modals, and keyboard/mouse/UI event bindings.
- `js/data.js` — Static catalogs for names, epithets, weapons, armor, trinkets, daily tasks, rations, stances, taunts, enemy templates, random events, and facility upgrades.
- `js/gladiator.js` — Gladiator factory, derived stat and condition calculations, XP/leveling logic, stat point allocation, and enemy scaling.
- `js/state.js` — Initial game state creation, market recruit generation, and `localStorage` persistence helpers (`saveGame`, `loadGame`, `clearSave`).
- `js/ludus.js` — Day advancement, ration consumption, training and rest outcomes, 7-day tournament checks, market buying/selling, equipment equipping, armor repair, politics, and upgrades.
- `js/combat.js` — Real-time `CombatEngine` managing 3D movement, collision and circular arena clamping, weapon reach, attack windups, i-frame dodges, blocking, taunts, and AI behavior.
- `js/renderer.js` — Three.js `ArenaRenderer` generating procedural PBR canvas textures, the 3D Colosseum environment, equipment-driven gladiator rigs, camera tracking, particles, and 2D floating popups.
- `js/ui.js` — DOM rendering functions for the resource HUD, gladiator cards, arena match list, market stalls, politics facilities, live combat HUD, modals, and toasts.
- `js/audio.js` — Asset-free `SoundEngine` synthesizing melee hits, blocks, dodges, taunts, coin chimes, clicks, and fanfares with the Web Audio API.
