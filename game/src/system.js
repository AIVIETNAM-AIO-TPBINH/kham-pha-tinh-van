// The star system itself: planets from the config, scattered anomalies worth scanning, a
// drifting asteroid belt, and the background stars. Everything is placed from the seeded
// random generator, so one seed always builds one system. No drawing and no browser here.
import { ANOMALY_COUNT, ASTEROID_COUNT, MAP, PLANETS, SHIP } from './config.js';

function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function clearOfPlanets(x, y, margin) {
  for (const planet of PLANETS) {
    if (distance(x, y, planet.x, planet.y) < planet.radius + margin) return false;
  }
  return true;
}

export function createSystem(random) {
  const planets = PLANETS.map((planet) => ({
    ...planet,
    surveyed: false,
    mined: false,
    scanDone: false,
    greeted: false,
  }));

  // Anomalies hide between the planets: each one is a discovery worth data points.
  const anomalies = [];
  let guard = 0;
  while (anomalies.length < ANOMALY_COUNT && guard < 400) {
    guard += 1;
    const x = MAP.left + 40 + random() * (MAP.right - MAP.left - 80);
    const y = MAP.top + 40 + random() * (MAP.bottom - MAP.top - 80);
    if (!clearOfPlanets(x, y, 70)) continue;
    let far = true;
    for (const other of anomalies) {
      if (distance(x, y, other.x, other.y) < 110) far = false;
    }
    if (!far) continue;
    anomalies.push({ x, y, radius: 12, found: false, pulse: random() * Math.PI * 2 });
  }
  // Fallback with relaxed spacing so every seed guarantees ANOMALY_COUNT anomalies.
  let fallbackGuard = 0;
  while (anomalies.length < ANOMALY_COUNT && fallbackGuard < 400) {
    fallbackGuard += 1;
    const x = MAP.left + 40 + random() * (MAP.right - MAP.left - 80);
    const y = MAP.top + 40 + random() * (MAP.bottom - MAP.top - 80);
    if (!clearOfPlanets(x, y, 40)) continue;
    let far = true;
    for (const other of anomalies) {
      if (distance(x, y, other.x, other.y) < 70) far = false;
    }
    if (!far) continue;
    anomalies.push({ x, y, radius: 12, found: false, pulse: random() * Math.PI * 2 });
  }

  // The asteroid belt arcs across the middle of the map: a hazard between the inner planets
  // and the rich outer ones, so the route outward is a real decision.
  const asteroids = [];
  for (let index = 0; index < ASTEROID_COUNT; index += 1) {
    const t = (index / ASTEROID_COUNT) * Math.PI * 2 + random() * 0.2;
    const radius = 215 + random() * 60;
    const x = 520 + Math.cos(t) * radius;
    const y = 392 + Math.sin(t) * radius * 0.62;
    if (x < MAP.left + 20 || x > MAP.right - 20 || y < MAP.top + 20 || y > MAP.bottom - 20) continue;
    if (!clearOfPlanets(x, y, 26)) continue;
    asteroids.push({
      x, y,
      radius: 7 + random() * 8,
      vx: (random() - 0.5) * 14,
      vy: (random() - 0.5) * 10,
      spin: (random() - 0.5) * 1.6,
      angle: random() * Math.PI * 2,
    });
  }

  // Background stars: fixed points with a brightness, drawn every frame.
  const stars = [];
  for (let index = 0; index < 150; index += 1) {
    stars.push({
      x: random() * 1280,
      y: random() * 720,
      size: random() < 0.85 ? 1 : 2,
      bright: 0.35 + random() * 0.65,
      tint: index % 4,
    });
  }

  return { planets, anomalies, asteroids, stars };
}

/** The nearest planet whose edge the ship is touching, or null. */
export function planetAt(system, x, y) {
  for (const planet of system.planets) {
    if (distance(x, y, planet.x, planet.y) < planet.radius + SHIP.planetTouchMargin) return planet;
  }
  return null;
}

/** The nearest unscanned anomaly inside scan range, or null. */
export function anomalyInRange(system, x, y, range) {
  let best = null;
  let bestDistance = range;
  for (const anomaly of system.anomalies) {
    if (anomaly.found) continue;
    const d = distance(x, y, anomaly.x, anomaly.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = anomaly;
    }
  }
  return best;
}

/** The nearest planet that can still be scanned, inside scan range, or null. */
export function planetInScanRange(system, x, y, range) {
  let best = null;
  let bestDistance = range;
  for (const planet of system.planets) {
    if (planet.scanDone || planet.kind === 'base') continue;
    const d = distance(x, y, planet.x, planet.y) - planet.radius;
    if (d < bestDistance) {
      bestDistance = d;
      best = planet;
    }
  }
  return best;
}
