// Scanning and the discovery log. A scan takes a moment and answers: a planet gives its
// resource readout, an anomaly gives data and a named discovery. Every answer is written
// into the log the HUD shows, newest first — the log is the expedition's memory.
import { ANOMALY_DATA, SCAN } from './config.js';
import { anomalyInRange, planetInScanRange } from './system.js';

export function createScanner() {
  const scanner = {
    active: false, progress: 0, cooldown: 0,
    target: null, targetKind: null,
    log: [],
  };

  function reset() {
    scanner.active = false;
    scanner.progress = 0;
    scanner.cooldown = 0;
    scanner.target = null;
    scanner.targetKind = null;
    scanner.log = [];
  }

  function addLog(text) {
    scanner.log.unshift(text);
    if (scanner.log.length > 6) scanner.log.length = 6;
  }

  function startScan(ship, system) {
    if (scanner.active || scanner.cooldown > 0) return false;
    const anomaly = anomalyInRange(system, ship.x, ship.y, SCAN.range);
    if (anomaly !== null) {
      scanner.active = true;
      scanner.progress = 0;
      scanner.target = anomaly;
      scanner.targetKind = 'anomaly';
      return true;
    }
    const planet = planetInScanRange(system, ship.x, ship.y, SCAN.range);
    if (planet !== null) {
      scanner.active = true;
      scanner.progress = 0;
      scanner.target = planet;
      scanner.targetKind = 'planet';
      return true;
    }
    return false;
  }

  /**
   * Advance the scan. Returns a result object when one finishes, or null. The caller applies
   * the resource gains and the score; this file only decides what was found.
   */
  function step(dt, ship, system) {
    if (scanner.cooldown > 0) scanner.cooldown = Math.max(0, scanner.cooldown - dt);
    if (!scanner.active) return null;
    if (ship.fuel <= 0) {
      scanner.active = false;
      scanner.target = null;
      return null;
    }
    scanner.progress += dt / SCAN.seconds;
    if (scanner.progress < 1) return null;
    scanner.active = false;
    scanner.progress = 0;
    scanner.cooldown = SCAN.cooldown;
    const target = scanner.target;
    scanner.target = null;
    if (target === null) return null;

    if (scanner.targetKind === 'anomaly') {
      target.found = true;
      const text = `Dị thường ${target.x.toFixed(0)}:${target.y.toFixed(0)} — tín hiệu lạ +${ANOMALY_DATA} dữ liệu`;
      addLog(text);
      return { kind: 'anomaly', target, data: ANOMALY_DATA, text };
    }
    target.scanDone = true;
    const text = `Quét ${target.name} — ${target.blurb}`;
    addLog(text);
    return { kind: 'planet', target, data: SCAN.planetData, text };
  }

  return { scanner, reset, startScan, step, addLog };
}
