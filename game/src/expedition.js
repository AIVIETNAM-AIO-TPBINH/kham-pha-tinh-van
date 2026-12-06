// The expedition: one object holding the whole game — the star system, the ship, the
// scanner, the missions and the clock — and one step that advances all of them. The boot
// code and the screenshot staging both drive the game through this file, so a ?shot scene
// is the real game played forward, not a pose.
import { EXPEDITION_SECONDS, MAP, PALETTE, SCORE, SHIP } from './config.js';
import { createSystem } from './system.js';
import { createShip, EVENT_DOCKED, EVENT_HIT, EVENT_RESCUED } from './ship.js';
import { createScanner } from './scan.js';
import { createMissions } from './missions.js';
import { createRandom } from './random.js';

export function createExpedition(seed) {
  const random = createRandom(seed);
  const system = createSystem(random);
  const shipApi = createShip();
  const scannerApi = createScanner();
  const missionsApi = createMissions();
  const ship = shipApi.ship;
  const scanner = scannerApi.scanner;

  const expedition = {
    system, ship, scanner, missions: missionsApi,
    timeLeft: EXPEDITION_SECONDS, elapsed: 0,
    target: null, won: false, over: false, endReason: null,
    popups: [], hitFlash: 0, events: [],
  };

  function addPopup(text, x, y, color, duration = 1.6) {
    expedition.popups.push({ text, x, y, color, age: 0, duration });
    if (expedition.popups.length > 12) expedition.popups.shift();
  }

  function recordFinished(finished) {
    for (const mission of finished) {
      expedition.events.push('mission');
      addPopup(`NHIỆM VỤ XONG +${SCORE.mission}`, ship.x, ship.y - 42, PALETTE.good, 2.0);
      void mission;
    }
  }

  function reset() {
    const fresh = createSystem(createRandom(seed));
    system.planets = fresh.planets;
    system.anomalies = fresh.anomalies;
    system.asteroids = fresh.asteroids;
    system.stars = fresh.stars;
    shipApi.reset();
    scannerApi.reset();
    missionsApi.reset();
    expedition.timeLeft = EXPEDITION_SECONDS;
    expedition.elapsed = 0;
    expedition.target = null;
    expedition.won = false;
    expedition.over = false;
    expedition.endReason = null;
    expedition.popups = [];
    expedition.hitFlash = 0;
    expedition.events = [];
  }

  /** The view the renderer draws: everything on screen in one object. */
  function view() {
    return {
      ship, system, scanner, missions: missionsApi,
      timeLeft: expedition.timeLeft, time: expedition.elapsed,
      target: expedition.target, won: expedition.won, over: expedition.over,
      endReason: expedition.endReason,
      rescue: ship.fuel <= 0 && ship.docked === null ? ship.rescueTimer : 0,
      popups: expedition.popups,
      hitFlash: expedition.hitFlash,
    };
  }

  function applyMined(planet) {
    if (planet.kind === 'base') return;
    planet.surveyed = true;
    if (expedition.target === planet) expedition.target = null;
    expedition.events.push('mine');
    let finished = [];
    if (planet.kind === 'ore') {
      finished = missionsApi.addOre(planet.yieldAmount, system, scannerApi.addLog);
      scannerApi.addLog(`Khai thác ${planet.name}: +${planet.yieldAmount} quặng`);
      addPopup(`+${planet.yieldAmount} QUẶNG`, planet.x, planet.y - planet.radius - 14, PALETTE.ore);
    } else if (planet.kind === 'fuel') {
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + planet.yieldAmount);
      scannerApi.addLog(`Hút nhiên liệu ở ${planet.name}: +${planet.yieldAmount}`);
      addPopup(`+${planet.yieldAmount} NHIÊN LIỆU`, planet.x, planet.y - planet.radius - 14, PALETTE.fuel);
    } else {
      finished = missionsApi.addData(planet.yieldAmount, system, scannerApi.addLog);
      scannerApi.addLog(`Khai thác ${planet.name}: +${planet.yieldAmount} dữ liệu`);
      addPopup(`+${planet.yieldAmount} DỮ LIỆU`, planet.x, planet.y - planet.radius - 14, PALETTE.data);
    }
    recordFinished(finished);
    recordFinished(missionsApi.addSurvey(system, scannerApi.addLog));
    recordFinished(missionsApi.check(system, scannerApi.addLog));
  }

  /**
   * One fixed step. `thrust` is {x, y}; `scanPressed` starts a scan. Returns true when the
   * expedition has just ended (time out, all missions done, or the hull gave out).
   */
  function step(dt, thrust, scanPressed) {
    expedition.events.length = 0;
    if (expedition.over) return true;
    expedition.elapsed += dt;
    expedition.timeLeft = Math.max(0, expedition.timeLeft - dt);
    if (expedition.hitFlash > 0) expedition.hitFlash = Math.max(0, expedition.hitFlash - dt * 2.8);
    for (let i = expedition.popups.length - 1; i >= 0; i -= 1) {
      expedition.popups[i].age += dt;
      if (expedition.popups[i].age >= expedition.popups[i].duration) expedition.popups.splice(i, 1);
    }

    // Asteroids drift slowly across the belt.
    for (const rock of system.asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      if (rock.x < MAP.left) rock.x = MAP.right;
      if (rock.x > MAP.right) rock.x = MAP.left;
      if (rock.y < MAP.top) rock.y = MAP.bottom;
      if (rock.y > MAP.bottom) rock.y = MAP.top;
    }

    const events = shipApi.step(dt, thrust, system, applyMined);
    if (events & EVENT_DOCKED) {
      expedition.events.push('dock');
      const planet = ship.docked;
      if (planet !== null && !planet.greeted) {
        planet.greeted = true;
        scannerApi.addLog(planet.kind === 'base' ? 'Đã cập Trạm Sao Mai — đang tiếp nhiên liệu' : `Đã hạ cánh xuống ${planet.name}`);
      }
    }
    if (events & EVENT_HIT) {
      expedition.events.push('hit');
      expedition.hitFlash = 1;
      scannerApi.addLog('Va chạm! Vỏ tàu bị hư hại.');
      addPopup(`−${SHIP.asteroidDamage} VỎ TÀU`, ship.x, ship.y - 24, PALETTE.danger);
    }
    if (events & EVENT_RESCUED) {
      expedition.events.push('rescue');
      missionsApi.deduct(SHIP.rescueCost);
      scannerApi.addLog(`Tàu cứu hộ đã tới (−${SHIP.rescueCost} điểm, +${SHIP.rescueFuel} nhiên liệu)`);
      addPopup(`+${SHIP.rescueFuel} NHIÊN LIỆU`, ship.x, ship.y - 24, PALETTE.warning);
    }

    // Docked at the base: fuel and hull recover while the ship sits there.
    if (ship.docked !== null && ship.docked.kind === 'base') {
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.baseRefuelRate * dt);
      ship.hull = Math.min(SHIP.hullMax, ship.hull + SHIP.baseRepairRate * dt);
    }

    if (scanPressed && ship.fuel > 0 && scannerApi.startScan(ship, system)) {
      ship.fuel = Math.max(0, ship.fuel - SHIP.scanCost);
      expedition.events.push('scanStart');
    }
    const found = scannerApi.step(dt, ship, system);
    if (found !== null) {
      expedition.events.push('scanDone');
      if (found.kind === 'anomaly') {
        if (expedition.target === found.target) expedition.target = null;
        addPopup(`+${found.data} DỮ LIỆU`, found.target.x, found.target.y - 24, PALETTE.data);
        recordFinished(missionsApi.addData(found.data, system, scannerApi.addLog));
        recordFinished(missionsApi.addDiscovery(system, scannerApi.addLog));
      } else {
        addPopup(`+${found.data} DỮ LIỆU`, found.target.x, found.target.y - found.target.radius - 14, PALETTE.data);
        recordFinished(missionsApi.addData(found.data, system, scannerApi.addLog));
      }
      recordFinished(missionsApi.check(system, scannerApi.addLog));
    }

    if (ship.hull <= 0) {
      expedition.over = true;
      expedition.won = false;
      expedition.endReason = 'hull';
      expedition.events.push('lose');
      return true;
    }
    if (missionsApi.allDone()) {
      expedition.over = true;
      expedition.won = true;
      expedition.endReason = 'win';
      expedition.events.push('win');
      return true;
    }
    if (expedition.timeLeft <= 0) {
      expedition.over = true;
      expedition.won = false;
      expedition.endReason = 'time';
      expedition.events.push('lose');
      return true;
    }
    return false;
  }

  return { expedition, reset, step, view };
}
