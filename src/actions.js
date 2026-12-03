(() => {
  "use strict";

  function getNodeCoords(state, kind, id) {
    if (kind === "plant") return state.plants.find((p) => p.id === id) || null;
    if (kind === "relay") return state.relays.find((r) => r.id === id) || null;
    if (kind === "building") return state.buildings.find((b) => b.id === id) || null;
    return null;
  }

  function addFloatingText(state, x, y, text, color) {
    if (!state) return;
    state.floatingTexts.push({ x, y, text, color, life: 1.3 });
  }

  function spawnSpark(state, x, y, color, count = 10) {
    if (!state) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const speed = 42 + Math.random() * 68;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45,
        color,
      });
    }
  }

  function buildPlantOnPad(state, padId, plantTypeId) {
    const { Config, sfx, Simulation } = window.PowerManager;
    if (!state || state.ended) return false;
    const pad = state.pads.find((p) => p.id === padId);
    if (!pad || pad.plantId) return false;
    const spec = Config.PLANT_TYPES[plantTypeId];
    if (!spec) return false;

    if (state.money < spec.cost) {
      sfx.error();
      addFloatingText(state, pad.x, pad.y - 30, `Need $${spec.cost}!`, "#f87171");
      return false;
    }

    state.money -= spec.cost;
    const baseCap = spec.levels[0].cap;
    const plant = {
      id: `plant_${state.nextPlantSeq++}`,
      type: plantTypeId,
      padId: pad.id,
      x: pad.x,
      y: pad.y,
      level: 1,
      throttle: 1.0,
      baseCapacity: baseCap,
      capacity: baseCap,
      usedMW: 0,
      connectedDemand: 0,
      overloaded: false,
      rotorAngle: 0,
    };
    pad.plantId = plant.id;
    state.plants.push(plant);
    state.selectedEntity = { kind: "plant", id: plant.id };

    sfx.build();
    spawnSpark(state, pad.x, pad.y, spec.color, 8);
    addFloatingText(state, pad.x, pad.y - 32, `-$${spec.cost} ${spec.name}`, "#38bdf8");
    Simulation.recomputeGrid(state);
    return true;
  }

  function setPlantThrottle(state, plantId, throttle) {
    const { sfx, Simulation } = window.PowerManager;
    if (!state || state.ended) return;
    const plant = state.plants.find((p) => p.id === plantId);
    if (!plant || plant.throttle === throttle) return;
    plant.throttle = throttle;
    sfx.throttle();
    addFloatingText(state, plant.x, plant.y - 34, `Throttle ${Math.round(throttle * 100)}%`, "#38bdf8");
    Simulation.recomputeGrid(state);
  }

  function upgradePlant(state, plantId) {
    const { Config, sfx, Simulation } = window.PowerManager;
    if (!state || state.ended) return;
    const plant = state.plants.find((p) => p.id === plantId);
    if (!plant) return;
    const spec = Config.PLANT_TYPES[plant.type];
    const currLevelSpec = spec.levels[plant.level - 1];
    if (!currLevelSpec.upgradeCost) return;

    if (state.money < currLevelSpec.upgradeCost) {
      sfx.error();
      addFloatingText(state, plant.x, plant.y - 34, `Need $${currLevelSpec.upgradeCost}!`, "#f87171");
      return;
    }

    state.money -= currLevelSpec.upgradeCost;
    plant.level += 1;
    const newBaseCap = spec.levels[plant.level - 1].cap;
    sfx.upgrade();
    spawnSpark(state, plant.x, plant.y, "#4ade80", 12);
    addFloatingText(state, plant.x, plant.y - 36, `Lv.${plant.level} (${newBaseCap} MW)!`, "#4ade80");
    Simulation.recomputeGrid(state);
  }

  function demolishPlant(state, plantId) {
    const { Config, sfx, Simulation } = window.PowerManager;
    if (!state || state.ended) return;
    const idx = state.plants.findIndex((p) => p.id === plantId);
    if (idx === -1) return;
    const plant = state.plants[idx];
    const spec = Config.PLANT_TYPES[plant.type];
    const refund = Math.round(spec.cost * 0.5);

    state.wires = state.wires.filter((w) => !(w.fromKind === "plant" && w.fromId === plantId));
    const pad = state.pads.find((p) => p.id === plant.padId);
    if (pad) pad.plantId = null;
    state.plants.splice(idx, 1);

    if (state.connectingFrom && state.connectingFrom.id === plantId) state.connectingFrom = null;
    if (state.selectedEntity && state.selectedEntity.id === plantId) state.selectedEntity = null;

    state.money += refund;
    sfx.disconnect();
    addFloatingText(state, plant.x, plant.y - 30, `+$${refund} Refund`, "#fbbf24");
    Simulation.recomputeGrid(state);
  }

  function activateRelayShield(state, relayId) {
    const { Config, sfx, Simulation } = window.PowerManager;
    if (!state || state.ended) return;
    const relay = state.relays.find((r) => r.id === relayId);
    if (!relay) return;

    if (state.money < Config.RELAY_SHIELD_COST) {
      sfx.error();
      addFloatingText(state, relay.x, relay.y - 26, `Need $${Config.RELAY_SHIELD_COST}!`, "#f87171");
      return;
    }

    state.money -= Config.RELAY_SHIELD_COST;
    relay.shieldTimer = Config.RELAY_SHIELD_DURATION;
    state.wires.forEach((w) => {

  window.PowerManager = window.PowerManager || {};
  window.PowerManager.Actions = { getNodeCoords, addFloatingText, spawnSpark, buildPlantOnPad, setPlantThrottle, upgradePlant, demolishPlant };
})();

