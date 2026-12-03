(() => {
  "use strict";

  const el = {
    levelCards: document.getElementById("level-cards"),
    hudLevelNum: document.getElementById("hud-level-num"),
    hudLevelName: document.getElementById("hud-level-name"),
    hudPhaseLabel: document.getElementById("hud-phase-label"),
    hudPhaseClock: document.getElementById("hud-phase-clock"),
    hudScore: document.getElementById("hud-score"),
    hudStreak: document.getElementById("hud-streak"),
    hudMoney: document.getElementById("hud-money"),
    hudIncome: document.getElementById("hud-income"),
    hudPowerText: document.getElementById("hud-power-text"),
    hudPowerBar: document.getElementById("hud-power-bar"),
    hudPowerSub: document.getElementById("hud-power-sub"),
    hudTargetsTitle: document.getElementById("hud-targets-title"),
    hudTargetsBadge: document.getElementById("hud-targets-badge"),
    hudTargetA: document.getElementById("hud-target-a"),
    hudTargetB: document.getElementById("hud-target-b"),
    hudHealthText: document.getElementById("hud-health-text"),
    hudHealthBar: document.getElementById("hud-health-bar"),
    hudHealthSub: document.getElementById("hud-health-sub"),
    hudGoalText: document.getElementById("hud-goal-text"),
    hudGoalBar: document.getElementById("hud-goal-bar"),
    hudGoalSub: document.getElementById("hud-goal-sub"),
    coachText: document.getElementById("coach-text"),
    plantPalette: document.getElementById("plant-palette"),
    inspectorContent: document.getElementById("inspector-content"),
  };

  function renderStartScreen(selectedLevelId, completedLevels, onSelect) {
    const { Levels } = window.PowerManager;
    el.levelCards.innerHTML = "";
    Levels.forEach((lvl) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `level-card ${lvl.id === selectedLevelId ? "selected" : ""}`;
      card.innerHTML = `
        ${completedLevels.has(lvl.id) ? '<span class="level-badge-done">✓ Cleared</span>' : ""}
        <div class="level-card-num">Level ${lvl.id} • Phases ${lvl.phaseStart}–${lvl.phaseEnd}</div>
        <div class="level-card-title">${lvl.name}</div>
        <div class="level-card-meta">
          ${lvl.subtitle}<br/>
          Start Budget: <strong>$${lvl.startMoney}</strong> • ${lvl.buildings.length} Grid Nodes
        </div>
      `;
      card.addEventListener("click", () => onSelect(lvl.id));
      el.levelCards.appendChild(card);
    });
  }

  function renderPlantPalette(state) {
    const { Config } = window.PowerManager;
    el.plantPalette.innerHTML = "";
    Object.values(Config.PLANT_TYPES).forEach((pt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isSelected = state && state.selectedPlantType === pt.id;
      btn.className = `plant-option ${isSelected ? "selected" : ""}`;
      btn.innerHTML = `
        <div class="plant-option-left">
          <span class="plant-emoji">${pt.emoji}</span>
          <div>
            <div class="plant-name">${pt.name}</div>
            <div class="plant-stats">${pt.levels[0].cap} MW • ${pt.desc}</div>
          </div>
        </div>
        <div class="plant-cost">$${pt.cost}</div>
      `;
      btn.addEventListener("click", () => {
        if (!state) return;
        state.selectedPlantType = pt.id;
        state.connectingFrom = null;
        renderPlantPalette(state);
        updateCoachTip(state);
      });
      el.plantPalette.appendChild(btn);
    });
  }

  function updateHUD(state) {
    const { State } = window.PowerManager;
    if (!state || !state.metrics) return;
    const m = state.metrics;
    const phase = State.getCurrentPhase(state);

    el.hudLevelNum.textContent = `Level ${state.level.id}`;
    el.hudLevelName.textContent = state.level.name;
    el.hudPhaseLabel.textContent = `Phase ${phase.phase} / 20`;
    el.hudPhaseClock.textContent = phase.clock;

    el.hudScore.textContent = `${state.score}`;
    el.hudStreak.textContent = m.isPrecision ? `Precision ×${state.precisionStreak}` : `Streak ×${state.precisionStreak}`;

    el.hudMoney.textContent = `$${Math.floor(state.money)}`;
    el.hudIncome.textContent = `+$${m.totalIncomePerSec}/s`;

    el.hudPowerText.textContent = `${m.totalConsumed} / ${m.totalGenerated} MW`;
    const powerPct = m.totalGenerated > 0 ? Math.min(100, (m.totalConsumed / m.totalGenerated) * 100) : 0;
    el.hudPowerBar.style.width = `${powerPct}%`;
    if (m.anyOverloaded) {
      el.hudPowerBar.style.background = "linear-gradient(90deg, #f59e0b, #ef4444)";
    } else if (m.phaseBalanced) {
      el.hudPowerBar.style.background = "linear-gradient(90deg, #22c55e, #38bdf8)";
    } else {
      el.hudPowerBar.style.background = "linear-gradient(90deg, #38bdf8, #fbbf24)";
    }
    el.hudPowerSub.textContent = `Gen: ${m.totalGenerated} MW • Peak: ${m.totalCityDemand} MW`;

    el.hudTargetsTitle.textContent = state.level.hasDualTargets ? "Dual Targets" : "Two-Step Flow";
    const okCount = (m.targetA.ok ? 1 : 0) + (m.targetB.ok ? 1 : 0);
    el.hudTargetsBadge.textContent = `${okCount}/2`;
    el.hudTargetA.textContent = m.targetA.label;
    el.hudTargetA.className = `target-pill ${m.targetA.status}`;
    el.hudTargetB.textContent = m.targetB.label;
    el.hudTargetB.className = `target-pill ${m.targetB.status}`;

    const hp = Math.max(0, Math.min(100, state.health));
    el.hudHealthText.textContent = `${Math.round(hp)}%`;
    el.hudHealthBar.style.width = `${hp}%`;
    if (hp > 60) {
      el.hudHealthBar.style.background = "linear-gradient(90deg, #22c55e, #4ade80)";
      el.hudHealthSub.textContent = m.phaseBalanced ? "Grid balanced" : "Adjust generation & routes";
    } else if (hp > 30) {
      el.hudHealthBar.style.background = "linear-gradient(90deg, #f59e0b, #fbbf24)";
      el.hudHealthSub.textContent = "Warning: Demand unmet!";
    } else {
      el.hudHealthBar.style.background = "linear-gradient(90deg, #dc2626, #ef4444)";
      el.hudHealthSub.textContent = "CRITICAL: Blackout near!";
    }

    const goalPct = Math.min(100, (state.phaseTimer / phase.holdSeconds) * 100);
    el.hudGoalText.textContent = `${state.phaseTimer.toFixed(1)} / ${phase.holdSeconds}s`;
    el.hudGoalBar.style.width = `${goalPct}%`;
    el.hudGoalSub.textContent = `${phase.title} • ${Math.round(state.elapsed)}s`;
  }

  function updateCoachTip(state) {
    const { Config, State } = window.PowerManager;
    if (!state || !state.metrics) return;
    const m = state.metrics;
    const phase = State.getCurrentPhase(state);

    if (state.connectingFrom) {
      const label = state.connectingFrom.kind === "plant" ? "Power Plant" : "Relay Hub";
      el.coachText.innerHTML = `Wiring from <strong>${label}</strong> — click a Relay Hub or Building (green dashed = clear, red = blocked by wall).`;
      return;
    }

    if (state.plants.length === 0) {
      el.coachText.innerHTML = `<strong>Step 1:</strong> Click a dashed <strong>+ Build Pad</strong> on the left Generation Zone to build your first plant.`;
      return;
    }

    if (state.wires.length === 0) {
      el.coachText.innerHTML = `<strong>Step 2:</strong> Drag from your <strong>Plant</strong> through a <strong>Relay Hub</strong> to bypass static obstacles and reach buildings!`;
      return;
    }

    if (m.anyOverloaded) {
      el.coachText.innerHTML = `A plant is <strong>Overloaded</strong>! Upgrade it, raise its throttle to 100%, or route a wire to another plant.`;
      return;
    }

    if (state.level.hasDualTargets && (m.targetA.status === "warn" || m.targetB.status === "warn")) {
      el.coachText.innerHTML = `<strong>Over-Surge!</strong> Too much excess MW on a target — click a Plant and lower its <strong>Throttle (50% / 75%)</strong> for precision balance.`;
      return;
    }

    if (!m.phaseBalanced) {
      el.coachText.innerHTML = `<strong>${phase.clock} (${phase.title}):</strong> Balance all ${m.totalBuildings} buildings (${m.poweredCount}/${m.totalBuildings} lit). Watch dynamic hazards in Level 2!`;
      return;
    }

    el.coachText.innerHTML = `Balanced! Holding <strong>Phase ${phase.phase}/20</strong> steady (${(phase.holdSeconds - state.phaseTimer).toFixed(1)}s left)${
      m.isPrecision ? " — Precision Bonus active!" : "."
    }`;
  }

  function renderInspector(state) {
    const { Config, Actions } = window.PowerManager;
    if (!state || !state.selectedEntity) {
      el.inspectorContent.className = "inspector-empty";
      el.inspectorContent.innerHTML =
        "Click any <strong>Plant</strong>, <strong>Relay Hub</strong>, or <strong>Building</strong> to manage throttle, upgrades, or shields.";
      return;
    }

    el.inspectorContent.className = "";
    const sel = state.selectedEntity;

    if (sel.kind === "plant") {
      const plant = state.plants.find((p) => p.id === sel.id);
      if (!plant) {
        state.selectedEntity = null;
        renderInspector(state);
        return;
      }
      const spec = Config.PLANT_TYPES[plant.type];
      const lvlSpec = spec.levels[plant.level - 1];
      const nextCap = lvlSpec.upgradeCost ? spec.levels[plant.level].cap : null;
      const badgeClass = plant.overloaded ? "badge-bad" : plant.usedMW > 0 ? "badge-ok" : "badge-warn";
      const badgeText = plant.overloaded ? "OVERLOADED" : plant.usedMW > 0 ? "ACTIVE" : "IDLE";

      el.inspectorContent.innerHTML = `
        <div class="insp-header">
          <div class="insp-title">${spec.emoji} ${spec.name} (Lv.${plant.level})</div>
          <span class="insp-badge ${badgeClass}">${badgeText}</span>
        </div>
        <div class="insp-rows">
          <div class="insp-row"><span>Output Capacity</span><strong>${plant.capacity} MW (${Math.round(plant.throttle * 100)}%)</strong></div>
          <div class="insp-row"><span>Connected Load</span><strong>${plant.connectedDemand} MW</strong></div>
          <div class="insp-row"><span>Power Supplied</span><strong>${plant.usedMW} MW</strong></div>
        </div>
        <div class="throttle-group">
          ${Config.THROTTLE_STEPS.map(
            (t) =>
              `<button type="button" class="throttle-btn ${plant.throttle === t ? "active" : ""}" data-throttle="${t}">${Math.round(
                t * 100
              )}%</button>`
          ).join("")}
        </div>
        <div class="insp-actions">
          <button id="insp-connect" class="btn btn-primary btn-sm">🔌 Connect Wire</button>
          ${
            lvlSpec.upgradeCost
              ? `<button id="insp-upgrade" class="btn btn-success btn-sm" ${
                  state.money < lvlSpec.upgradeCost ? "disabled" : ""
                }>⬆ Upgrade (${nextCap} MW) — $${lvlSpec.upgradeCost}</button>`
              : `<button class="btn btn-ghost btn-sm" disabled>★ Max Level</button>`
          }
          <button id="insp-demolish" class="btn btn-danger btn-sm">🗑 Demolish (+$${Math.round(spec.cost * 0.5)})</button>
        </div>
      `;

      el.inspectorContent.querySelectorAll(".throttle-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          Actions.setPlantThrottle(state, plant.id, parseFloat(btn.dataset.throttle));
        });
      });
      document.getElementById("insp-connect").addEventListener("click", () => {
        state.connectingFrom = { kind: "plant", id: plant.id };
        updateCoachTip(state);
      });
      const upgBtn = document.getElementById("insp-upgrade");
      if (upgBtn) upgBtn.addEventListener("click", () => Actions.upgradePlant(state, plant.id));
      document.getElementById("insp-demolish").addEventListener("click", () => Actions.demolishPlant(state, plant.id));
      return;
    }

    if (sel.kind === "relay") {
      const relay = state.relays.find((r) => r.id === sel.id);
      if (!relay) return;
      const shielded = relay.shieldTimer > 0;
      el.inspectorContent.innerHTML = `
        <div class="insp-header">
          <div class="insp-title">⚡ ${relay.name}</div>
          <span class="insp-badge ${relay.powered ? "badge-ok" : "badge-warn"}">${
        relay.powered ? "ONLINE" : "UNFED"
      }</span>
        </div>
        <div class="insp-rows">
          <div class="insp-row"><span>Role</span><strong>Obstacle Bypass Hub</strong></div>
          <div class="insp-row"><span>Surge Shield</span><strong>${
            shielded ? `${relay.shieldTimer.toFixed(1)}s left` : "Inactive"
          }</strong></div>
        </div>
        <div class="insp-actions">
          <button id="insp-relay-connect" class="btn btn-primary btn-sm">🔌 Route to Building</button>
          <button id="insp-relay-shield" class="btn btn-success btn-sm" ${
            state.money < Config.RELAY_SHIELD_COST ? "disabled" : ""
          }>🛡 Activate Surge Shield ($${Config.RELAY_SHIELD_COST})</button>
          <button id="insp-relay-disc" class="btn btn-warning btn-sm">✂ Disconnect Feed</button>
        </div>
      `;
      document.getElementById("insp-relay-connect").addEventListener("click", () => {
        state.connectingFrom = { kind: "relay", id: relay.id };
        updateCoachTip(state);
      });
      document.getElementById("insp-relay-shield").addEventListener("click", () => {
        Actions.activateRelayShield(state, relay.id);
      });
      document.getElementById("insp-relay-disc").addEventListener("click", () => {
        Actions.disconnectNodeWires(state, "relay", relay.id);
      });
      return;
    }

    if (sel.kind === "building") {
      const b = state.buildings.find((bld) => bld.id === sel.id);
      if (!b) return;
      const spec = Config.BUILDING_TYPES[b.type];
      const badge = b.powered
        ? '<span class="insp-badge badge-ok">POWERED</span>'
        : b.disrupted
        ? '<span class="insp-badge badge-warn">SURGE HIT</span>'
        : '<span class="insp-badge badge-bad">UNPOWERED</span>';

      el.inspectorContent.innerHTML = `
        <div class="insp-header">
          <div class="insp-title">${spec.emoji} ${b.name}</div>
          ${badge}
        </div>
        <div class="insp-rows">
          <div class="insp-row"><span>Target Sector</span><strong>Sector ${b.target}</strong></div>
          <div class="insp-row"><span>Peak Demand</span><strong>${b.currentDemand} MW</strong></div>
          <div class="insp-row"><span>Income (when lit)</span><strong>+$${spec.income}/s</strong></div>
        </div>
        <div class="insp-actions">
          ${
            b.connectedFrom
              ? `<button id="insp-bld-disc" class="btn btn-warning btn-sm">✂ Disconnect Wire</button>`
              : `<div class="inspector-empty">Drag a wire from a Power Plant or Relay Hub to this building.</div>`
          }
        </div>
      `;
      const discBtn = document.getElementById("insp-bld-disc");
      if (discBtn) {
        discBtn.addEventListener("click", () => Actions.disconnectNodeWires(state, "building", b.id));
      }
      return;
    }

    if (sel.kind === "pad") {
      const pad = state.pads.find((p) => p.id === sel.id);
      if (!pad || pad.plantId) return;
      el.inspectorContent.innerHTML = `
        <div class="insp-header">
          <div class="insp-title">📍 Build Pad</div>
          <span class="insp-badge badge-warn">EMPTY</span>
        </div>
        <div class="insp-actions">
          ${Object.values(Config.PLANT_TYPES)
            .map(
              (pt) => `<button class="btn btn-primary btn-sm pad-build-btn" data-type="${pt.id}" ${
                state.money < pt.cost ? "disabled" : ""
              }>${pt.emoji} ${pt.name} (${pt.levels[0].cap} MW) — $${pt.cost}</button>`
            )
            .join("")}
        </div>
      `;
      el.inspectorContent.querySelectorAll(".pad-build-btn").forEach((btn) => {
        btn.addEventListener("click", () => Actions.buildPlantOnPad(state, pad.id, btn.dataset.type));
      });
    }
  }

  function updateInspectorAffordability(state) {
    const { Config } = window.PowerManager;
    if (!state || !state.selectedEntity) return;
    if (state.selectedEntity.kind === "plant") {
      const plant = state.plants.find((p) => p.id === state.selectedEntity.id);
      const upgBtn = document.getElementById("insp-upgrade");
      if (plant && upgBtn) {
        const lvlSpec = Config.PLANT_TYPES[plant.type].levels[plant.level - 1];
        if (lvlSpec.upgradeCost) upgBtn.disabled = state.money < lvlSpec.upgradeCost;
      }
    } else if (state.selectedEntity.kind === "relay") {
      const shBtn = document.getElementById("insp-relay-shield");
      if (shBtn) shBtn.disabled = state.money < Config.RELAY_SHIELD_COST;
    } else if (state.selectedEntity.kind === "pad") {
      el.inspectorContent.querySelectorAll(".pad-build-btn").forEach((btn) => {
        const pt = Config.PLANT_TYPES[btn.dataset.type];
        if (pt) btn.disabled = state.money < pt.cost;
      });
    }
  }

  window.PowerManager = window.PowerManager || {};
  window.PowerManager.UI = {
    renderStartScreen,
    renderPlantPalette,
    updateHUD,
    updateCoachTip,
    renderInspector,
    updateInspectorAffordability,
  };
})();
