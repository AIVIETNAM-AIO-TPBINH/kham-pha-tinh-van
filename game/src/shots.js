// The screenshot scenes behind ?shot=start|play|land|end. Each one plays the real expedition
// forward from a fresh world, steered by a simple autopilot, so the frame is what a real
// game looks like and the same seed always gives the same frame. The autopilot flies to the
// nearest unmined planet, scans what it passes, docks, mines, and moves on.
import { SCAN, SHIP, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 42;
const LAND_LIMIT_SECONDS = 150;
const END_LIMIT_SECONDS = 400;

function nearestGoal(expedition) {
  const { ship, system } = expedition;
  let best = null;
  let bestScore = Infinity;
  for (const planet of system.planets) {
    if (planet.kind === 'base' || planet.mined) continue;
    const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (dist < bestScore) {
      bestScore = dist;
      best = planet;
    }
  }
  for (const anomaly of system.anomalies) {
    if (anomaly.found) continue;
    const dist = Math.hypot(anomaly.x - ship.x, anomaly.y - ship.y);
    if (dist < bestScore) {
      bestScore = dist;
      best = anomaly;
    }
  }
  return best;
}

/** Thrust that steers the ship toward `goal` and slows down to dock instead of bouncing off. */
function autopilotThrust(expedition, goal) {
  const { ship, system } = expedition;
  if (ship.docked !== null) {
    // Docked: wait while mining runs (or while the base refuels and repairs); leave only
    // once there is nothing left to gain here, steering toward the goal to undock.
    const planet = ship.docked;
    const stay = planet.kind === 'base' ? (ship.fuel < 95 || ship.hull < 95) : !planet.mined;
    if (stay) return { x: 0, y: 0 };
  }
  if (goal === null) return { x: 0, y: 0 };
  const dx = goal.x - ship.x;
  const dy = goal.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return { x: 0, y: 0 };
  const want = Math.min(SHIP.maxSpeed, 15 + dist * 0.5);
  let wantVx = (dx / dist) * want;
  let wantVy = (dy / dist) * want;
  // Shy away from the nearest asteroid right ahead: a nudge sideways keeps the hull whole
  // without giving up the route.
  let nearestRock = null;
  let nearestGap = 90;
  for (const rock of system.asteroids) {
    const gap = Math.hypot(rock.x - ship.x, rock.y - ship.y) - rock.radius;
    if (gap < nearestGap) {
      nearestGap = gap;
      nearestRock = rock;
    }
  }
  if (nearestRock !== null) {
    const away = Math.hypot(nearestRock.x - ship.x, nearestRock.y - ship.y) || 1;
    const push = (90 - nearestGap) * 3.0;
    wantVx += ((ship.x - nearestRock.x) / away) * push;
    wantVy += ((ship.y - nearestRock.y) / away) * push;
  }
  const ax = wantVx - ship.vx;
  const ay = wantVy - ship.vy;
  const mag = Math.hypot(ax, ay);
  if (mag < 12) return { x: 0, y: 0 };
  return { x: ax / mag, y: ay / mag };
}

/** True when a scan can start right now (something unscanned in range, scanner idle). */
function scanWanted(expedition) {
  const { ship, system, scanner } = expedition;
  if (scanner.active || scanner.cooldown > 0 || ship.fuel <= 0) return false;
  for (const anomaly of system.anomalies) {
    if (!anomaly.found && Math.hypot(anomaly.x - ship.x, anomaly.y - ship.y) < SCAN.range) return true;
  }
  for (const planet of system.planets) {
    if (planet.scanDone || planet.kind === 'base') continue;
    if (Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius < SCAN.range) return true;
  }
  return false;
}

/**
 * Set the expedition to the named scene and return the screen to draw over it and the best
 * score to show. start: title over a few seconds of ambient drift. play: 42 s of real
 * exploring. land: flown to the nearest planet, docked and mining. end: played until the
 * expedition ends (clock, victory or hull), capped so it always finishes.
 */
export function stageShot(name, expeditionApi) {
  const { expedition, reset, step } = expeditionApi;
  reset();
  if (name !== 'play' && name !== 'land' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      step(STEP, { x: 0, y: 0 }, false);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'land') {
    for (let index = 0; index < LAND_LIMIT_SECONDS / STEP; index += 1) {
      const goal = nearestGoal(expedition);
      const ended = step(STEP, autopilotThrust(expedition, goal), scanWanted(expedition));
      if (expedition.ship.docked !== null && expedition.ship.docked.mined) break;
      if (ended) break;
    }
    return { screen: SCREEN_PLAY, best: expedition.missions.state().score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    const goal = nearestGoal(expedition);
    const ended = step(STEP, autopilotThrust(expedition, goal), scanWanted(expedition));
    if (ended) break;
  }
  const over = expedition.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: expedition.missions.state().score };
}
