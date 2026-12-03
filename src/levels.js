(() => {
  "use strict";

  const LEVELS = [
    {
      id: 1,
      name: "Two-Step Peak Grid",
      subtitle: "Phases 1–10: Build generation, bypass static obstacles, balance peak demand",
      phaseStart: 1,
      phaseEnd: 10,
      startMoney: 340,
      hasDualTargets: false,
      twoStepLayout: true,
      pads: [
        { id: "p1", x: 175, y: 165 },
        { id: "p2", x: 175, y: 325 },
        { id: "p3", x: 175, y: 485 },
      ],
      relays: [
        { id: "r1", name: "North Relay", x: 475, y: 115 },
        { id: "r2", name: "Center Relay", x: 475, y: 325 },
        { id: "r3", name: "South Relay", x: 475, y: 530 },
      ],
      staticObstacles: [
        { id: "obs1", label: "Substation Wall A", x: 405, y: 175, w: 140, h: 95 },
        { id: "obs2", label: "Granite Barrier B", x: 405, y: 380, w: 140, h: 95 },
      ],
      dynamicHazards: [],
      buildings: [
        { id: "b1", type: "house", name: "Oak Homes", x: 790, y: 135, target: "A" },
        { id: "b2", type: "office", name: "Civic Office", x: 790, y: 265, target: "A" },
        { id: "b3", type: "hospital", name: "Metro Clinic", x: 790, y: 395, target: "B" },
        { id: "b4", type: "house", name: "Pine Flats", x: 790, y: 520, target: "B" },
      ],
    },
    {
      id: 2,
      name: "Dual Target Surge",
      subtitle: "Phases 11–20: Precision-balance Target A & B while dodging dynamic hazards",
      phaseStart: 11,
      phaseEnd: 20,
      startMoney: 460,
      hasDualTargets: true,
      twoStepLayout: false,
      pads: [
        { id: "p1", x: 165, y: 125 },
        { id: "p2", x: 165, y: 245 },
        { id: "p3", x: 165, y: 395 },
        { id: "p4", x: 165, y: 515 },
      ],
      relays: [
        { id: "r1", name: "North Outer Relay", x: 455, y: 110 },
        { id: "r2", name: "North Inner Relay", x: 455, y: 252 },
        { id: "r3", name: "South Inner Relay", x: 455, y: 392 },
        { id: "r4", name: "South Outer Relay", x: 455, y: 535 },
      ],
      staticObstacles: [
        { id: "obs1", label: "North Pylon", x: 405, y: 160, w: 100, h: 42 },
        { id: "obs2", label: "Sector Divider", x: 390, y: 298, w: 130, h: 46 },
        { id: "obs3", label: "South Pylon", x: 405, y: 444, w: 100, h: 42 },
      ],
      dynamicHazards: [
        {
          id: "h1",
          type: "drone",
          name: "EMP Drone Alpha",
          x: 340,
          y: 185,
          vx: 68,
          vy: 30,
          radius: 19,
          minX: 280,
          maxX: 665,
          minY: 95,
          maxY: 270,
        },
        {
          id: "h2",
          type: "drone",
          name: "EMP Drone Beta",
          x: 615,
          y: 465,
          vx: -64,
          vy: -34,
          radius: 19,
          minX: 280,
          maxX: 665,
          minY: 365,
          maxY: 545,
        },
        {
          id: "h3",
          type: "storm",
          name: "Peak Storm Squall",
          x: 610,
          y: 320,
          vx: 18,
          vy: 52,
          radius: 25,
          minX: 545,
          maxX: 690,
          minY: 115,
          maxY: 525,
        },
      ],
      buildings: [
        { id: "b1", type: "hospital", name: "North Medical", x: 810, y: 125, target: "A" },
        { id: "b2", type: "office", name: "Metro Tower", x: 810, y: 242, target: "A" },
        { id: "b3", type: "factory", name: "Steel Works", x: 810, y: 400, target: "B" },
        { id: "b4", type: "house", name: "South Transit", x: 810, y: 520, target: "B" },
      ],
    },
  ];

  window.PowerManager = window.PowerManager || {};
  window.PowerManager.Levels = LEVELS;
})();
