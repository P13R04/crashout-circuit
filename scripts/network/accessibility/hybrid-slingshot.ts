/** Rejoue les contacts table et téléphone via le protocole du lance-pierre. */
import assert from 'node:assert/strict';
import { SlingshotPull } from '../../../client-phone/copilot/SlingshotPull.js';
import type { PhoneSession } from '../../../client-phone/session.js';
import { slingshotShot } from '../../../server/geometry.js';
import { forkCenter, phoneSlingPouch } from '../../../server/rules/gameplay/hybridSlingGeometry.js';
import type { SlingAnchors } from '../../../server/protocol/hybridSlingshot.js';
import type { SeatId, Team, Vec2 } from '../../../server/types.js';
import { socketFixture, until } from '../socketFixture.js';

class Surface extends EventTarget {
  readonly children: Surface[] = [];
  style = {};
  value = 0;
  private capture?: number;
  constructor(readonly width = 200, readonly height = 200) { super(); }
  append(...children: Surface[]): void { this.children.push(...children); }
  setAttribute(): void {}
  getContext(): null { return null; }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.width, height: this.height }; }
  setPointerCapture(id: number): void { this.capture = id; }
  hasPointerCapture(id: number): boolean { return this.capture === id; }
  releasePointerCapture(): void { this.capture = undefined; }
  touch(type: string, pointerId: number, clientX: number, clientY: number): void {
    this.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), {
      pointerId, clientX, clientY, pointerType: 'touch', button: 0, width: 1, height: 1,
    }));
  }
}

Object.assign(globalThis, { document: { getElementById: () => null, createElement: () => new Surface() } });
const { GestureRecognizer } = await import('../../../client-table/gesture/GestureRecognizer.js');
const { createView } = await import('../../../client-table/view.js');

const fixture = await socketFixture();
const { game, client } = fixture, state = game.getState();
type Client = Awaited<ReturnType<typeof client>>;
const anchors: SlingAnchors = [{ x: 840, y: 540 }, { x: 960, y: 540 }];
const anchor = forkCenter(anchors);
const cast = { type: 'Slingshot', team: 'B', anchor, pouch: { x: anchor.x, y: 730 } };

/** Prend une vraie place avant d'envoyer des commandes réservées. */
async function join(player: Client, seat: SeatId): Promise<void> {
  player.send({ type: 'Join', seat });
  await player.receive('Joined');
}

/** Armer un nouveau ramassage depuis la commande POWER du copilote. */
async function arm(player: Client, team: Team): Promise<void> {
  state.cars[team].heldItem = 'slingshot';
  player.send({ type: 'Power' });
  await player.flush();
  assert.equal(state.cars[team].itemArmed, true);
}

/** Rejoue le canvas de la vraie table avec les confirmations serveur. */
function tableRig(table: Client) {
  const surface = new Surface(1920, 1080), view = createView(() => Date.now());
  const gestures = new GestureRecognizer(surface as unknown as HTMLCanvasElement, view, table.send);
  const apply = () => { view.state = structuredClone(state); gestures.syncState(); };
  apply();
  const place = () => anchors.forEach((point, index) => surface.touch('pointerdown', index + 1, point.x, point.y));
  const lift = () => anchors.forEach((point, index) => surface.touch('pointerup', index + 1, point.x, point.y));
  return { surface, apply, place, lift };
}

/** Pose la fourche puis vérifie que le tir physique garde sa priorité avant l'appui mobile. */
async function checkPhysicalFirst(table: Client, copilot: Client): Promise<void> {
  await arm(copilot, 'B');
  const rig = tableRig(table);
  rig.place();
  await table.flush();
  const take = state.hybridSlingshot!;
  assert.deepEqual(take.anchors, anchors);
  assert.equal(state.stones.length, 0);
  rig.surface.touch('pointerdown', 3, anchor.x, 600);
  rig.surface.touch('pointermove', 3, anchor.x, 730);
  rig.surface.touch('pointerup', 3, anchor.x, 730);
  await table.flush();
  copilot.send({ type: 'PhoneSlingshot', id: take.id, action: 'start' });
  await copilot.flush();
  assert.equal(state.stones.length, 1);
  assert.equal(state.hybridSlingshot, undefined);
  rig.lift();
}

/** Rejoue une traction du téléphone avec retrait de la fourche et tentative de tir concurrente sur table. */
async function checkHybrid(table: Client, copilot: Client, pilot: Client, opponent: Client): Promise<void> {
  await arm(copilot, 'B');
  const rig = tableRig(table);
  rig.place();
  await table.flush();
  const take = state.hybridSlingshot!;
  for (const player of [pilot, opponent]) {
    player.send({ type: 'PhoneSlingshot', id: take.id, action: 'start' });
    await player.flush();
    assert.equal(state.hybridSlingshot?.pouch, null);
  }
  const pull = new SlingshotPull({ state, send: copilot.send } as unknown as PhoneSession);
  const pad = (pull.root as unknown as Surface).children[1];
  try {
    pull.update(true, structuredClone(take));
    const since = copilot.messages.length;
    pad.touch('pointerdown', 7, 100, 100);
    const snapshot = await copilot.receive('State', since);
    assert.deepEqual(snapshot.state.hybridSlingshot?.pouch, anchor);
    pull.update(true, snapshot.state.hybridSlingshot);
    rig.apply();
    rig.lift();
    table.send(cast);
    await table.flush();
    assert.equal(state.stones.length, 1);
    assert.deepEqual(state.hybridSlingshot?.anchors, anchors);
    pad.touch('pointermove', 7, 50, 150);
    const expected = phoneSlingPouch(anchor, 'B', { x: -.5, y: .5 }, state.params.slingMaxPullPx);
    const moved = await until(() => state.hybridSlingshot?.pouch && state.hybridSlingshot.pouch.x !== anchor.x
      ? state.hybridSlingshot.pouch : undefined, 'Traction du téléphone non reçue');
    assert.deepEqual(moved, expected);
    assert.ok((pull.root as unknown as Surface).children[2].value > 0);
    pad.touch('pointerup', 7, 50, 150);
    await copilot.flush();
    assert.equal(state.stones.length, 2);
    assert.deepEqual(state.stones[1].target, slingshotShot(anchor, expected, state.params).target);
    copilot.send({ type: 'PhoneSlingshot', id: take.id, action: 'release', drag: { x: 0, y: 1 } });
    await copilot.flush();
    assert.equal(state.stones.length, 2);
  } finally { pull.cancel(); }
}

/** Vérifie les prises annulées, l'armement conservé et le rejet d'un relâchement périmé. */
async function checkInterrupted(table: Client, copilot: Client): Promise<void> {
  await arm(copilot, 'B');
  const version = state.cars.B.itemArmVersion;
  const offer = async (local: number, points: SlingAnchors | null) => {
    table.send({ type: 'SlingshotFork', offer: local, version, team: 'B', anchors: points });
    await table.flush();
  };
  await offer(1, [{ x: -1, y: 500 }, anchors[1]]);
  assert.equal(state.hybridSlingshot, undefined);
  await offer(1, anchors);
  const withdrawn = state.hybridSlingshot!.id;
  await offer(1, null);
  copilot.send({ type: 'PhoneSlingshot', id: withdrawn, action: 'start' });
  await copilot.flush();
  assert.equal(state.hybridSlingshot, undefined);

  const start = async (local: number) => {
    await offer(local, anchors);
    const take = state.hybridSlingshot!;
    copilot.send({ type: 'PhoneSlingshot', id: take.id, action: 'start' });
    await copilot.flush();
    assert.ok(state.hybridSlingshot?.pouch);
    return take.id;
  };
  const short = await start(2);
  copilot.send({ type: 'PhoneSlingshot', id: short, action: 'release', drag: { x: 0, y: 0 } });
  await copilot.flush();
  assert.equal(state.hybridSlingshot, undefined);
  await offer(3, anchors);
  await cancelPhoneContact(copilot);
  assert.equal(state.hybridSlingshot, undefined);
  const paused = await start(4);
  table.send({ type: 'Pause' });
  await table.flush();
  assert.equal(state.hybridSlingshot, undefined);
  table.send({ type: 'Pause' });
  await table.flush();
  copilot.send({ type: 'PhoneSlingshot', id: paused, action: 'release', drag: { x: 0, y: 1 } });
  await copilot.flush();
  assert.equal(state.stones.length, 2);
  assert.equal(state.cars.B.itemArmed, true);
  await start(5);
  copilot.ws.terminate();
  await until(() => !state.seats['B-copilot'].connected ? true : undefined, 'Le téléphone est resté connecté');
  assert.equal(state.hybridSlingshot, undefined);
  assert.equal(state.cars.B.itemArmed, true);
}

/** Rejoue l'interruption du doigt après l'affichage de l'aperçu. */
async function cancelPhoneContact(copilot: Client): Promise<void> {
  const pull = new SlingshotPull({ state, send: copilot.send } as unknown as PhoneSession);
  const pad = (pull.root as unknown as Surface).children[1];
  try {
    pull.update(true, structuredClone(state.hybridSlingshot));
    const since = copilot.messages.length;
    pad.touch('pointerdown', 8, 100, 100);
    const snapshot = await copilot.receive('State', since);
    assert.ok(snapshot.state.hybridSlingshot?.pouch);
    pull.update(true, snapshot.state.hybridSlingshot);
    pad.touch('pointermove', 8, 180, 150);
    pad.touch('pointercancel', 8, 180, 150);
    pad.touch('pointerup', 8, 180, 150);
    await copilot.flush();
  } finally { pull.cancel(); }
}

try {
  game.physics.stop();
  const [table, copilot, pilot, opponent] = await Promise.all([client('table'), client('player'), client('player'), client('player')]);
  await join(copilot, 'B-copilot');
  await join(pilot, 'B-pilot');
  await join(opponent, 'A-copilot');
  game.rules.startRace(undefined, false);
  await checkPhysicalFirst(table, copilot);
  await checkHybrid(table, copilot, pilot, opponent);
  await checkInterrupted(table, copilot);
  const drag: Vec2 = { x: 0, y: 1 };
  assert.ok(phoneSlingPouch(anchor, 'A', drag, 200).y < anchor.y);
  assert.ok(phoneSlingPouch(anchor, 'B', drag, 200).y > anchor.y);
} finally { await fixture.close(); }

console.log('✓ Lance-pierre hybride : table et téléphone, droits, tir unique, pause et déconnexion');
process.exit(0); // Le canvas de test laisse les minuteurs de pilotage de la table actifs.
