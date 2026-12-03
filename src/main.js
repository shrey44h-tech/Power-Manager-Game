(() => {
  "use strict";

  const { Config, Collision, Levels, State, Actions, Simulation, Renderer, UI, sfx } = window.PowerManager;

  const startScreen = document.getElementById("start-screen");
  const gameScreen = document.getElementById("game-screen");
  const btnStartGame = document.getElementById("btn-start-game");
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const btnMenu = document.getElementById("btn-menu");
  const btnSound = document.getElementById("btn-sound");
  const btnPause = document.getElementById("btn-pause");
  const btnRestart = document.getElementById("btn-restart");

  const modalOverlay = document.getElementById("modal-overlay");
  const modalBadge = document.getElementById("modal-badge");
  const modalTitle = document.getElementById("modal-title");
  const modalMessage = document.getElementById("modal-message");
  const modalStats = document.getElementById("modal-stats");
  const modalActions = document.getElementById("modal-actions");

  const completedLevels = new Set();
  let selectedLevelId = 1;
  let state = null;
  let viewTransform = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
  let animFrameId = null;
  let lastTimestamp = 0;
  let pointerDownPos = null;
  let dragSource = null;

  function resizeCanvas() {
    const wrapper = canvas.parentElement;
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    const scale = Math.min(rect.width / Config.WORLD_W, rect.height / Config.WORLD_H);
    viewTransform.scale = scale;
    viewTransform.offsetX = (rect.width - Config.WORLD_W * scale) / 2;
    viewTransform.offsetY = (rect.height - Config.WORLD_H * scale) / 2;
    viewTransform.dpr = dpr;
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - viewTransform.offsetX) / viewTransform.scale,
      y: (clientY - rect.top - viewTransform.offsetY) / viewTransform.scale,
    };
  }

  function hitTest(wx, wy) {
    if (!state) return null;
    for (const p of state.plants) {
      if (Collision.dist(wx, wy, p.x, p.y) <= 32) return { kind: "plant", id: p.id };
    }
    for (const r of state.relays) {
      if (Collision.dist(wx, wy, r.x, r.y) <= 24) return { kind: "relay", id: r.id };
    }
    for (const b of state.buildings) {
      if (Collision.dist(wx, wy, b.x, b.y) <= 32) return { kind: "building", id: b.id };
    }
    for (const pad of state.pads) {
      if (!pad.plantId && Collision.dist(wx, wy, pad.x, pad.y) <= 28) return { kind: "pad", id: pad.id };
    }
    for (let i = 0; i < state.wires.length; i++) {
      const w = state.wires[i];
      const fromNode = Actions.getNodeCoords(state, w.fromKind, w.fromId);
      const toNode = Actions.getNodeCoords(state, w.toKind, w.toId);
      if (fromNode && toNode && Collision.pointToSegmentDist(wx, wy, fromNode.x, fromNode.y, toNode.x, toNode.y) <= 11) {
        return { kind: "wire", wireIndex: i };
      }
    }
    return null;
  }

  function hideModal() {
    modalOverlay.classList.add("hidden");
  }

  function showStartScreen() {
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    hideModal();
    state = null;
    gameScreen.classList.remove("active");
    startScreen.classList.add("active");
    UI.renderStartScreen(selectedLevelId, completedLevels, (lvlId) => {
      selectedLevelId = lvlId;
      showStartScreen();
    });
  }

  function triggerWin(st) {
    st.ended = "win";
    completedLevels.add(st.level.id);
    sfx.win();

    const isFinal = st.level.id === Levels.length;
    modalBadge.textContent = isFinal ? "ALL 20 PHASES COMPLETE" : "LEVEL 1 COMPLETE (PHASES 1–10)";
    modalBadge.className = "modal-badge win";
    modalTitle.textContent = isFinal ? "Master Power Manager!" : "Two-Step Grid Mastered!";
    modalMessage.textContent = isFinal
      ? "You conquered all 20 peak-hour phases, dual simultaneous targets, and dynamic hazards!"
      : "You balanced peak demand around static obstacles across Phases 1–10. Ready for Level 2 Dual Targets & Dynamic Hazards?";

    modalStats.innerHTML = `
      <div class="stat-box"><span>Final Score</span><strong>${st.score}</strong></div>
      <div class="stat-box"><span>Total Earned</span><strong>$${Math.floor(st.totalEarned)}</strong></div>
      <div class="stat-box"><span>Grid Health</span><strong>${Math.round(st.health)}%</strong></div>
      <div class="stat-box"><span>Hazard Collisions</span><strong>${st.collisionCount}</strong></div>
    `;

    modalActions.innerHTML = "";
    if (!isFinal) {
      const nextBtn = document.createElement("button");
      nextBtn.className = "btn btn-primary";
      nextBtn.textContent = "Next: Level 2 (Phases 11–20) →";
      nextBtn.addEventListener("click", () => {
        hideModal();
        startLevel(st.level.id + 1);
      });
      modalActions.appendChild(nextBtn);
    }

    const replayBtn = document.createElement("button");
    replayBtn.className = "btn btn-ghost";
    replayBtn.textContent = "↻ Replay Level";
    replayBtn.addEventListener("click", () => {
      hideModal();
      startLevel(st.level.id);
    });
    modalActions.appendChild(replayBtn);

    const menuBtn = document.createElement("button");
    menuBtn.className = "btn btn-ghost";
    menuBtn.textContent = "☰ Main Menu";
    menuBtn.addEventListener("click", showStartScreen);
    modalActions.appendChild(menuBtn);

    modalOverlay.classList.remove("hidden");
  }

  function triggerLose(st) {
    st.ended = "lose";
    sfx.lose();
    const phase = State.getCurrentPhase(st);

    modalBadge.textContent = "GRID BLACKOUT";
    modalBadge.className = "modal-badge lose";
    modalTitle.textContent = "Game Over";
    modalMessage.textContent =
      "Grid Health reached 0% during peak hours. Route wires via Relay Hubs around static walls and shield relays against Level 2 hazards!";

    modalStats.innerHTML = `
      <div class="stat-box"><span>Reached Phase</span><strong>${phase.phase} / 20</strong></div>
      <div class="stat-box"><span>Score</span><strong>${st.score}</strong></div>
      <div class="stat-box"><span>Powered Nodes</span><strong>${st.metrics.poweredCount}/${st.metrics.totalBuildings}</strong></div>
      <div class="stat-box"><span>Time Elapsed</span><strong>${Math.round(st.elapsed)}s</strong></div>
    `;

    modalActions.innerHTML = `
      <button id="modal-retry" class="btn btn-primary">↻ Restart Level</button>
      <button id="modal-menu" class="btn btn-ghost">☰ Main Menu</button>
    `;
    document.getElementById("modal-retry").addEventListener("click", () => {
      hideModal();
      startLevel(st.level.id);
    });
    document.getElementById("modal-menu").addEventListener("click", showStartScreen);
    modalOverlay.classList.remove("hidden");
  }

  function togglePauseModal() {
    if (!state || state.ended) return;
    state.paused = !state.paused;
    btnPause.textContent = state.paused ? "▶ Resume" : "⏸ Pause";
    if (state.paused) {
      modalBadge.textContent = "PAUSED";
      modalBadge.className = "modal-badge";
      modalTitle.textContent = "Grid Paused";
      modalMessage.textContent = "Review your generation throttle, relay routes, and peak demand targets.";
      modalStats.innerHTML = "";
      modalActions.innerHTML = `
        <button id="modal-resume" class="btn btn-primary">▶ Resume</button>
        <button id="modal-restart" class="btn btn-warning">↻ Restart Level</button>
        <button id="modal-mainmenu" class="btn btn-ghost">☰ Main Menu</button>
      `;
      document.getElementById("modal-resume").addEventListener("click", togglePauseModal);
      document.getElementById("modal-restart").addEventListener("click", () => {
        hideModal();
        startLevel(state.level.id);
      });
      document.getElementById("modal-mainmenu").addEventListener("click", showStartScreen);
      modalOverlay.classList.remove("hidden");
    } else {
      hideModal();
    }
  }

  function gameLoop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    Simulation.updateSimulation(state, dt, {
      onWin: triggerWin,
      onLose: triggerLose,
    });
    Renderer.renderScene(canvas, ctx, viewTransform, state, dragSource);
    animFrameId = requestAnimationFrame(gameLoop);
  }

  function startLevel(levelId) {
    selectedLevelId = levelId;
    state = State.createInitialState(levelId);
    btnPause.textContent = "⏸ Pause";
    hideModal();

    startScreen.classList.remove("active");
    gameScreen.classList.add("active");

    resizeCanvas();
    UI.renderPlantPalette(state);
    Simulation.recomputeGrid(state);

    lastTimestamp = 0;
    if (animFrameId) cancelAnimationFrame(animFrameId);
    animFrameId = requestAnimationFrame(gameLoop);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!state || state.ended || state.paused) return;
    const pt = screenToWorld(e.clientX, e.clientY);
    pointerDownPos = pt;
    const hit = hitTest(pt.x, pt.y);
    if (hit && (hit.kind === "plant" || hit.kind === "relay")) {
      dragSource = { kind: hit.kind, id: hit.id };
      state.draggingWire = true;
    } else {
      dragSource = null;
      state.draggingWire = false;
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!state) return;
    const pt = screenToWorld(e.clientX, e.clientY);
    state.mouseWorld = pt;
    state.hoverTarget = hitTest(pt.x, pt.y);
    canvas.style.cursor = state.hoverTarget ? "pointer" : "default";
  });

  canvas.addEventListener("pointerup", (e) => {
    if (!state || state.ended || state.paused) return;
    const pt = screenToWorld(e.clientX, e.clientY);
    const hit = hitTest(pt.x, pt.y);

    if (state.draggingWire && dragSource) {
      const movedDist = pointerDownPos ? Collision.dist(pointerDownPos.x, pointerDownPos.y, pt.x, pt.y) : 0;
      state.draggingWire = false;
      if (movedDist > 16 && hit && (hit.kind === "relay" || hit.kind === "building")) {
        Actions.connectWire(state, dragSource.kind, dragSource.id, hit.kind, hit.id);
        state.connectingFrom = null;
        dragSource = null;
        UI.updateCoachTip(state);
        return;
      }
    }
    state.draggingWire = false;
    dragSource = null;

    if (!hit) {
      state.connectingFrom = null;
      state.selectedEntity = null;
      UI.renderInspector(state);
      UI.updateCoachTip(state);
      return;
    }

    if (hit.kind === "pad") {
      state.connectingFrom = null;
      if (!Actions.buildPlantOnPad(state, hit.id, state.selectedPlantType)) {
        state.selectedEntity = { kind: "pad", id: hit.id };
        UI.renderInspector(state);
      }
      UI.updateCoachTip(state);
      return;
    }

    if (hit.kind === "plant") {
      state.selectedEntity = { kind: "plant", id: hit.id };
      state.connectingFrom = state.connectingFrom?.id === hit.id ? null : { kind: "plant", id: hit.id };
      UI.renderInspector(state);
      UI.updateCoachTip(state);
      return;
    }

    if (hit.kind === "relay") {
      if (state.connectingFrom && state.connectingFrom.kind === "plant") {
        if (Actions.connectWire(state, "plant", state.connectingFrom.id, "relay", hit.id)) {
          state.connectingFrom = { kind: "relay", id: hit.id };
          state.selectedEntity = { kind: "relay", id: hit.id };
        }
      } else {
        state.selectedEntity = { kind: "relay", id: hit.id };
        state.connectingFrom = state.connectingFrom?.id === hit.id ? null : { kind: "relay", id: hit.id };
      }
      UI.renderInspector(state);
      UI.updateCoachTip(state);
      return;
    }

    if (hit.kind === "building") {
      if (state.connectingFrom) {
        Actions.connectWire(state, state.connectingFrom.kind, state.connectingFrom.id, "building", hit.id);
        state.connectingFrom = null;
      } else {
        state.selectedEntity = { kind: "building", id: hit.id };
      }
      UI.renderInspector(state);
      UI.updateCoachTip(state);
      return;
    }

    if (hit.kind === "wire") {
      state.connectingFrom = null;
      Actions.disconnectWireAtIndex(state, hit.wireIndex);
      UI.updateCoachTip(state);
    }
  });

  btnStartGame.addEventListener("click", () => startLevel(selectedLevelId));
  btnMenu.addEventListener("click", showStartScreen);
  btnRestart.addEventListener("click", () => {
    if (state) startLevel(state.level.id);
  });
  btnPause.addEventListener("click", togglePauseModal);
  btnSound.addEventListener("click", () => {
    sfx.enabled = !sfx.enabled;
    btnSound.textContent = sfx.enabled ? "🔊 Sound" : "🔇 Muted";
  });

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("keydown", (e) => {
    if (!state) return;
    if (e.key === "Escape") {
      if (state.connectingFrom) {
        state.connectingFrom = null;
        state.draggingWire = false;
        UI.updateCoachTip(state);
      } else if (!state.ended) {
        togglePauseModal();
      }
    }
  });

  showStartScreen();
})();
