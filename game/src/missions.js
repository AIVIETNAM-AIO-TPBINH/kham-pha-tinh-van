// Missions and the score. Three missions with live progress, shown in the log panel; each
// finished mission pays points at once and is written into the discovery log, so the player
// sees the next goal change as soon as one is done. The expedition is won when all three
// are finished.
import { MISSIONS, SCORE } from './config.js';

export function createMissions() {
  const missions = MISSIONS.map((mission) => ({ ...mission, done: false }));
  let score = 0;
  let surveyed = 0;
  let ore = 0;
  let data = 0;
  let discoveries = 0;

  function reset() {
    for (const mission of missions) mission.done = false;
    score = 0;
    surveyed = 0;
    ore = 0;
    data = 0;
    discoveries = 0;
  }

  function state() {
    return { missions, score, surveyed, ore, data, discoveries };
  }

  /** Progress of one mission, 0..target, for the panel's progress bars. */
  function progress(id, system) {
    if (id === 'survey') return system.planets.filter((p) => p.kind !== 'base' && p.surveyed).length;
    if (id === 'ore') return ore;
    if (id === 'scan') return system.anomalies.filter((a) => a.found).length;
    return 0;
  }

  /** Re-check every mission after something changed. Returns the ones just finished. */
  function check(system, addLog) {
    const finished = [];
    for (const mission of missions) {
      if (mission.done) continue;
      if (progress(mission.id, system) >= mission.target) {
        mission.done = true;
        score += SCORE.mission;
        finished.push(mission);
        if (addLog) addLog(`Nhiệm vụ xong: ${mission.text} +${SCORE.mission} điểm`);
      }
    }
    return finished;
  }

  function addOre(amount, system, addLog) {
    ore += amount;
    score += amount * SCORE.ore;
    return check(system, addLog);
  }

  function addData(amount, system, addLog) {
    data += amount;
    score += amount * SCORE.data;
    return check(system, addLog);
  }

  function addDiscovery(system, addLog) {
    discoveries += 1;
    score += SCORE.discovery;
    return check(system, addLog);
  }

  /** A planet was fully surveyed (mined): pays the survey bonus once per planet. */
  function addSurvey(system, addLog) {
    surveyed += 1;
    score += SCORE.survey;
    return check(system, addLog);
  }

  function allDone() {
    return missions.every((mission) => mission.done);
  }

  /** Take points away (the rescue drone's fee): never below zero. */
  function deduct(amount) {
    score = Math.max(0, score - amount);
  }

  return { state, reset, progress, check, addOre, addData, addDiscovery, addSurvey, allDone, deduct };
}
