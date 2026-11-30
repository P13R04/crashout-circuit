/** Réserve un lance-pierre pour une fourche de table et une prise de téléphone. */
import { insidePanel, inNeutralUi, inTangibleDepot } from '../../layout.js';
import type { PhoneSlingshotMsg, SlingAnchors, SlingshotForkMsg } from '../../protocol/hybridSlingshot.js';
import { tablePanels } from '../../tableStations.js';
import type { GameState, SeatId, Vec2 } from '../../types.js';
import type { GameRules } from '../GameRules.js';
import { armedPickup } from '../armedPickup.js';
import { forkCenter, phoneSlingPouch } from './hybridSlingGeometry.js';

const LOCK_TIMEOUT_MS = 2000;
// Le reconnaisseur accepte un regroupement réglable de 40 à 600 px autour du centre.
const MAX_FORK_SPAN = 1200;
const finitePoint = (point: Vec2 | undefined | null): point is Vec2 =>
  !!point && Number.isFinite(point.x) && Number.isFinite(point.y);

export class HybridSlingshot {
  private nextId = 0;
  private table: { client: symbol; offer: number } | null = null;
  private phone: { client: symbol; expiresAt: number } | null = null;

  constructor(private readonly rules: GameRules) {}

  /** Enregistre les deux contacts encore libres pour le bonus armé. */
  offer(client: symbol, msg: SlingshotForkMsg): void {
    this.sync();
    if (msg.anchors === null) {
      if (this.table?.client === client && this.table.offer === msg.offer && (!this.phone || msg.abort === true)) this.clear();
      return;
    }
    const state = this.rules.state, armed = armedPickup(state);
    if (this.phone || (this.table && this.table.client !== client) || !Number.isSafeInteger(msg.offer) || msg.offer < 1) return;
    if (state.phase !== 'RACE' || state.tangiblePlacement || armed?.kind !== 'slingshot'
      || armed.team !== msg.team || armed.version !== msg.version || !state.seats[`${msg.team}-copilot`].connected) return;
    if (!validAnchors(state, msg.anchors)) {
      if (this.table?.client === client) this.clear();
      return;
    }
    const current = state.hybridSlingshot;
    const id = current && this.table?.offer === msg.offer ? current.id : ++this.nextId;
    this.table = { client, offer: msg.offer };
    state.hybridSlingshot = { id, team: msg.team, version: msg.version, anchors: msg.anchors, pouch: null };
  }

  /** Fige la fourche à l'appui et n'accepte que la traction de ce téléphone jusqu'au relâchement. */
  control(client: symbol, seat: SeatId, msg: PhoneSlingshotMsg): void {
    this.sync();
    const take = this.rules.state.hybridSlingshot;
    if (!take || take.id !== msg.id || seat !== `${take.team}-copilot`) return;
    const anchor = forkCenter(take.anchors);
    if (msg.action === 'start') {
      if (this.phone) return;
      this.phone = { client, expiresAt: Date.now() + LOCK_TIMEOUT_MS };
      take.pouch = anchor;
      return;
    }
    if (this.phone?.client !== client) return;
    if (msg.action === 'cancel') { this.clear(); return; }
    if ((msg.action !== 'aim' && msg.action !== 'release') || !finitePoint(msg.drag)) return;
    const drag = { x: Math.max(-1, Math.min(1, msg.drag.x)), y: Math.max(-1, Math.min(1, msg.drag.y)) };
    const pouch = phoneSlingPouch(anchor, take.team, drag, this.rules.state.params.slingMaxPullPx);
    if (msg.action === 'aim') {
      take.pouch = pouch;
      this.phone.expiresAt = Date.now() + LOCK_TIMEOUT_MS;
      return;
    }
    this.clear();
    this.rules.onSlingshot({ type: 'Slingshot', t: Date.now(), team: take.team, anchor, pouch });
  }

  /** Abandonne la prise lorsque l'une des connexions qui la détient est remplacée ou quitte. */
  disconnect(client: symbol): void {
    if (this.table?.client === client || this.phone?.client === client) this.clear();
  }

  /** Retire une prise lors du transfert du poste à une autre connexion. */
  releaseSeat(seat: SeatId): void {
    const take = this.rules.state.hybridSlingshot;
    if (take && seat === `${take.team}-copilot`) this.clear();
  }

  /** Écarte un ancien armement, une prise interrompue ou une réservation sans retour du téléphone. */
  sync(): void {
    const state = this.rules.state, take = state.hybridSlingshot;
    if (!take) { this.table = this.phone = null; return; }
    const armed = armedPickup(state);
    if (state.phase !== 'RACE' || state.tangiblePlacement || !state.seats[`${take.team}-copilot`].connected
      || armed?.kind !== 'slingshot' || armed.team !== take.team || armed.version !== take.version
      || (this.phone && this.phone.expiresAt <= Date.now())) this.clear();
  }

  /** Efface la fourche et la poche sans consommer le bonus. */
  private clear(): void {
    delete this.rules.state.hybridSlingshot;
    this.table = this.phone = null;
  }
}

/** Valide les limites de table et exclut les commandes et la réserve. */
function validAnchors(state: GameState, anchors: SlingAnchors): boolean {
  if (!Array.isArray(anchors) || anchors.length !== 2 || !anchors.every(finitePoint)) return false;
  const [a, b] = anchors, span = Math.hypot(a.x - b.x, a.y - b.y);
  if (span <= 0 || span > MAX_FORK_SPAN) return false;
  const panels = tablePanels(state);
  return [...anchors, forkCenter(anchors)].every(p => p.x >= 0 && p.x <= state.params.logicalWidth && p.y >= 0 && p.y <= state.params.logicalHeight
    && !insidePanel(p, 0, panels) && !inTangibleDepot(p) && !inNeutralUi(p));
}
