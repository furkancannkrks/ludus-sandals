# Ludus & Sandals 3D | Furkan Can Karakuş, Yiğit Aksoy | 23 December 2026

## 1. Introduction

*Ludus & Sandals 3D* unites daily Roman gladiator school (*ludus*) management with real-time 3D Colosseum combat in a zero-install browser game. Players balance rations, training, gear, politics, and 7-day tournaments before fighting 3D duels ending in *Pollice Verso* verdicts. Built with pure HTML5, CSS3, native ES6 Modules, Three.js r128 (CDN), and Web Audio API synthesis, it requires no `npm` packages or build tools.

## 2. Related work

| Game | Platform | Management | Combat |
| --- | --- | --- | --- |
| *Swords and Sandals* | 2D Web / Desktop | Shop and stat upgrades | Turn-based 2D duels |
| *Domina* | 2D Desktop (delisted 2022) | Daily *ludus* supplies, drills, politics | Real-time 2D arena |
| *Ludus & Sandals 3D* | 3D Web (ES6 + Three.js) | Roster rations, drills, market, politics, events | Real-time 3D movement, aim, dodge, block, AI |

*Swords and Sandals* popularized comedic gladiator upgrades and taunts without school logistics or 3D combat, while *Domina* offered *ludus* management in a 2D desktop title delisted in 2022. *Ludus & Sandals 3D* bridges this gap as a zero-build 3D browser game combining both loops.

## 3. Requirements and scope

- **Functional Requirements (FR):**
  - **FR1:** Simulate up to 5 living gladiators across daily rations, drills/rest, random events, upgrades (`kitchen`, `medicus`, `training_yard`), politics, and 7-day tournaments.
  - **FR2:** Support 20 items across 6 slots, recruiting, armor repair, XP leveling, and stat allocation (`STR`, `AGI`, `VIT`, `CHA`).
  - **FR3:** Provide real-time 3D duels within `ARENA_RADIUS` (`11.8`) with WASD/arrow movement, cursor aim, quick/heavy strikes, i-frame dodge, block, taunts, semi-auto stances, 3 cameras, and *Pollice Verso* verdicts.
- **Non-Functional Requirements (NFR):**
  - **NFR1 (Zero Setup):** Run on any static HTTP server via ES6 modules, Three.js r128 CDN, canvas textures, and Web Audio oscillators.
  - **NFR2 (Delta-Time Cap):** Clamp frame steps to `Math.min(0.05, dt)` to prevent physics tunneling.
  - **NFR3 (Fault Tolerance & Simplicity):** Guard `localStorage` and WebGL init with `try/catch` across flat, dead-code-free modules.

| Implemented MVP Core | Planned Before Final |
| --- | --- |
| 4-tab Ludus loop, market, inventory, upgrades, politics, events | Damage, stamina, and late-day enemy scaling tuning |
| Real-time `CombatEngine`, AI stances, *Pollice Verso* verdicts | Cross-browser playtesting and edge-case bug fixes |
| Three.js Colosseum, 3D rigs, Web Audio SFX, `localStorage` save | UI readability and combat animation polish |

## 4. Design

| Module | Role |
| --- | --- |
| `js/data.js` | Static catalogs: names, items, tasks, rations, stances, taunts, enemies, events, upgrades. |
| `js/gladiator.js` | Gladiator factory, `computeDerivedStats`, cap sync, XP leveling, stat spending, enemy scaling. |
| `js/state.js` | Initial state, recruit generator, `localStorage` helpers (`ludus_sandals_en_save_v1`). |
| `js/ludus.js` | `advanceDay` loop, tournament checks, market trades, gear equipping, repairs, politics. |
| `js/combat.js` | `CombatEngine` 3D physics, `ARENA_RADIUS` clamping, windups, i-frame dodge, block, taunts, AI. |
| `js/renderer.js` | `ArenaRenderer` procedural PBR textures, Colosseum scene, 3D rigs, cameras, 2D popups. |
| `js/audio.js` | `SoundEngine` (`sound`) synthesizing combat, coin, UI, and fanfare tones via Web Audio API. |
| `js/ui.js` | DOM renderers for HUD, roster, arena list, market, politics, `renderCombatHud`, modals, toasts. |
| `js/main.js` | Orchestrator binding events, `requestAnimationFrame` loop, `judgmentTimer`, and modals. |

```mermaid
flowchart TD
  main["js/main.js"] --> ui["js/ui.js"]
  main --> ludus["js/ludus.js"]
  main --> state["js/state.js"]
  main --> gladiator["js/gladiator.js"]
  main --> combat["js/combat.js"]
  main --> renderer["js/renderer.js"]
  main --> audio["js/audio.js"]
  main --> data["js/data.js"]
  ui --> ludus
  ui --> gladiator
  ui --> data
  ludus --> state
  ludus --> gladiator
  ludus --> data
  state --> gladiator
  combat --> gladiator
  combat --> audio
  combat --> data
  renderer --> data
  gladiator --> data
```

- **Separated Loops:** Management runs on discrete UI events (`advanceDay`, market/politics), whereas `requestAnimationFrame` runs only during matches and halts via `stopCombatLoop`.
- **`fxEvents` Queue:** `CombatEngine` stays free of Three.js/DOM imports by queueing visual events (`windup`, `attack`, `hit`, `popup`, `taunt`, `step`) for `ArenaRenderer.consumeFx`, trading an event-bus layer for direct calls to the stateless `sound` singleton.
- **Stateless `computeDerivedStats`:** Effective stats, hunger/thirst/morale modifiers, armor caps, dodge, and crit recalculate on demand from base attributes and item IDs, trading minor per-frame arithmetic for zero stale-cache bugs.
- **Plain-JSON `localStorage` Persistence:** `renderAllLudus` snapshots `state` to `ludus_sandals_en_save_v1`, avoiding custom deserializers at the trade-off of full-state writes without automatic schema migration.

---
