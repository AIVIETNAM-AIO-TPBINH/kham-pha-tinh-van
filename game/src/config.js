// All tuning numbers and the fixed layout of the star system for KHÁM PHÁ TINH VÂN.
// One place holds every number a designer would change: field size, ship physics, fuel,
// hull, planets, anomalies, asteroids, missions and the expedition clock.
export const FIELD = { width: 1280, height: 720 };

// The map is the whole field: the top bar is the HUD, the right strip is the log panel.
export const HUD = { height: 64 };
export const LOG_PANEL = { x: 1000, width: 280 };
export const MAP = { left: 16, top: 76, right: 992, bottom: 708 };

export const STEP = 1 / 60;
export const EXPEDITION_SECONDS = 360;
export const BEST_KEY = 'tinhVanBestScoreV1';

export const SHIP = {
  radius: 11,
  accel: 300,
  maxSpeed: 250,
  drag: 0.4,
  fuelMax: 100,
  thrustDrain: 5.5,
  scanCost: 2,
  hullMax: 100,
  asteroidDamage: 12,
  invulnerableSeconds: 2.0,
  dockDistance: 26,
  dockSpeed: 55,
  mineSeconds: 2.5,
  rescueSeconds: 3,
  rescueFuel: 50,
  rescueCost: 100,
  baseRefuelRate: 25,
  baseRepairRate: 10,
  planetTouchMargin: 10,
};

export const SCAN = { range: 170, seconds: 1.2, cooldown: 1.0, planetData: 6 };

// Planets are fixed on the map so every screenshot reads as one star chart. Each one has a
// job: the base refuels and repairs, the gas giant gives fuel, the others give ore or data.
export const PLANETS = [
  { id: 'base', name: 'TRẠM SAO MAI', short: 'SAO MAI', kind: 'base', x: 120, y: 392, radius: 34, colors: ['#ffd166', '#f4a261'], resource: 'fuel', yieldAmount: 0, blurb: 'Trạm nhà — tiếp nhiên liệu, sửa tàu' },
  { id: 'hoa', name: 'HỎA TINH', short: 'HỎA', kind: 'ore', x: 330, y: 190, radius: 40, colors: ['#ff6b35', '#c1121f'], resource: 'ore', yieldAmount: 22, blurb: 'Quặng đỏ — giàu kim loại' },
  { id: 'bang', name: 'BĂNG TINH', short: 'BĂNG', kind: 'data', x: 560, y: 130, radius: 34, colors: ['#a8dadc', '#457b9d'], resource: 'data', yieldAmount: 14, blurb: 'Băng cổ — dữ liệu khí hậu' },
  { id: 'khi', name: 'KHÍ TINH', short: 'KHÍ', kind: 'fuel', x: 760, y: 230, radius: 52, colors: ['#e9c46a', '#bc6c25'], resource: 'fuel', yieldAmount: 45, blurb: 'Khí khổng lồ — hút nhiên liệu' },
  { id: 'luc', name: 'LỤC TINH', short: 'LỤC', kind: 'data', x: 880, y: 470, radius: 38, colors: ['#80b918', '#2d6a4f'], resource: 'data', yieldAmount: 16, blurb: 'Rừng sinh học — dấu hiệu sự sống' },
  { id: 'nham', name: 'NHAM TINH', short: 'NHAM', kind: 'ore', x: 470, y: 560, radius: 44, colors: ['#adb5bd', '#6c757d'], resource: 'ore', yieldAmount: 26, blurb: 'Đá núi lửa — quặng nặng' },
  { id: 'xa', name: 'VIỄN TINH', short: 'VIỄN', kind: 'ore', x: 890, y: 620, radius: 30, colors: ['#b5179e', '#7209b7'], resource: 'ore', yieldAmount: 30, blurb: 'Hành tinh xa nhất — quặng hiếm' },
];

export const ANOMALY_COUNT = 6;
export const ANOMALY_DATA = 10;
export const ASTEROID_COUNT = 26;

export const SCORE = { ore: 10, data: 15, discovery: 50, mission: 100, survey: 40 };

// Three missions, shown in the log panel with live progress. Finishing all three ends the
// expedition in victory at once; the clock ending ends it with whatever was gathered.
export const MISSIONS = [
  { id: 'survey', text: 'Khảo sát 4 hành tinh', target: 4 },
  { id: 'ore', text: 'Thu thập 60 quặng', target: 60 },
  { id: 'scan', text: 'Quét 6 dị thường', target: 6 },
];

export const PALETTE = {
  backdrop: '#050914',
  space: '#0a1230',
  grid: 'rgba(120, 160, 255, 0.08)',
  star: '#ffffff',
  text: '#eaf2ff',
  muted: '#9db4dd',
  dim: '#5d7396',
  gold: '#ffd166',
  fuel: '#ffb703',
  ore: '#ff8fa3',
  data: '#7bdff2',
  hull: '#ef476f',
  panel: 'rgba(10, 18, 48, 0.88)',
  panelEdge: '#2a3f6e',
  good: '#80ed99',
  danger: '#ff5964',
  warning: '#ffb703',
  ship: '#f8f9fa',
  flame: '#ff9f1c',
  route: 'rgba(255, 209, 102, 0.75)',
  scanRing: 'rgba(123, 223, 242, 0.9)',
  nebulaA: 'rgba(114, 9, 183, 0.16)',
  nebulaB: 'rgba(67, 97, 238, 0.14)',
  nebulaC: 'rgba(247, 37, 133, 0.09)',
};

export const FONT = "system-ui, 'Segoe UI', sans-serif";
