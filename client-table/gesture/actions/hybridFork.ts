/** Publie les deux appuis disponibles pour le lance-pierre du téléphone. */
import type { SlingAnchors } from '../../../server/protocol/hybridSlingshot.js';
import type { GestureRecognizer } from '../GestureRecognizer.js';
import type { Contact } from '../gestureTypes.js';
import { tuning } from '../gestureTuning.js';

type Pair = [Contact, Contact];
type Offer = { id: number; version: number; pair: Pair; points: SlingAnchors; locked: boolean };

export class HybridFork {
  private sequence = 0;
  private offered: Offer | null = null;

  /** Renouvelle la fourche tant que les doigts qui la composent restent disponibles. */
  sync(gestures: GestureRecognizer): void {
    const state = gestures.state, armed = gestures.expectedBonus;
    if (state?.hybridSlingshot?.pouch) {
      this.lock(gestures);
      return;
    }
    if (this.offered?.locked) this.offered = null;
    if (armed?.kind !== 'slingshot' || !state?.seats?.[`${armed.team}-copilot`]?.connected
      || gestures.borderPull || gestures.bonusCommitted) {
      this.withdraw(gestures);
      return;
    }
    const active = gestures.bonusRecent.filter(c => c.touch && !c.consumed && c.releasedAt === undefined
      && c.zone === 'free' && gestures.contacts.get(c.id) === c);
    const previous = this.offered;
    const keep = previous?.version === armed.version && previous.pair.every(c => active.includes(c))
      && fits(previous.pair[0], previous.pair[1]);
    const pair = keep ? previous.pair : pairOf(active);
    if (!pair) { this.withdraw(gestures); return; }
    const points: SlingAnchors = [{ x: pair[0].x, y: pair[0].y }, { x: pair[1].x, y: pair[1].y }];
    if (keep && points.every((p, index) => p.x === previous.points[index].x && p.y === previous.points[index].y)) return;
    const id = keep ? previous.id : ++this.sequence;
    this.offered = { id, version: armed.version, pair, points, locked: false };
    gestures.send({ type: 'SlingshotFork', offer: id, anchors: points, version: armed.version, team: armed.team });
  }

  /** Retire une proposition ou annule une prise si la vue de la table est interrompue. */
  withdraw(gestures: GestureRecognizer, abort = false): void {
    if (!this.offered) return;
    gestures.send({ type: 'SlingshotFork', offer: this.offered.id, anchors: null, abort });
    this.offered = null;
  }

  /** Libère les contacts de la fourche pour que leurs relâchements restent sans effet. */
  private lock(gestures: GestureRecognizer): void {
    gestures.bonusCommitted = false;
    if (this.offered && !this.offered.locked) {
      for (const c of this.offered.pair) c.consumed = true;
      this.offered.locked = true;
    }
    if (gestures.slingIds) {
      for (const c of gestures.slingContacts ?? []) c.consumed = true;
      gestures.cancelSling();
    }
  }
}

/** Retrouve deux contacts suffisamment proches pour former une fourche. */
function pairOf(active: Contact[]): Pair | null {
  for (let i = 0; i < active.length; i++) {
    const other = active.slice(i + 1).find(c => fits(active[i], c));
    if (other) return [active[i], other];
  }
  return null;
}

/** Applique le même rayon de regroupement que pour le geste à trois doigts. */
function fits(a: Contact, b: Contact): boolean {
  const span = Math.hypot(a.x - b.x, a.y - b.y);
  return span > 0 && span <= 2 * tuning.slingClusterPx;
}
