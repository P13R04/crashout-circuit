/** Vérifie les droits, les données publiques et la reprise du flux de course spectateur. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import { WebSocket } from 'ws';
import type { RaceViewState } from '../../server/protocol/raceView.js';

const server = spawn(process.execPath, ['dist/server/index.js'], { env: {
  ...process.env, PORT: '0', CRASHOUT_SPECTATOR_PORT: '0', CRASHOUT_SOLO_TEST: '1', CRASHOUT_SPECTATORS: undefined, CRASHOUT_LOCAL_NETWORK: undefined,
  CRASHOUT_TLS_KEY: undefined, CRASHOUT_TLS_CERT: undefined, CRASHOUT_PUBLIC_URL: undefined,
} });
const exit = once(server, 'exit');
let output = '';
server.stdout.on('data', chunk => { output += chunk; });

async function* watch(url: URL, signal: AbortSignal, onEvent?: (name: string, data: unknown) => void): AsyncGenerator<RaceViewState> {
  const response = await fetch(url, { signal });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') ?? '', /text\/event-stream/);
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let pending = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      pending += value;
      let next: number;
      while ((next = pending.indexOf('\n\n')) >= 0) {
        const event = pending.slice(0, next);
        pending = pending.slice(next + 2);
        if (event.startsWith('event: race\ndata: ')) yield JSON.parse(event.slice(18)).state as RaceViewState;
        else {
          const parts = /^event: (\w+)\ndata: (.+)$/.exec(event);
          if (parts) onEvent?.(parts[1], JSON.parse(parts[2]));
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function rejected(url: URL): Promise<number> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url.href.replace('http:', 'ws:'), { handshakeTimeout: 1500 });
    ws.on('unexpected-response', (_request, response) => {
      resolve(response.statusCode ?? 0);
      response.destroy();
    });
    ws.on('error', reject);
    ws.on('open', () => { ws.terminate(); reject(new Error('La connexion non autorisée a abouti.')); });
  });
}

async function frame(feed: AsyncGenerator<RaceViewState>, phase: RaceViewState['phase']): Promise<RaceViewState> {
  for await (const item of { [Symbol.asyncIterator]: () => ({
    next: () => feed.next(),
  }) }) if (item.phase === phase) return item;
  throw new Error('Phase attendue : ' + phase);
}

let pilot: WebSocket | undefined;
let table: WebSocket | undefined;
const abort = new AbortController();
try {
  for (let i = 0; i < 120 && !output.includes('Spectateur:'); i++) await wait(25);
  const host = new URL(output.match(/Local:\s+(http:\/\/localhost:\d+\/\?host=[a-f0-9]+)/)![1]);
  const { room, spectators, spectatorUrls } = await (await fetch(new URL('/api/session', host))).json();
  assert.equal(spectators, true);
  const spectatorUrl = new URL(spectatorUrls.find((url: string) => url.includes('localhost')));
  assert.notEqual(spectatorUrl.port, host.port);
  const announced = output.match(/^\s*Spectateur:\s+(\S+)/gm) ?? [];
  assert.equal(announced.length, 1, 'le terminal annonce un seul lien spectateur');
  assert.ok(spectatorUrls.includes(announced[0]?.trim().split(/\s+/)[1]));
  const events = new URL('/api/spectator?room=' + room, spectatorUrl);
  const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(6000)]);
  let viewer = '', observed: unknown;
  const a = watch(events, signal, (name, data) => {
    if (name === 'viewer') viewer = data as string;
    if (name === 'emote') observed = data;
  });
  const grandPrixEvents = new URL(events);
  grandPrixEvents.searchParams.set('view', 'grand-prix');
  let grandPrixViewer = '', grandPrixEmote = false;
  const b = watch(grandPrixEvents, signal, (name, data) => {
    if (name === 'viewer') grandPrixViewer = data as string;
    if (name === 'emote') grandPrixEmote = true;
  });
  assert.equal((await fetch(spectatorUrl)).status, 200);
  const grandPrixPage = await fetch(new URL('/grand-prix', spectatorUrl));
  assert.equal(grandPrixPage.status, 200);
  const grandPrixHtml = await grandPrixPage.text();
  assert.ok(grandPrixHtml.includes('data-spectator-view="grand-prix"'));
  assert.doesNotMatch(grandPrixHtml, /id="(?:emote-dock|audience-vote|theme-select|camera-menu)"/);
  assert.equal((await fetch(new URL('/watch', host))).status, 404);
  assert.equal((await fetch(new URL('/api/admin', spectatorUrl))).status, 404);
  assert.equal((await fetch(new URL('/api/spectator?room=XXXXX', spectatorUrl))).status, 404);
  assert.equal((await fetch(events, { method: 'POST' })).status, 405);
  assert.equal(await rejected(new URL('/ws/spectator', host)), 401);
  assert.equal(await rejected(new URL('/ws/table', host)), 401);
  assert.equal(await rejected(new URL('/ws/oz', host)), 401);
  const authorized = await fetch(host, { redirect: 'manual' });
  assert.equal(authorized.status, 303);
  const cookie = authorized.headers.get('set-cookie')!.split(';')[0];
  table = new WebSocket(new URL('/ws/table', host).href.replace('http:', 'ws:'), { headers: { Cookie: cookie } });
  await once(table, 'open', { signal });
  const [interactiveFrame, grandPrixFrame] = await Promise.all([frame(a, 'LOBBY'), frame(b, 'LOBBY')]);
  assert.deepEqual([interactiveFrame.track, grandPrixFrame.track], [null, null]);
  assert.ok(!('audiencePoll' in grandPrixFrame));
  const extra = Array.from({ length: 9 }, () => watch(events, signal));
  try {
    await Promise.all(extra.map(feed => frame(feed, 'LOBBY')));
    const session = await (await fetch(new URL('/api/session', host))).json();
    assert.ok(session.viewers >= 10, 'plus de huit connexions simultanées sont acceptées');
    assert.ok(!('viewerLimit' in session));
  } finally {
    await Promise.all(extra.map(feed => feed.return(undefined)));
  }

  pilot = new WebSocket(new URL('/ws/player', host).href.replace('http:', 'ws:'));
  const send = (ws: WebSocket, msg: object) => ws.send(JSON.stringify({ ...msg, t: Date.now() }));
  const joined = once(pilot, 'joined', { signal });
  pilot.on('message', bytes => {
    if (JSON.parse(bytes.toString()).type === 'Joined') pilot?.emit('joined');
  });
  await once(pilot, 'open', { signal });
  send(pilot, { type: 'Join', room, seat: 'A-pilot' });
  await joined;
  const onEmote = (ws: WebSocket) => once(ws, 'emote', { signal });
  for (const client of [table, pilot]) {
    client.on('message', bytes => {
      const message = JSON.parse(bytes.toString());
      if (message.type === 'Emote') client.emit('emote', message);
    });
  }
  const reactions = new URL('/api/spectator/emotes?room=' + room, spectatorUrl);
  const post = (body: object) => fetch(reactions, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
  });
  assert.ok(viewer);
  assert.ok(grandPrixViewer);
  assert.equal((await post({ viewer: grandPrixViewer, emote: 'clap', target: 'A' })).status, 403);
  assert.equal((await fetch(new URL('/api/spectator/vote?room=' + room, spectatorUrl), {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ viewer: grandPrixViewer, bonus: 'boost' }), signal,
  })).status, 403);
  assert.equal((await post({ viewer: 'absent', emote: 'clap', target: 'A-pilot' })).status, 403);
  assert.equal((await post({ viewer, emote: 'unknown', target: 'A-pilot' })).status, 400);
  assert.equal((await post({ viewer, emote: 'clap', target: 'B-pilot' })).status, 400);
  const received = Promise.all([onEmote(table), onEmote(pilot)]);
  assert.equal((await post({ viewer, emote: 'clap', target: 'A-pilot' })).status, 204);
  const [[tableEmote], [pilotEmote]] = await received;
  assert.deepEqual(tableEmote, pilotEmote);
  while (!observed) assert.equal((await a.next()).done, false);
  assert.deepEqual(observed, pilotEmote);
  send(pilot, { type: 'StartSolo' });
  const [race, grandPrixRace] = await Promise.all([frame(a, 'RACE'), frame(b, 'RACE')]);
  assert.equal(grandPrixRace.theme, race.theme);
  assert.equal(grandPrixEmote, false);
  await b.return(undefined);
  assert.ok(race.track?.outerEdge.length);
  assert.equal(race.theme, 'classic');
  assert.equal(race.soloTest, true);
  for (const privateKey of ['seats', 'tangiblePlacement', 'driveMode']) assert.ok(!(privateKey in race));
  for (const privateKey of ['heldItem', 'itemArmed', 'itemArmVersion']) assert.ok(!(privateKey in race.cars.A));
  const next = await a.next();
  assert.equal(next.value?.track, null);
  send(pilot, { type: 'SetTheme', theme: 'neon' });
  assert.equal((await a.next()).value?.theme, 'classic');
  send(table, { type: 'SetTheme', theme: 'neon' });
  await a.return(undefined);
  await wait(100);
  const reconnect = watch(events, signal);
  const current = await frame(reconnect, 'RACE');
  assert.ok(current.track?.outerEdge.length);
  assert.equal(current.trackVersion, race.trackVersion);
  assert.equal(current.theme, 'neon');
  await reconnect.return(undefined);
  console.log('✓ Spectateur : page, flux en lecture seule, accès hôte, thème et piste complète après reconnexion');
} finally {
  abort.abort();
  pilot?.terminate();
  table?.terminate();
  server.kill();
  await exit;
}
