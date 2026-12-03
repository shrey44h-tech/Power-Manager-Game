(() => {
  "use strict";

  function recomputeGrid(state) {
    const { Config, State, UI } = window.PowerManager;
    if (!state) return;

    const phase = State.getCurrentPhase(state);

    // Reset relays and buildings
    state.relays.forEach((r) => {
      r.powered = false;
      r.sourcePlantId = null;
    });

    state.buildings.forEach((b) => {
      b.powered = false;
      b.overloadUnpowered = false;
      b.disrupted = false;
      b.connectedFrom = null;
      b.currentDemand = Math.max(5, Math.round(Config.BUILDING_TYPES[b.type].demand * phase.demandMult));
    });

    state.wires.forEach((w) => {
      w.active = false;
    });

    // Step A: Trace Plant -> Relay power feeds
    state.plants.forEach((plant) => {
      const spec = Config.PLANT_TYPES[plant.type];
      plant.baseCapacity = spec.levels[plant.level - 1].cap;
      plant.capacity = Math.round(plant.baseCapacity * plant.throttle);
      plant.connectedDemand = 0;
      plant.usedMW = 0;
      plant.overloaded = false;
    });

    state.wires.forEach((w) => {
      if (w.fromKind === "plant" && w.toKind === "relay") {
        const plant = state.plants.find((p) => p.id === w.fromId);
        const relay = state.relays.find((r) => r.id === w.toId);
        if (!plant || !relay) return;
        const shielded = relay.shieldTimer > 0;
        if (w.disruptedTimer > 0 && !shielded) return;
        relay.powered = true;
        relay.sourcePlantId = plant.id;
        w.active = true;
      }
    });

    // Step B: Trace Building feeds (either Plant -> Building or Plant -> Relay -> Building)
    const plantBuildingMap = new Map();
    state.plants.forEach((p) => plantBuildingMap.set(p.id, []));

    state.wires.forEach((w) => {
      if (w.toKind !== "building") return;
      const b = state.buildings.find((bld) => bld.id === w.toId);
      if (!b) return;

      let sourcePlantId = null;
      let relayShielded = false;
      if (w.fromKind === "plant") {
        sourcePlantId = w.fromId;
      } else if (w.fromKind === "relay") {
        const relay = state.relays.find((r) => r.id === w.fromId);
        if (relay && relay.powered) {
          sourcePlantId = relay.sourcePlantId;
          relayShielded = relay.shieldTimer > 0;
        }
      }

      if (!sourcePlantId) return;
      if (w.disruptedTimer > 0 && !relayShielded) {
        b.disrupted = true;
        b.connectedFrom = w.fromId;
        return;
      }

      w.active = true;
      b.connectedFrom = w.fromId;
      if (plantBuildingMap.has(sourcePlantId)) {
        plantBuildingMap.get(sourcePlantId).push(b);
      }
    });

    let totalGenerated = 0;
    let totalConsumed = 0;
    let totalCityDemand = 0;
    let totalIncomePerSec = 0;

    state.buildings.forEach((b) => {
      totalCityDemand += b.currentDemand;
    });

    const sectorAllocatedSupply = { A: 0, B: 0 };

    state.plants.forEach((plant) => {
      totalGenerated += plant.capacity;
      const fedBuildings = plantBuildingMap.get(plant.id) || [];
      let runningLoad = 0;
      const sectorDemands = { A: 0, B: 0 };

      fedBuildings.forEach((b) => {
        plant.connectedDemand += b.currentDemand;
        sectorDemands[b.target] += b.currentDemand;
        if (runningLoad + b.currentDemand <= plant.capacity) {
          runningLoad += b.currentDemand;
          b.powered = true;
          b.overloadUnpowered = false;
          plant.usedMW += b.currentDemand;
          totalConsumed += b.currentDemand;
          totalIncomePerSec += Config.BUILDING_TYPES[b.type].income;
        } else {
          b.powered = false;
          b.overloadUnpowered = true;
          plant.overloaded = true;
        }
      });

      const totalFedDemand = sectorDemands.A + sectorDemands.B;
      if (totalFedDemand > 0) {
        sectorAllocatedSupply.A += plant.capacity * (sectorDemands.A / totalFedDemand);
        sectorAllocatedSupply.B += plant.capacity * (sectorDemands.B / totalFedDemand);
      }
    });

    // Step C: Evaluate Targets (Level 1 two-step vs Level 2 dual simultaneous precision targets)
    const anyOverloaded = state.plants.some((p) => p.overloaded);
    const poweredCount = state.buildings.filter((b) => b.powered).length;
    const totalBuildings = state.buildings.length;

    let targetA = { label: "A: Idle", status: "bad", ok: false, precision: false };
    let targetB = { label: "B: Idle", status: "bad", ok: false, precision: false };
    let phaseBalanced = false;
    let isPrecision = false;

    if (!state.level.hasDualTargets) {
      const step1Ready = state.plants.length > 0 && !anyOverloaded;
      const step2Ready = poweredCount === totalBuildings && !anyOverloaded;
      targetA = {
        label: step1Ready ? "1: Gen Ready" : anyOverloaded ? "1: Overload" : "1: Build Plant",
        status: step1Ready ? "ok" : anyOverloaded ? "warn" : "bad",
        ok: step1Ready,
        precision: step1Ready,
      };
      targetB = {
        label: step2Ready ? "2: Balanced" : `2: ${poweredCount}/${totalBuildings} Lit`,
        status: step2Ready ? "ok" : "bad",
        ok: step2Ready,
        precision: step2Ready,
      };
      phaseBalanced = step1Ready && step2Ready;
      isPrecision = phaseBalanced && totalGenerated <= Math.round(totalCityDemand * 1.45 + 15);
    } else {
      const evalSector = (sectorKey) => {
        const sectorBlds = state.buildings.filter((b) => b.target === sectorKey);
        const need = sectorBlds.reduce((s, b) => s + b.currentDemand, 0);
        const supply = Math.round(sectorAllocatedSupply[sectorKey]);
        const allLit = sectorBlds.every((b) => b.powered);
        if (!allLit || supply < need) {
          return {
            label: `${sectorKey}: ${supply}/${need}MW`,
            status: "bad",
            ok: false,
            precision: false,
          };
        }
        const maxEasy = Math.round(need * 1.45 + 18);
        const maxTight = Math.round(need * 1.2 + 8);
        if (supply > maxEasy) {
          return {
            label: `${sectorKey}: Surge!`,
            status: "warn",
            ok: false,
            precision: false,
          };
        }
        return {
          label: `${sectorKey}: ${supply}/${need}MW`,
          status: "ok",
          ok: true,
          precision: supply <= maxTight,
        };
      };

      targetA = evalSector("A");
      targetB = evalSector("B");
      phaseBalanced = targetA.ok && targetB.ok && !anyOverloaded;
      isPrecision = phaseBalanced && targetA.precision && targetB.precision;
    }

    state.metrics = {
      totalGenerated,
      totalConsumed,
      totalCityDemand,
      totalIncomePerSec,
      poweredCount,
      totalBuildings,
      anyOverloaded,
      targetA,
      targetB,
      phaseBalanced,
      isPrecision,
    };

    if (UI) {
      UI.updateHUD(state);
      UI.renderInspector(state);
      UI.updateCoachTip(state);
    }
  }

  function updateSimulation(state, dt, callbacks) {
    const { Config, State, Collision, Actions, sfx, UI } = window.PowerManager;
    if (!state || state.paused || state.ended) return;

    state.elapsed += dt;
    const phase = State.getCurrentPhase(state);

    // Decay visual obstacle flash & relay shields
    state.staticObstacles.forEach((o) => {
      if (o.flashTimer > 0) o.flashTimer = Math.max(0, o.flashTimer - dt);
    });

    let shieldChanged = false;
    state.relays.forEach((r) => {
      if (r.shieldTimer > 0) {
        r.shieldTimer = Math.max(0, r.shieldTimer - dt);
        if (r.shieldTimer === 0) shieldChanged = true;
      }
    });

    // Decay wire disruption & collision cooldowns
    let disruptionChanged = false;
    state.wires.forEach((w) => {
      if (w.hitCooldown > 0) w.hitCooldown = Math.max(0, w.hitCooldown - dt);
      if (w.disruptedTimer > 0) {
        w.disruptedTimer = Math.max(0, w.disruptedTimer - dt);
        if (w.disruptedTimer === 0) disruptionChanged = true;
      }
    });

    if (shieldChanged || disruptionChanged) {
      recomputeGrid(state);
    }

    // Spin wind turbines & emit thermal smoke
    state.plants.forEach((p) => {
      if (p.type === "wind") {
        p.rotorAngle += dt * (p.usedMW > 0 ? 3.4 : 0.9);
      }
      if (p.type === "thermal" && Math.random() < dt * 2.4) {
        state.particles.push({
          x: p.x - 10,
          y: p.y - 26,
          vx: 10 + Math.random() * 10,
          vy: -24 - Math.random() * 12,
          life: 0.95,
          color: "rgba(203, 213, 225, 0.52)",
          isSmoke: true,
        });
      }
    });

    // Move dynamic hazard sprites (Level 2)
    state.dynamicHazards.forEach((h) => {
      h.pulse += dt * 4;
      h.x += h.vx * phase.hazardMult * dt;
      h.y += h.vy * phase.hazardMult * dt;

      if (h.x < h.minX) {
        h.x = h.minX;
        h.vx = Math.abs(h.vx);
      } else if (h.x > h.maxX) {
        h.x = h.maxX;
        h.vx = -Math.abs(h.vx);
      }
      if (h.y < h.minY) {
        h.y = h.minY;
        h.vy = Math.abs(h.vy);
      } else if (h.y > h.maxY) {
        h.y = h.maxY;
        h.vy = -Math.abs(h.vy);
      }
    });

    // Spawn & advance energy packet sprites along active wires
    state.packetSpawnTimer += dt;
    if (state.packetSpawnTimer >= 0.55) {
      state.packetSpawnTimer = 0;
      state.wires.forEach((w, idx) => {
        if (!w.active) return;
        const fromNode = Actions.getNodeCoords(state, w.fromKind, w.fromId);
        if (!fromNode) return;
        state.energyPackets.push({
          x: fromNode.x,
          y: fromNode.y,
          radius: 5.5,
          wireIndex: idx,
          progress: 0,
          speed: 0.72,
        });
      });
    }

    const nextPackets = [];
    for (const pkt of state.energyPackets) {
      const w = state.wires[pkt.wireIndex];
      if (!w || !w.active) continue;
      const fromNode = Actions.getNodeCoords(state, w.fromKind, w.fromId);
      const toNode = Actions.getNodeCoords(state, w.toKind, w.toId);
      if (!fromNode || !toNode) continue;

      pkt.progress += pkt.speed * dt;
      if (pkt.progress >= 1) continue;

      pkt.x = fromNode.x + (toNode.x - fromNode.x) * pkt.progress;
      pkt.y = fromNode.y + (toNode.y - fromNode.y) * pkt.progress;

      // 2D sprite-to-sprite collision: Dynamic Hazard vs Energy Packet
      let zapped = false;
      for (const h of state.dynamicHazards) {
        if (Collision.circleIntersectsCircle(pkt.x, pkt.y, pkt.radius, h.x, h.y, h.radius)) {
          const relayShielded =
            (w.fromKind === "relay" && state.relays.find((r) => r.id === w.fromId)?.shieldTimer > 0) ||
            (w.toKind === "relay" && state.relays.find((r) => r.id === w.toId)?.shieldTimer > 0);

          if (relayShielded) {
            Actions.spawnSpark(state, pkt.x, pkt.y, "#38bdf8", 5);
            nextPackets.push(pkt);
          } else {
            zapped = true;
            state.collisionCount += 1;
            Actions.spawnSpark(state, pkt.x, pkt.y, "#f97316", 8);
            if (w.hitCooldown <= 0) {
              w.hitCooldown = 3.2;
              w.disruptedTimer = 1.6;
              state.health = Math.max(0, state.health - 2.2);
              sfx.collision();
              Actions.addFloatingText(state, pkt.x, pkt.y - 16, "⚡ Hazard Hit!", "#fb923c");
              recomputeGrid(state);
            }
          }
          break;
        }
      }
      if (!zapped) nextPackets.push(pkt);
    }
    state.energyPackets = nextPackets;

    // 2D segment-to-circle collision: Dynamic Hazard sweeping across unshielded wire
    if (state.dynamicHazards.length > 0) {
      let hitWire = false;
      state.wires.forEach((w) => {
        if (!w.active || w.hitCooldown > 0) return;
        const fromNode = Actions.getNodeCoords(state, w.fromKind, w.fromId);
        const toNode = Actions.getNodeCoords(state, w.toKind, w.toId);
        if (!fromNode || !toNode) return;

        const relayShielded =
          (w.fromKind === "relay" && state.relays.find((r) => r.id === w.fromId)?.shieldTimer > 0) ||
          (w.toKind === "relay" && state.relays.find((r) => r.id === w.toId)?.shieldTimer > 0);
        if (relayShielded) return;

        for (const h of state.dynamicHazards) {
          if (Collision.circleIntersectsSegment(h.x, h.y, h.radius - 3, fromNode.x, fromNode.y, toNode.x, toNode.y)) {
            w.hitCooldown = 3.5;
            w.disruptedTimer = 1.5;
            state.collisionCount += 1;
            state.health = Math.max(0, state.health - 2.0);
            sfx.collision();
            Actions.spawnSpark(state, h.x, h.y, "#fb923c", 9);
            Actions.addFloatingText(state, h.x, h.y - 22, "⚡ Line Surge!", "#fb923c");
            hitWire = true;
            break;
          }
        }
      });
      if (hitWire) recomputeGrid(state);
    }

    // Passive income & precision scoring every 1 second
    state.incomeAccumulator += dt;
    if (state.incomeAccumulator >= 1.0) {
      state.incomeAccumulator -= 1.0;
      let earnedThisSec = 0;
      state.buildings.forEach((b) => {
        if (b.powered) {
          earnedThisSec += Config.BUILDING_TYPES[b.type].income;
        }
      });
      if (earnedThisSec > 0) {
        state.money += earnedThisSec;
        state.totalEarned += earnedThisSec;
        if (UI) UI.updateInspectorAffordability(state);
      }
      if (state.metrics && state.metrics.phaseBalanced) {
        state.precisionStreak = state.metrics.isPrecision ? Math.min(4, state.precisionStreak + 1) : 1;
        state.score += (state.level.id === 2 ? 25 : 15) * state.precisionStreak;
      } else {
        state.precisionStreak = 1;
      }
    }

    // Grid Health & 20-Phase Progression
    let healthDrain = 0;
    state.buildings.forEach((b) => {
      if (!b.powered) {
        healthDrain += Config.BUILDING_TYPES[b.type].healthDrain;
      }
    });

    if (state.metrics && state.metrics.phaseBalanced) {
      state.health = Math.min(100, state.health + dt * 4.0);
      state.phaseTimer += dt;

      if (state.phaseTimer >= phase.holdSeconds) {
        state.score += 120 * state.precisionStreak;
        if (state.phaseIdx < state.levelPhases.length - 1) {
          state.phaseIdx += 1;
          state.phaseTimer = 0;
          const nextPhase = State.getCurrentPhase(state);
          sfx.phaseUp();
          Actions.addFloatingText(
            state,
            Config.WORLD_W / 2,
            85,
            `Phase ${nextPhase.phase}/20: ${nextPhase.title}!`,
            "#38bdf8"
          );
          recomputeGrid(state);
        } else {
          callbacks.onWin(state);
          return;
        }
      }
    } else {
      if (state.elapsed > 4.5) {
        state.health = Math.max(0, state.health - healthDrain * dt);
      }
      state.phaseTimer = Math.max(0, state.phaseTimer - dt * 0.35);
      if (state.health <= 0) {
        callbacks.onLose(state);
        return;
      }
    }

    // Update particles & floating text
    state.particles = state.particles.filter((pt) => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      return pt.life > 0;
    });

    state.floatingTexts = state.floatingTexts.filter((ft) => {
      ft.y -= 24 * dt;
      ft.life -= dt;
      return ft.life > 0;
    });

    if (UI) UI.updateHUD(state);
  }

  window.PowerManager = window.PowerManager || {};
  window.PowerManager.Simulation = {
    recomputeGrid,
    updateSimulation,
  };
})();
