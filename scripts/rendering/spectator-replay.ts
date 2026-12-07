/** Vérifie la lecture historique et la priorité des nouveaux incidents. */
import assert from 'node:assert/strict';
import { IncidentDirector } from '../../client-spectator/camera/IncidentDirector.js';
import { ShotTransition } from '../../client-spectator/camera/ShotTransition.js';
import { createInitialState } from '../../server/rules/GameRules.js';
import { generatePreset } from '../../server/track/MapGenerator.js';
import type { RaceIncident } from '../../server/protocol/raceView.js';

const director = new IncidentDirector();
const game = createInitialState();
game.track = generatePreset();
game.phase = 'RACE';
const reference = game.track.centerline[0];
const wall: RaceIncident = { t: 2000, team: 'A', kind: 'wall', x: reference.x, y: reference.y };
const fall: RaceIncident = { ...wall, t: 3550, team: 'B', kind: 'fall' };

function record(t: number): void {
  const state = { ...game, cars: {
    A: { ...game.cars.A, pos: { x: reference.x + t / 50, y: reference.y } },
    B: { ...game.cars.B, pos: { x: reference.x, y: reference.y + t / 50 } },
  } };
  director.record(state, t);
}

for (let t = 0; t < wall.t; t += 50) record(t);
director.incident(wall, game);
assert.equal(director.view(game, game.cars, wall.t, wall.t)?.angle, 0);
for (let t = wall.t + 50; t < fall.t; t += 50) {
  record(t);
  director.view(game, game.cars, t, t);
}
const interrupted = director.view(game, game.cars, fall.t, fall.t)!;
assert.equal(interrupted.angle, 1);
assert.ok(interrupted.now < wall.t);
assert.notDeepEqual(interrupted.poses.A.pos, game.cars.A.pos);
assert.equal(director.view(game, game.cars, fall.t + 50, fall.t + 50, true)?.now, interrupted.now);

director.incident(fall, game);
const latest = director.view(game, game.cars, fall.t, fall.t)!;
assert.equal(latest.incident, fall);
assert.equal(latest.angle, 0);
assert.deepEqual(latest.shot.target, [game.cars.B.pos.x, 7, game.cars.B.pos.y]);

const stages: string[] = [];
let resumed = false;
for (let t = fall.t + 50; t < 24000; t += 50) {
  record(t);
  const frame = director.view(game, game.cars, t, t);
  if (!frame) break;
  const stage = frame.incident.kind + ':' + frame.angle;
  if (stages.at(-1) !== stage) stages.push(stage);
  if (frame.incident === wall && !resumed) {
    assert.equal(frame.now, interrupted.now);
    resumed = true;
  }
}
assert.deepEqual(stages, ['fall:0', 'fall:1', 'fall:2', 'wall:1', 'wall:2']);
assert.equal(director.view(game, game.cars, 24000, 24000), null);

game.phase = 'READY';
director.record(game, 24100);
assert.equal(director.view(game, game.cars, 24100, 24100), null);

const transition = new ShotTransition();
const cyan = { key: 'A', incident: false };
const rose = { key: 'B', incident: false };
const crash = { key: 'crash', incident: true };
const replay = { key: 'replay', incident: true };
assert.deepEqual(transition.frame(cyan, 0, false), { hold: false, opacity: 0 });
assert.deepEqual(transition.frame(rose, 100, false), { hold: true, opacity: 0 });
assert.equal(transition.frame(rose, 199, false).hold, true);
assert.deepEqual(transition.frame(rose, 200, false), { hold: false, opacity: .45 });
assert.deepEqual(transition.frame(rose, 300, false), { hold: false, opacity: 0 });
assert.deepEqual(transition.frame(crash, 400, false), { hold: true, opacity: 0 });
assert.equal(transition.frame(replay, 899, false).hold, true);
assert.deepEqual(transition.frame(replay, 900, false), { hold: false, opacity: 1 });
assert.deepEqual(transition.frame(replay, 1400, false), { hold: false, opacity: 0 });
assert.equal(transition.frame(cyan, 1500, false).hold, true);
assert.deepEqual(transition.frame(cyan, 1750, true), { hold: false, opacity: 0 });

console.log('Réalisation spectateur : direct, deux angles historiques et reprise après interruption.');
