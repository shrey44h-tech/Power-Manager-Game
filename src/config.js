(() => {
  "use strict";

  const WORLD_W = 1000;
  const WORLD_H = 640;

  const THROTTLE_STEPS = [0.5, 0.75, 1.0];
  const RELAY_SHIELD_COST = 35;
  const RELAY_SHIELD_DURATION = 14;

  const PLANT_TYPES = {
    solar: {
      id: "solar",
      name: "Solar Farm",
      emoji: "☀️",
      cost: 100,
      color: "#38bdf8",
      desc: "Clean starter output",
      levels: [
        { cap: 30, upgradeCost: 80 },
        { cap: 55, upgradeCost: 125 },
        { cap: 85, upgradeCost: null },
      ],
    },
    wind: {
      id: "wind",
      name: "Wind Turbine",
      emoji: "💨",
      cost: 150,
      color: "#34d399",
      desc: "Steady mid-tier output",
      levels: [
        { cap: 50, upgradeCost: 105 },
        { cap: 85, upgradeCost: 155 },
        { cap: 125, upgradeCost: null },
      ],
    },
    thermal: {
      id: "thermal",
      name: "Coal Station",
      emoji: "🏭",
      cost: 220,
      color: "#fb923c",
      desc: "High peak capacity",
      levels: [
        { cap: 85, upgradeCost: 140 },
        { cap: 140, upgradeCost: 205 },
        { cap: 200, upgradeCost: null },
      ],
    },
  };

  const BUILDING_TYPES = {
    house: {
      id: "house",
      name: "Homes",
      emoji: "🏠",
      demand: 12,
      income: 5,
      healthDrain: 1.3,
      color: "#60a5fa",
    },
    office: {
      id: "office",
      name: "Civic Office",
      emoji: "🏢",
      demand: 20,
      income: 7,
      healthDrain: 1.7,
      color: "#a78bfa",
    },
    hospital: {
      id: "hospital",
      name: "Medical Clinic",
      emoji: "🏥",
      demand: 25,
      income: 9,
      healthDrain: 3.4,
      color: "#f43f5e",
    },
    factory: {
      id: "factory",
      name: "Industrial Plant",
      emoji: "⚙️",
      demand: 32,
      income: 12,
      healthDrain: 2.0,
      color: "#fbbf24",
    },
  };

  // 20 Peak-Hour Phases across Level 1 (Phases 1-10) and Level 2 (Phases 11-20)
  const PHASES = [
    { phase: 1, levelId: 1, clock: "08:00 AM", title: "Step 1: Morning Warmup", demandMult: 0.8, holdSeconds: 5, hazardMult: 1.0 },
    { phase: 2, levelId: 1, clock: "09:00 AM", title: "Step 2: Obstacle Bypass", demandMult: 0.85, holdSeconds: 5, hazardMult: 1.0 },
    { phase: 3, levelId: 1, clock: "10:00 AM", title: "Office Lights On", demandMult: 0.9, holdSeconds: 5, hazardMult: 1.0 },
    { phase: 4, levelId: 1, clock: "11:00 AM", title: "Clinic Priority Load", demandMult: 0.95, holdSeconds: 5, hazardMult: 1.0 },
    { phase: 5, levelId: 1, clock: "12:00 PM", title: "Noon Demand Rise", demandMult: 1.0, holdSeconds: 5, hazardMult: 1.0 },
    { phase: 6, levelId: 1, clock: "01:00 PM", title: "Midday Cooling Surge", demandMult: 1.08, holdSeconds: 5, hazardMult: 1.0 },
    { phase: 7, levelId: 1, clock: "02:00 PM", title: "Corridor Load Balance", demandMult: 1.15, holdSeconds: 5, hazardMult: 1.0 },
    { phase: 8, levelId: 1, clock: "03:00 PM", title: "Afternoon Peak Climb", demandMult: 1.22, holdSeconds: 5, hazardMult: 1.0 },
    { phase: 9, levelId: 1, clock: "04:00 PM", title: "Evening Rush Prep", demandMult: 1.3, holdSeconds: 5, hazardMult: 1.0 },
    { phase: 10, levelId: 1, clock: "05:00 PM", title: "Level 1 Peak Finale", demandMult: 1.38, holdSeconds: 5, hazardMult: 1.0 },

    { phase: 11, levelId: 2, clock: "05:30 PM", title: "Dual Targets Online", demandMult: 0.9, holdSeconds: 5.5, hazardMult: 0.9 },
    { phase: 12, levelId: 2, clock: "06:00 PM", title: "Storm Front Entry", demandMult: 0.95, holdSeconds: 5.5, hazardMult: 1.0 },
    { phase: 13, levelId: 2, clock: "06:30 PM", title: "Precision Balance Check", demandMult: 1.0, holdSeconds: 5.5, hazardMult: 1.05 },
    { phase: 14, levelId: 2, clock: "07:00 PM", title: "EMP Drone Patrol", demandMult: 1.05, holdSeconds: 5.5, hazardMult: 1.12 },
    { phase: 15, levelId: 2, clock: "07:30 PM", title: "Evening Commute Peak", demandMult: 1.12, holdSeconds: 5.5, hazardMult: 1.18 },
    { phase: 16, levelId: 2, clock: "08:00 PM", title: "Dual Peak Sync", demandMult: 1.18, holdSeconds: 5.5, hazardMult: 1.24 },
    { phase: 17, levelId: 2, clock: "08:30 PM", title: "High-Voltage Squall", demandMult: 1.25, holdSeconds: 5.5, hazardMult: 1.3 },
    { phase: 18, levelId: 2, clock: "09:00 PM", title: "Critical Twin Load", demandMult: 1.32, holdSeconds: 5.5, hazardMult: 1.36 },
    { phase: 19, levelId: 2, clock: "09:30 PM", title: "Surge Precision Test", demandMult: 1.38, holdSeconds: 5.5, hazardMult: 1.42 },
    { phase: 20, levelId: 2, clock: "10:00 PM", title: "Final Peak Mastery", demandMult: 1.45, holdSeconds: 6, hazardMult: 1.5 },
  ];

  window.PowerManager = window.PowerManager || {};
  window.PowerManager.Config = {
    WORLD_W,
    WORLD_H,
    THROTTLE_STEPS,
    RELAY_SHIELD_COST,
    RELAY_SHIELD_DURATION,
    PLANT_TYPES,
    BUILDING_TYPES,
    PHASES,
  };
})();
