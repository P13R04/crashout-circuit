/** Vérifie le signal de réparation du moteur jusqu'à la lecture simulée du téléphone. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import { RepairAlert } from '../../client-phone/copilot/RepairAlert.js';
import { PhoneSession } from '../../client-shared/playerSession.js';
import { createInitialState, GameRules } from '../../server/rules/GameRules.js';
import { generatePreset } from '../../server/track/MapGenerator.js';

class Element extends EventTarget {
  readonly children: Element[] = [];
  hidden = false;
  textContent = '';
  append(...children: Element[]): void { this.children.push(...children); }
  setAttribute(): void {}
}

class Socket extends EventTarget {
  static OPEN = 1;
  readyState = 1;
  constructor() {
    super();
    socket = this;
    queueMicrotask(() => this.dispatchEvent(new Event('open')));
  }
  send(): void {}
  close(): void { this.dispatchEvent(new Event('close')); }
  receive(message: unknown): void { this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(message) })); }
}

let played = 0, loaded = 0, allowAudio = false;
class Context {
  state = 'suspended';
  destination = {};
  async resume(): Promise<void> {
    if (!allowAudio) throw new Error('Audio bloqué');
    this.state = 'running';
  }
  async decodeAudioData(): Promise<object> { return {}; }
  createBufferSource() { return { connect() {}, start() { played++; } }; }
}

let socket: Socket;
const page = { hidden: false, createElement: () => new Element() };
const window = new EventTarget();
const storage = new Map<string, string>();
Object.assign(globalThis, {
  document: page, window, WebSocket: Socket, AudioContext: Context,
  location: new URL('http://localhost/play?room=ABCDE&seat=A-copilot'),
  history: { replaceState() {} },
  sessionStorage: { getItem: (key: string) => storage.get(key), setItem: (k: string,v: string) => storage.set(k,v) },
  fetch: async (url: string | URL) => {
    if (String(url) === '/api/session') return new Response(JSON.stringify({ room: 'ABCDE' }));
    loaded++;
    return new Response(new ArrayBuffer(1));
  },
});
const session = new PhoneSession(() => alert.update(), 'A-copilot');
const alert = new RepairAlert(session);
session.onFeedback = msg => alert.onFeedback(msg);
const [button, status] = (alert.root as unknown as Element).children;
const state = createInitialState();
state.phase = 'RACE';
state.track = generatePreset();
let time = Date.now();
const rules = new GameRules(state, {
  feedback: (kind, x, y, team) => socket.receive({ type: 'Feedback', kind, team, x, y, t: ++time }),
  transition() {}, broadcastFull() {},
});

/** Publie la place et le snapshot comme le serveur après la connexion. */
async function join(seat = 'A-copilot'): Promise<Socket> {
  await session.open('ABCDE');
  socket.receive({ type: 'Joined', seat, token: 'repair-test' });
  socket.receive({ type: 'State', t: ++time, state });
  return socket;
}

/** Simule une nouvelle voiture disponible après réparation. */
function repair(): void {
  state.cars.A.disabled = false;
  state.cars.A.hp = 100;
}

try {
  const first = await join();
  assert.equal(alert.root.hidden, false);
  button.dispatchEvent(new Event('click'));
  await settle();
  assert.match(status.textContent, /indisponible/);
  allowAudio = true;
  window.dispatchEvent(new Event('pointerup'));
  await settle();
  assert.equal(played, 0, 'le premier appui prépare le son');
  button.dispatchEvent(new Event('click'));
  await settle();
  assert.equal(played, 1);
  assert.equal(loaded, 1);

  rules.damage(state.cars.A, 100, ++time);
  rules.damage(state.cars.A, 100, ++time);
  assert.equal(played, 2, 'une destruction déclenche un seul son');
  first.receive({ type: 'Feedback', kind: 'carDisabled', team: 'A', t: time - 1 });
  assert.equal(played, 2, 'un doublon du signal reste silencieux');
  const resumed = await join();
  assert.equal(played, 2, 'un snapshot après reconnexion ne rejoue pas le son');
  rules.fallOffTrack('B', ++time);
  assert.equal(played, 2, 'la voiture adversaire est ignorée');

  repair();
  state.testMode.invincible = true;
  rules.fallOffTrack('A', ++time);
  assert.equal(played, 2, 'un retour automatique reste silencieux');
  state.testMode.invincible = false;
  rules.fallOffTrack('A', ++time);
  assert.equal(played, 3, 'une chute qui immobilise déclenche un nouveau son');

  repair();
  page.hidden = true;
  rules.damage(state.cars.A, 100, ++time);
  page.hidden = false;
  resumed.receive({ type: 'State', t: ++time, state });
  assert.equal(played, 3, 'le retour au premier plan ne rejoue pas le son');

  await join('A-pilot');
  assert.equal(alert.root.hidden, true);
  repair();
  rules.damage(state.cars.A, 100, ++time);
  assert.equal(played, 3, 'le téléphone du pilote reste silencieux');

  const [source] = JSON.parse(readFileSync(new URL('../../client-phone/audio/sources.json', import.meta.url), 'utf8'));
  const bytes = readFileSync(new URL(source.file, new URL('../../client-phone/audio/', import.meta.url)));
  assert.equal(bytes.length, source.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), source.sha256);
} finally { session.suspend(); }
console.log('✓ Alerte réparation : destruction, chute, équipe, lecture unique et reconnexion');
