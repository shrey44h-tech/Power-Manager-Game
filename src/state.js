(() => {
  "use strict";

  function createInitialState(levelId) {
    const { Config, Levels } = window.PowerManager;
    const lvl = Levels.find((l) => l.id === levelId) || Levels[0];
    const levelPhases = Config.PHASES.filter((p) => p.levelId === lvl.id);

    return {
      level: lvl,
      levelPhases,
      phaseIdx: 0,
      money: lvl.startMoney,
      totalEarned: 0,
      score: 0,
      precisionStreak: 1,
      health: 100,
      phaseTimer: 0,
      elapsed: 0,
      paused: false,
      ended: false, // "win" | "lose" | false
      selectedPlantType: "wind",
      selectedEntity: null, // { kind: "plant"|"building"|"pad"|"relay", id }
      connectingFrom: null, // { kind: "plant"|"relay", id }
      draggingWire: false,
      hoverTarget: null,
      mouseWorld: { x: 0, y: 0 },
      pads: lvl.pads.map((p) => ({ ...p, plantId: null })),
      plants: [],
      relays: lvl.relays.map((r) => ({
        ...r,
        powered: false,
        sourcePlantId: null,
        shieldTimer: 0,
      })),
      staticObstacles: lvl.staticObstacles.map((o) => ({ ...o, flashTimer: 0 })),
      dynamicHazards: lvl.dynamicHazards.map((h) => ({ ...h, pulse: 0 })),
      buildings: lvl.buildings.map((b) => ({
        ...b,
        powered: false,
        overloadUnpowered: false,
        disrupted: false,
        connectedFrom: null,
        currentDemand: Config.BUILDING_TYPES[b.type].demand,
      })),
      wires: [], // { fromKind, fromId, toKind, toId, disruptedTimer, hitCooldown }
      energyPackets: [], // { x, y, radius, wireIndex, progress, speed }
      particles: [],
      floatingTexts: [],
      incomeAccumulator: 0,
      packetSpawnTimer: 0,
      nextPlantSeq: 1,
      collisionCount: 0,
      metrics: null,
    };
  }

  function getCurrentPhase(state) {
    return state.levelPhases[state.phaseIdx] || state.levelPhases[state.levelPhases.length - 1];
  }

  window.PowerManager = window.PowerManager || {};
  window.PowerManager.State = {
    createInitialState,
    getCurrentPhase,
  };
})();
