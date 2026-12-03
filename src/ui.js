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
        ${completedLevels.has(lvl.id) ? '<span class="level-badge-done">âœ“ Cleared</span>' : ""}
        <div class="level-card-num">Level ${lvl.id} â€¢ Phases ${lvl.phaseStart}â€“${lvl.phaseEnd}</div>
        <div class="level-card-title">${lvl.name}</div>
        <div class="level-card-meta">
          ${lvl.subtitle}<br/>
          Start Budget: <strong>$${lvl.startMoney}</strong> â€¢ ${lvl.buildings.length} Grid Nodes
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
            <div class="plant-stats">${pt.levels[0].cap} MW â€¢ ${pt.desc}</div>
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
    el.hudStreak.textContent = m.isPrecision ? `Precision Ã—${state.precisionStreak}` : `Streak Ã—${state.precisionStreak}`;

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
    el.hudPowerSub.textContent = `Gen: ${m.totalGenerated} MW â€¢ Peak: ${m.totalCityDemand} MW`;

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
    el.hudGoalSub.textContent = `${phase.title} â€¢ ${Math.round(state.elapsed)}s`;
  }

  function updateCoachTip(state) {
    const { Config, State } = window.PowerManager;
    if (!state || !state.metrics) return;
    const m = state.metrics;
    const phase = State.getCurrentPhase(state);

    if (state.connectingFrom) {
      const label = state.connectingFrom.kind === "plant" ? "Power Plant" : "Relay Hub";

  window.PowerManager = window.PowerManager || {};
  window.PowerManager.UI = { renderStartScreen, renderPlantPalette, updateHUD };
})();

