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
      ctx.fillText("⛔ STATIC OBSTACLE", obs.x + obs.w / 2, obs.y + obs.h / 2 - 4);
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
      ctx.stroke();

      ctx.fillStyle = r.powered ? "#7dd3fc" : "#94a3b8";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(shielded ? "🛡" : "⚡", 0, 1);

      ctx.font = "600 10px sans-serif";
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText(r.name, 0, 28);
      ctx.restore();
    });
  }

  function renderWiresAndPackets(ctx, state, dragSource) {
    const { Actions, Collision } = window.PowerManager;

    // Wires
    state.wires.forEach((w, idx) => {
      const fromNode = Actions.getNodeCoords(state, w.fromKind, w.fromId);
      const toNode = Actions.getNodeCoords(state, w.toKind, w.toId);
      if (!fromNode || !toNode) return;

      const isHovered = state.hoverTarget?.kind === "wire" && state.hoverTarget.wireIndex === idx;
      const shielded =
        (w.fromKind === "relay" && state.relays.find((r) => r.id === w.fromId)?.shieldTimer > 0) ||
        (w.toKind === "relay" && state.relays.find((r) => r.id === w.toId)?.shieldTimer > 0);

      ctx.lineWidth = isHovered ? 6 : 4;
      if (isHovered) {
        ctx.strokeStyle = "#f87171";
      } else if (w.disruptedTimer > 0 && !shielded) {
        ctx.strokeStyle = "#ef4444";
      } else if (shielded && w.active) {
        ctx.strokeStyle = "#67e8f9";
      } else if (w.active) {
        ctx.strokeStyle = "#38bdf8";
      } else {
        ctx.strokeStyle = "#f59e0b";
      }

      ctx.beginPath();
      ctx.moveTo(fromNode.x, fromNode.y);
      ctx.lineTo(toNode.x, toNode.y);
      ctx.stroke();

      if (isHovered) {
        const mx = (fromNode.x + toNode.x) / 2;
        const my = (fromNode.y + toNode.y) / 2;
        ctx.fillStyle = "#0f172a";
        drawRoundedRect(ctx, mx - 44, my - 11, 88, 22, 6);
        ctx.fill();
        ctx.fillStyle = "#fecaca";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("✂ Disconnect", mx, my + 3);
      }
    });

    // Live preview wire when connecting/dragging (shows RED if blocked by static obstacle!)
    const activeConn = state.draggingWire && dragSource ? dragSource : state.connectingFrom;
    if (activeConn) {
      const fromNode = Actions.getNodeCoords(state, activeConn.kind, activeConn.id);
      if (fromNode) {
        const blocked = Collision.findBlockingObstacle(
          fromNode.x,
          fromNode.y,
          state.mouseWorld.x,
          state.mouseWorld.y,
          state.staticObstacles
        );
        ctx.strokeStyle = blocked ? "#ef4444" : "#4ade80";
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(fromNode.x, fromNode.y);
        ctx.lineTo(state.mouseWorld.x, state.mouseWorld.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Energy Packet Sprites
    state.energyPackets.forEach((pkt) => {
      ctx.fillStyle = "rgba(254, 240, 138, 0.35)";
      ctx.beginPath();
      ctx.arc(pkt.x, pkt.y, pkt.radius + 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(pkt.x, pkt.y, pkt.radius, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function renderPlantsAndBuildings(ctx, state, nowSec) {
    const { Config } = window.PowerManager;

    // Empty Build Pads
    state.pads.forEach((pad) => {
      if (pad.plantId) return;
      const isHovered = state.hoverTarget?.kind === "pad" && state.hoverTarget.id === pad.id;
      const isSelected = state.selectedEntity?.kind === "pad" && state.selectedEntity.id === pad.id;

      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.fillStyle = isHovered ? "rgba(56, 189, 248, 0.18)" : "rgba(30, 41, 59, 0.72)";
      ctx.strokeStyle = isSelected || isHovered ? "#38bdf8" : "#475569";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = isHovered ? "#38bdf8" : "#94a3b8";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("+", 0, 1);

      ctx.font = "600 10px sans-serif";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText("Build Pad", 0, 36);
      ctx.restore();
    });

    // Power Plants
    state.plants.forEach((p) => {
      const spec = Config.PLANT_TYPES[p.type];
      const isSelected = state.selectedEntity?.kind === "plant" && state.selectedEntity.id === p.id;
      const isConnecting = state.connectingFrom?.kind === "plant" && state.connectingFrom.id === p.id;

      ctx.save();
      ctx.translate(p.x, p.y);

      if (isSelected || isConnecting) {
        ctx.strokeStyle = isConnecting ? "#fbbf24" : "#38bdf8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = p.overloaded ? "#451a03" : "#1e293b";
      ctx.strokeStyle = p.overloaded ? "#ef4444" : spec.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (p.type === "solar") {
        ctx.fillStyle = "#0284c7";
        drawRoundedRect(ctx, -14, -9, 28, 18, 4);
        ctx.fill();
        ctx.strokeStyle = "#bae6fd";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (p.type === "wind") {
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.lineTo(0, -4);
        ctx.stroke();
        ctx.save();
        ctx.translate(0, -4);
        ctx.rotate(p.rotorAngle);
        for (let i = 0; i < 3; i++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-3, -14);
          ctx.lineTo(3, -14);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else {
        ctx.fillStyle = "#7c2d12";
        drawRoundedRect(ctx, -14, -4, 28, 16, 3);
        ctx.fill();
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(-10, -16, 6, 12);
        ctx.fillRect(3, -13, 6, 9);
      }

      // Level + throttle badge
      ctx.fillStyle = "#0f172a";
      drawRoundedRect(ctx, -30, -39, 60, 15, 7);
      ctx.fill();
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 9.5px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Lv.${p.level} • ${Math.round(p.throttle * 100)}%`, 0, -28);

      // Load bar
      const loadRatio = p.capacity > 0 ? Math.min(1, p.connectedDemand / p.capacity) : 0;
      ctx.fillStyle = "#0f172a";
      drawRoundedRect(ctx, -28, 30, 56, 16, 6);
      ctx.fill();
      ctx.fillStyle = p.overloaded ? "#ef4444" : "#22c55e";
      if (loadRatio > 0) {
        drawRoundedRect(ctx, -26, 32, 52 * loadRatio, 4, 2);
        ctx.fill();
      }
      ctx.fillStyle = p.overloaded ? "#fecaca" : "#e2e8f0";
      ctx.font = "bold 9.5px sans-serif";
      ctx.fillText(`${p.connectedDemand}/${p.capacity} MW`, 0, 43);
      ctx.restore();
    });

    // Buildings
    state.buildings.forEach((b) => {
      const isSelected = state.selectedEntity?.kind === "building" && state.selectedEntity.id === b.id;

      ctx.save();
      ctx.translate(b.x, b.y);

      if (b.powered) {
        ctx.fillStyle = "rgba(34, 197, 94, 0.16)";
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.type === "hospital" && state.elapsed > 3) {
        const pulse = 0.2 + 0.2 * Math.sin(nowSec * 6);
        ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
        ctx.beginPath();
        ctx.arc(0, 0, 36, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isSelected) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (b.type === "house") {
        ctx.fillStyle = b.powered ? "#1e3a8a" : "#1e293b";
        ctx.strokeStyle = b.powered ? "#4ade80" : b.disrupted ? "#fb923c" : "#ef4444";
        ctx.lineWidth = 2.5;
        drawRoundedRect(ctx, -17, -6, 34, 22, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = b.powered ? "#3b82f6" : "#475569";
        ctx.beginPath();
        ctx.moveTo(-21, -6);
        ctx.lineTo(0, -22);
        ctx.lineTo(21, -6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = b.powered ? "#fde047" : "#334155";
        ctx.fillRect(-10, 1, 7, 7);
        ctx.fillRect(3, 1, 7, 7);
      } else if (b.type === "office") {
        ctx.fillStyle = b.powered ? "#312e81" : "#1e293b";
        ctx.strokeStyle = b.powered ? "#4ade80" : b.disrupted ? "#fb923c" : "#ef4444";
        ctx.lineWidth = 2.5;
        drawRoundedRect(ctx, -17, -20, 34, 38, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = b.powered ? "#fde047" : "#334155";
        for (let wy = -13; wy <= 5; wy += 9) {
          ctx.fillRect(-10, wy, 7, 5);
          ctx.fillRect(3, wy, 7, 5);
        }
      } else if (b.type === "hospital") {
        ctx.fillStyle = b.powered ? "#f1f5f9" : "#334155";
        ctx.strokeStyle = b.powered ? "#4ade80" : "#ef4444";
        ctx.lineWidth = 3;
        drawRoundedRect(ctx, -20, -18, 40, 36, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = b.powered ? "#ef4444" : "#991b1b";
        ctx.fillRect(-4, -11, 8, 22);
        ctx.fillRect(-11, -4, 22, 8);
      } else {
        ctx.fillStyle = b.powered ? "#422006" : "#1e293b";
        ctx.strokeStyle = b.powered ? "#4ade80" : b.disrupted ? "#fb923c" : "#ef4444";
        ctx.lineWidth = 2.5;
        drawRoundedRect(ctx, -20, -14, 40, 32, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = b.powered ? "#fbbf24" : "#334155";
        ctx.fillRect(-13, 0, 7, 8);
        ctx.fillRect(-2, 0, 7, 8);
        ctx.fillRect(9, 0, 7, 8);
      }

      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      drawRoundedRect(ctx, -38, 23, 76, 17, 6);
      ctx.fill();
      ctx.fillStyle = b.powered ? "#86efac" : b.disrupted ? "#fed7aa" : "#fca5a5";
      ctx.font = "bold 9.5px sans-serif";
      ctx.textAlign = "center";
      const statusTxt = b.powered ? "ON" : b.disrupted ? "SURGE" : "OFF";
      ctx.fillText(`${b.currentDemand} MW • ${statusTxt}`, 0, 35);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 10px sans-serif";
      ctx.fillText(state.level.hasDualTargets ? `[${b.target}] ${b.name}` : b.name, 0, -26);
      ctx.restore();
    });
  }

  function renderHazardsAndEffects(ctx, state) {
    // Dynamic Hazard Sprites (EMP Drones & Storm Clouds)
    state.dynamicHazards.forEach((h) => {
      ctx.save();
      ctx.translate(h.x, h.y);

      const pulseR = h.radius + 5 + Math.sin(h.pulse) * 3;
      ctx.fillStyle = h.type === "storm" ? "rgba(168, 85, 247, 0.18)" : "rgba(249, 115, 22, 0.2)";
      ctx.beginPath();
      ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = h.type === "storm" ? "#c084fc" : "#fb923c";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = h.type === "storm" ? "#4c1d95" : "#7c2d12";
      ctx.beginPath();
      ctx.arc(0, 0, h.radius - 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(h.type === "storm" ? "⛈" : "⚡", 0, 1);

      ctx.font = "bold 9.5px sans-serif";
      ctx.fillStyle = "#fed7aa";
      ctx.fillText(h.type === "storm" ? "STORM" : "EMP DRONE", 0, h.radius + 11);
      ctx.restore();
    });

    // Particles
    state.particles.forEach((pt) => {
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.isSmoke ? 6.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Floating Texts
    state.floatingTexts.forEach((ft) => {
      ctx.globalAlpha = Math.min(1, ft.life);
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#020617";
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.globalAlpha = 1;
  }

  function renderScene(canvas, ctx, viewTransform, state, dragSource) {
    if (!state) return;
    const { scale, offsetX, offsetY, dpr } = viewTransform;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#0b1324";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);

    const nowSec = performance.now() / 1000;
    renderZones(ctx, state);
    renderWiresAndPackets(ctx, state, dragSource);
    renderObstaclesAndRelays(ctx, state, nowSec);
    renderPlantsAndBuildings(ctx, state, nowSec);
    renderHazardsAndEffects(ctx, state);

    ctx.restore();
  }

  window.PowerManager = window.PowerManager || {};
  window.PowerManager.Renderer = {
    renderScene,
  };
})();
