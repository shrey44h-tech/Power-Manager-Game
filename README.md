# Power Manager — Strategy G0093 Core

A single-screen 2D HTML5 Canvas strategy game where you balance electricity generation and demand during peak hours across **2 playable levels** and **20 peak-hour phases**.

## Game Specification

- **Genre / Category:** Strategy
- **Difficulty:** Easy
- **Core Mechanic:** Power Manager (`Strategy G0093 Core`)
- **Game Description:** Balance electricity generation and demand during peak hours.
- **Gameplay Objective:** Efficiently balance electricity generation and demand during peak hours in Power Manager.
- **Level 1 Focus (Phases 1–10):** Clear two-step layout (`Step 1: Generation Zone` → `Step 2: Peak Demand Zone`) teaching the player to balance generation and demand against **static obstacles** using Relay Hubs.
- **Level 2 Focus (Phases 11–20):** Dual simultaneous targets (**Target A: North Metro** & **Target B: South Industrial**) and **dynamic hazards** (EMP Surge Drones & Storm Clouds) requiring precision balancing and sprite collision defense.
- **2D Implementation:** Single-screen 2D HTML5 Canvas/JS scene with 2D sprite & segment collision detection and live HUD state tracking.
- **12-Hour Scope:** Two playable levels, core mechanic loop, score/timer HUD, restart button, and win/lose states.

## Controls

- **Build Plant:** Select Solar (`☀️`), Wind (`💨`), or Coal (`🏭`) and click any dashed `+ Build Pad`.
- **Connect Wires:** Click or drag from a **Power Plant** → **Relay Hub** or **Building** (route around static obstacles!).
- **Throttle / Upgrade:** Click any Plant to adjust output throttle (`50%`, `75%`, `100%`) or upgrade capacity.
- **Surge Shield:** Click a Relay Hub in Level 2 to activate a temporary shield against dynamic hazard collisions.
- **Disconnect:** Click directly on any wire to remove it.

## Running Locally

Open `index.html` directly in any modern web browser (no build step required).
