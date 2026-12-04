# Power Manager — 20-Phase Roadmap & Peak-Hour Progression

## 1. Gameplay Peak-Hour Phases (20 Total Phases)

### Level 1 — Two-Step Peak Grid (Phases 1–10)
Teaches the core two-step layout (`Step 1: Generation Zone` → `Step 2: Peak Demand Zone`) while routing around **static obstacles** via Relay Hubs.

| Phase | Peak Clock | Title | Demand Multiplier | Hold Duration |
|------:|------------|-------|------------------:|--------------:|
| 1 | 08:00 AM | Step 1: Morning Warmup | 0.80× | 5.0s |
| 2 | 09:00 AM | Step 2: Obstacle Bypass | 0.85× | 5.0s |
| 3 | 10:00 AM | Office Lights On | 0.90× | 5.0s |
| 4 | 11:00 AM | Clinic Priority Load | 0.95× | 5.0s |
| 5 | 12:00 PM | Noon Demand Rise | 1.00× | 5.0s |
| 6 | 01:00 PM | Midday Cooling Surge | 1.08× | 5.0s |
| 7 | 02:00 PM | Corridor Load Balance | 1.15× | 5.0s |
| 8 | 03:00 PM | Afternoon Peak Climb | 1.22× | 5.0s |
| 9 | 04:00 PM | Evening Rush Prep | 1.30× | 5.0s |
| 10 | 05:00 PM | Level 1 Peak Finale | 1.38× | 5.0s |

### Level 2 — Dual Target Surge (Phases 11–20)
Introduces **dual simultaneous targets** (`Target A: North Metro` & `Target B: South Industrial`) and **dynamic hazards** (EMP Surge Drones & Peak Storm Squall) with 2D sprite collision and precision throttling.

| Phase | Peak Clock | Title | Demand Multiplier | Hold Duration |
|------:|------------|-------|------------------:|--------------:|
| 11 | 05:30 PM | Dual Targets Online | 0.90× | 5.5s |
| 12 | 06:00 PM | Storm Front Entry | 0.95× | 5.5s |
| 13 | 06:30 PM | Precision Balance Check | 1.00× | 5.5s |
| 14 | 07:00 PM | EMP Drone Patrol | 1.05× | 5.5s |
| 15 | 07:30 PM | Evening Commute Peak | 1.12× | 5.5s |
| 16 | 08:00 PM | Dual Peak Sync | 1.18× | 5.5s |
| 17 | 08:30 PM | High-Voltage Squall | 1.25× | 5.5s |
| 18 | 09:00 PM | Critical Twin Load | 1.32× | 5.5s |
| 19 | 09:30 PM | Surge Precision Test | 1.38× | 5.5s |
| 20 | 10:00 PM | Final Peak Mastery | 1.45× | 6.0s |

## 2. Repository Development Phases (20 Git Commits)

1. **Phase 01:** Initialize Power Manager (`Strategy G0093 Core`) repository & `README.md`
2. **Phase 02:** Add single-screen 2D game shell & HUD structure (`index.html`)
3. **Phase 03:** Add dark-grid theme, responsive layout, and HUD styling (`styles.css`)
4. **Phase 04:** Add plant tiers, building specs, and 20-phase peak-hour config (`src/config.js`)
5. **Phase 05:** Add Web Audio SoundFX synthesizer (`src/sound.js`)
6. **Phase 06:** Add 2D geometry, static obstacle, and sprite collision helpers (`src/collision.js`)
7. **Phase 07:** Add Level 1 two-step layout with static obstacles & Relay Hubs (`src/levels.js`)
8. **Phase 08:** Add Level 2 dual simultaneous targets & dynamic hazard paths (`src/levels.js`)
9. **Phase 09:** Add game state & 20-phase peak demand tracking (`src/state.js`)
10. **Phase 10:** Add plant construction, throttling, upgrades, and demolition (`src/actions.js`)
11. **Phase 11:** Add obstacle-aware wire routing & Relay Surge Shield (`src/actions.js`)
12. **Phase 12:** Add grid balance & dual-target precision computation (`src/simulation.js`)
13. **Phase 13:** Add energy packet sprites & dynamic hazard collision loop (`src/simulation.js`)
14. **Phase 14:** Add 20-phase timer progression, scoring, and win/lose triggers (`src/simulation.js`)
15. **Phase 15:** Add 2D canvas zone, static obstacle, and relay rendering (`src/renderer.js`)
16. **Phase 16:** Add plant, building, packet, and dynamic hazard sprite rendering (`src/renderer.js`)
17. **Phase 17:** Add live HUD state tracking for score, timer, phase 1–20, and dual targets (`src/ui.js`)
18. **Phase 18:** Add coach guide banner & interactive grid inspector (`src/ui.js`)
19. **Phase 19:** Add canvas pointer wiring, pause, restart, and outcome modals (`src/main.js`)
20. **Phase 20:** Add `PHASES.md` documentation & final verification
