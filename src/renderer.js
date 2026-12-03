(() => {
  "use strict";

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const radius = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function renderZones(ctx, state) {
    const { Config } = window.PowerManager;

    // Terrain card
    drawRoundedRect(ctx, 20, 20, Config.WORLD_W - 40, Config.WORLD_H - 40, 20);
    ctx.fillStyle = "#111c33";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1e293b";
    ctx.stroke();

    // Grid lines
    ctx.strokeStyle = "rgba(51, 65, 85, 0.24)";
    ctx.lineWidth = 1;
    for (let x = 80; x < Config.WORLD_W - 40; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 26);
      ctx.lineTo(x, Config.WORLD_H - 26);
      ctx.stroke();
    }
    for (let y = 80; y < Config.WORLD_H - 40; y += 60) {
      ctx.beginPath();
      ctx.moveTo(26, y);
      ctx.lineTo(Config.WORLD_W - 26, y);
      ctx.stroke();
    }

    if (state.level.twoStepLayout) {
      // Level 1 clear two-step layout zones
      drawRoundedRect(ctx, 45, 58, 250, 526, 14);
      ctx.fillStyle = "rgba(56, 189, 248, 0.06)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      drawRoundedRect(ctx, 665, 58, 285, 526, 14);
      ctx.fillStyle = "rgba(34, 197, 94, 0.06)";
      ctx.fill();
      ctx.strokeStyle = "rgba(34, 197, 94, 0.28)";
      ctx.stroke();

      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#38bdf8";
      ctx.fillText("STEP 1: GENERATION ZONE", 170, 82);
      ctx.fillStyle = "#94a3b8";
      ctx.fillText("OBSTACLE CORRIDOR (USE RELAYS)", 475, 56);
      ctx.fillStyle = "#4ade80";
      ctx.fillText("STEP 2: PEAK DEMAND ZONE", 808, 82);
    } else {
      // Level 2 Dual Simultaneous Targets zones
      drawRoundedRect(ctx, 45, 58, 225, 526, 14);
      ctx.fillStyle = "rgba(56, 189, 248, 0.05)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
      ctx.stroke();

      // Target A (North)
      drawRoundedRect(ctx, 705, 58, 245, 248, 14);
      ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
      ctx.fill();
      ctx.strokeStyle = state.metrics?.targetA?.ok ? "rgba(34,197,94,0.55)" : "rgba(248,113,113,0.45)";
      ctx.stroke();

      // Target B (South)
      drawRoundedRect(ctx, 705, 336, 245, 248, 14);
      ctx.fillStyle = "rgba(251, 191, 36, 0.07)";
      ctx.fill();
      ctx.strokeStyle = state.metrics?.targetB?.ok ? "rgba(34,197,94,0.55)" : "rgba(248,113,113,0.45)";
      ctx.stroke();

      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#38bdf8";
      ctx.fillText("GENERATION PADS", 158, 80);
      ctx.fillStyle = "#93c5fd";
      ctx.fillText("TARGET A: NORTH METRO", 828, 78);
      ctx.fillStyle = "#fde68a";
      ctx.fillText("TARGET B: SOUTH INDUSTRIAL", 828, 356);
    }
  }

  function renderObstaclesAndRelays(ctx, state, nowSec) {
    // Static Obstacles with caution stripes
    state.staticObstacles.forEach((obs) => {
      const flashing = obs.flashTimer > 0;
      ctx.save();
      drawRoundedRect(ctx, obs.x, obs.y, obs.w, obs.h, 10);
      ctx.fillStyle = flashing ? "#7f1d1d" : "#1e293b";
      ctx.fill();
      ctx.lineWidth = flashing ? 3 : 2;
      ctx.strokeStyle = flashing ? "#ef4444" : "#f59e0b";
      ctx.stroke();

      // Hazard diagonal bars
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = flashing ? "rgba(239, 68, 68, 0.35)" : "rgba(245, 158, 11, 0.2)";
      ctx.lineWidth = 8;
      for (let sx = obs.x - obs.h; sx < obs.x + obs.w + obs.h; sx += 22) {
        ctx.beginPath();
        ctx.moveTo(sx, obs.y + obs.h);
        ctx.lineTo(sx + obs.h, obs.y);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = flashing ? "#fecaca" : "#fde68a";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("â›” STATIC OBSTACLE", obs.x + obs.w / 2, obs.y + obs.h / 2 - 4);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 10px sans-serif";
      ctx.fillText(obs.label, obs.x + obs.w / 2, obs.y + obs.h / 2 + 13);
      ctx.restore();
    });

    // Relay Hubs
    state.relays.forEach((r) => {
      const isSelected = state.selectedEntity?.kind === "relay" && state.selectedEntity.id === r.id;
      const isConnecting = state.connectingFrom?.kind === "relay" && state.connectingFrom.id === r.id;
      const shielded = r.shieldTimer > 0;

      ctx.save();
      ctx.translate(r.x, r.y);

      if (shielded) {
        const pulse = 0.22 + 0.1 * Math.sin(nowSec * 6);
        ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (isSelected || isConnecting) {
        ctx.strokeStyle = isConnecting ? "#fbbf24" : "#38bdf8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = r.powered ? "#0c4a6e" : "#1e293b";
      ctx.strokeStyle = r.powered ? "#38bdf8" : "#64748b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = Math.cos(a) * 19;
        const py = Math.sin(a) * 19;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

  function renderScene(canvas, ctx, viewTransform, state) { if (!state) return; renderZones(ctx, state); renderObstaclesAndRelays(ctx, state, performance.now() / 1000); }
  window.PowerManager = window.PowerManager || {};
  window.PowerManager.Renderer = { renderScene };
})();

