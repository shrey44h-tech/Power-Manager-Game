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
  ];

  window.PowerManager = window.PowerManager || {};
  window.PowerManager.Levels = LEVELS;
})();
