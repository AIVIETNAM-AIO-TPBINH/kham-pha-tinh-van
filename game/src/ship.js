// The ship: position, drift, fuel, hull and docking. Thrust costs fuel and builds velocity;
// letting go keeps the drift, so flying is steering momentum, not steering a cursor.
// Docking happens when the ship is slow and close to a planet: mining then runs on its own
// until the pilot thrusts away. This file knows nothing about drawing or input.
import { MAP, SHIP } from './config.js';
import { planetAt } from './system.js';

export const EVENT_MINED = 1;
export const EVENT_HIT = 2;
export const EVENT_RESCUED = 4;
export const EVENT_DOCKED = 8;
export const EVENT_UNDOCKED = 16;

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
}

export function createShip() {
  const ship = {
    x: 200, y: 392, vx: 0, vy: 0, angle: 0,
    fuel: SHIP.fuelMax, hull: SHIP.hullMax,
    docked: null, mineProgress: 0,
    invulnerable: 0, rescueTimer: 0, thrusting: false,
    trail: [],
  };

  function reset() {
    ship.x = 200;
    ship.y = 392;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = 0;
    ship.fuel = SHIP.fuelMax;
    ship.hull = SHIP.hullMax;
    ship.docked = null;
    ship.mineProgress = 0;
    ship.invulnerable = 0;
    ship.rescueTimer = 0;
    ship.thrusting = false;
    ship.trail = [];
  }

  function speed() {
    return Math.hypot(ship.vx, ship.vy);
  }

  /**
   * One fixed step. `thrust` is {x, y} in -1..1. Returns event flags: a mine finished, a
   * hit was taken, a rescue arrived, a dock or undock happened.
   */
  function step(dt, thrust, system, onMined) {
    let events = 0;
    ship.thrusting = false;
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);
    for (let i = ship.trail.length - 1; i >= 0; i -= 1) {
      ship.trail[i].life -= dt;
      if (ship.trail[i].life <= 0) ship.trail.splice(i, 1);
    }

    // Docked: mining runs by itself on resource planets; any thrust undocks the ship.
    if (ship.docked !== null) {
      const planet = ship.docked;
      if ((thrust.x !== 0 || thrust.y !== 0) && ship.fuel > 0) {
        ship.docked = null;
        ship.mineProgress = 0;
        events |= EVENT_UNDOCKED;
      } else if (planet.kind !== 'base' && !planet.mined) {
        ship.mineProgress += dt / SHIP.mineSeconds;
        if (ship.mineProgress >= 1) {
          planet.mined = true;
          ship.mineProgress = 0;
          events |= EVENT_MINED;
          if (onMined) onMined(planet);
        }
      }
      return events;
    }

    const hasFuel = ship.fuel > 0;
    if (hasFuel && (thrust.x !== 0 || thrust.y !== 0)) {
      const length = Math.hypot(thrust.x, thrust.y) || 1;
      ship.vx += (thrust.x / length) * SHIP.accel * dt;
      ship.vy += (thrust.y / length) * SHIP.accel * dt;
      ship.angle = Math.atan2(thrust.y, thrust.x);
      ship.fuel = Math.max(0, ship.fuel - SHIP.thrustDrain * dt);
      ship.thrusting = true;
      ship.trail.push({
        x: ship.x - Math.cos(ship.angle) * (SHIP.radius + 4),
        y: ship.y - Math.sin(ship.angle) * (SHIP.radius + 4),
        life: 0.32,
      });
      if (ship.trail.length > 24) ship.trail.shift();
    }

    // Drift: velocity decays slowly, so the ship glides after every burn.
    const decay = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= decay;
    ship.vy *= decay;
    clampSpeed(ship);
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;

    // The map's edges bounce the ship back gently instead of ending the flight.
    if (ship.x < MAP.left + SHIP.radius) { ship.x = MAP.left + SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > MAP.right - SHIP.radius) { ship.x = MAP.right - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < MAP.top + SHIP.radius) { ship.y = MAP.top + SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > MAP.bottom - SHIP.radius) { ship.y = MAP.bottom - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }

    // Planets: slow and close docks the ship; fast contact bounces it off.
    const planet = planetAt(system, ship.x, ship.y);
    if (planet !== null) {
      if (speed() < SHIP.dockSpeed) {
        ship.docked = planet;
        ship.mineProgress = 0;
        ship.vx = 0;
        ship.vy = 0;
        const edge = Math.atan2(ship.y - planet.y, ship.x - planet.x);
        ship.x = planet.x + Math.cos(edge) * (planet.radius + SHIP.radius + 2);
        ship.y = planet.y + Math.sin(edge) * (planet.radius + SHIP.radius + 2);
        events |= EVENT_DOCKED;
      } else {
        const edge = Math.atan2(ship.y - planet.y, ship.x - planet.x);
        ship.x = planet.x + Math.cos(edge) * (planet.radius + SHIP.radius + 2);
        ship.y = planet.y + Math.sin(edge) * (planet.radius + SHIP.radius + 2);
        const push = Math.hypot(ship.vx, ship.vy);
        ship.vx = Math.cos(edge) * Math.max(60, push * 0.55);
        ship.vy = Math.sin(edge) * Math.max(60, push * 0.55);
        if (planet.kind !== 'base' && ship.invulnerable === 0) {
          ship.hull = Math.max(0, ship.hull - SHIP.asteroidDamage);
          ship.invulnerable = SHIP.invulnerableSeconds;
          events |= EVENT_HIT;
        }
      }
    }

    // Asteroids: a hit damages the hull and knocks the ship away.
    for (const rock of system.asteroids) {
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const gap = Math.hypot(dx, dy);
      const touch = rock.radius + SHIP.radius;
      if (gap > 0 && gap < touch) {
        const push = dx / gap;
        const pushY = dy / gap;
        ship.x = rock.x + push * touch;
        ship.y = rock.y + pushY * touch;
        ship.vx = push * 140;
        ship.vy = pushY * 140;
        if (ship.invulnerable === 0) {
          ship.hull = Math.max(0, ship.hull - SHIP.asteroidDamage);
          ship.invulnerable = SHIP.invulnerableSeconds;
          events |= EVENT_HIT;
        }
      }
    }

    // Out of fuel, adrift: a rescue drone arrives after a few seconds, for a price.
    if (!hasFuel && ship.docked === null) {
      ship.rescueTimer += dt;
      if (ship.rescueTimer >= SHIP.rescueSeconds) {
        ship.rescueTimer = 0;
        ship.fuel = SHIP.rescueFuel;
        events |= EVENT_RESCUED;
      }
    } else {
      ship.rescueTimer = 0;
    }

    return events;
  }

  return { ship, reset, step, speed };
}
