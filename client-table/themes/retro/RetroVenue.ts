/**
 * Compose le décor Rétro 64 : tribunes bariolées, haies d’arbres, grands paysages et animations légères.
 * Liens : client-table/themes/SceneryLayout.ts, client-table/themes/retro/RetroProps.ts.
 * Référencé par client-table/themes/ThemeWorld.ts.
 */
import type { SceneryLayout, VenueFrame, SceneryAnchor } from '../SceneryLayout.js';
import { venuePoint } from '../SceneryLayout.js';
import { noise } from '../neon/neon.js';
import { balloon, blob, grove, hills, launchPad, paddock, pond, tree } from './RetroProps.js';

/** Désigne le contexte Canvas 2D partagé par les fonctions de dessin du module. */
type Ctx = CanvasRenderingContext2D;
const AWNINGS = ['#e8262b', '#ffd93b', '#2f7be8', '#37b34a'];
const SHIRTS = ['#ff5a4f', '#ffd93b', '#4aa3ff', '#ffffff', '#6ad45c', '#ff8fd0'];

/** Remplit la portion de terrasse comprise entre deux repères et deux distances au bord de piste. */
function slab(c: Ctx, a: VenueFrame, b: VenueFrame, near: number, far: number, color: string): void {
  const corners = [venuePoint(a, near), venuePoint(b, near), venuePoint(b, far), venuePoint(a, far)];
  c.fillStyle = color; c.beginPath();
  /** Relie les quatre coins de la portion de terrasse. */
  corners.forEach((p, i) => { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
  c.closePath(); c.fill();
}

/** Aligne une barrière de pneus colorés devant les gradins ou les haies. */
function tyreWall(c: Ctx, run: VenueFrame[]): void {
  for (const f of run) {
    const p = venuePoint(f, 38);
    blob(c, p.x + 2, p.y + 3, 6.5, 6.5, '#0f3d1d66');
    blob(c, p.x, p.y, 6.5, 6.5, '#1b1820');
    blob(c, p.x, p.y, 3, 3, AWNINGS[f.index % AWNINGS.length]);
  }
}

/** Construit des gradins de bois remplis d’un public à gros pixels et couverts d’auvents rayés. */
function bleachers(c: Ctx, run: VenueFrame[]): void {
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1], b = run[i];
    slab(c, a, b, 47, 109, '#7a3b22');
    for (let row = 0; row < 4; row++) slab(c, a, b, 50 + row * 11, 59 + row * 11, row % 2 ? '#d99a55' : '#c47f42');
    slab(c, a, b, 94, 112, AWNINGS[Math.floor(a.distance / 42) % AWNINGS.length]);
    slab(c, a, b, 101, 104, '#fff8ea');
  }
  for (const f of run.slice(1, -1)) for (let row = 0; row < 4; row++) {
    if (noise(f.index * 19 + row * 53) < .2) continue;
    const p = venuePoint(f, 54.5 + row * 11);
    c.fillStyle = SHIRTS[(f.index * 7 + row * 3) % SHIRTS.length]; c.fillRect(p.x - 4, p.y - 3, 8, 7);
    c.fillStyle = noise(f.index + row * 11) > .5 ? '#ffd2a1' : '#a86a43'; c.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
}

/** Plante une haie de deux rangs d’arbres décalés sur une réservation de tribune. */
function hedge(c: Ctx, run: VenueFrame[]): void {
  for (let i = 1; i < run.length; i += 2) {
    const f = run[i], back = venuePoint(f, 92), front = venuePoint(f, 63);
    tree(c, back.x, back.y, 15 + noise(f.index) * 5);
    if (i % 4 === 1) tree(c, front.x, front.y, 12 + noise(f.index + 7) * 5);
  }
}

/** Compose le décor Rétro 64 : tribunes bariolées, haies d’arbres, grands paysages et animations légères. */
export class RetroVenue {
  private flags: VenueFrame[] = [];
  private balloons: SceneryAnchor[] = [];
  private ponds: SceneryAnchor[] = [];

  /** Peint les éléments fixes et mémorise les emplacements qui recevront les animations. */
  paint(c: Ctx, layout: SceneryLayout): void {
    this.flags = []; this.balloons = []; this.ponds = [];
    c.clearRect(0, 0, 1920, 1080);
    /** Alterne gradins et haies d’arbres d’une réservation à la suivante. */
    layout.stands.forEach((run, i) => {
      if (i % 2) hedge(c, run); else bleachers(c, run);
      tyreWall(c, run);
      for (const f of run) if (f.index % 15 === 4) this.flags.push(f);
    });
    /** Remplit chaque grand espace libre avec un paysage différent, à l’échelle de la place disponible. */
    layout.anchors.forEach((anchor, i) => this.landmark(c, anchor, i));
  }

  /** Dessine le paysage correspondant au rang de l’emplacement libre. */
  private landmark(c: Ctx, anchor: SceneryAnchor, index: number): void {
    const kind = (['paddock', 'balloon', 'pond', 'hills', 'grove'] as const)[Math.min(index, 4)];
    c.save(); c.translate(anchor.x, anchor.y); c.scale(Math.min(1, anchor.room / 108), Math.min(1, anchor.room / 108));
    if (kind === 'paddock') paddock(c);
    else if (kind === 'balloon') { launchPad(c); this.balloons.push(anchor); }
    else if (kind === 'pond') { pond(c); this.ponds.push(anchor); }
    else if (kind === 'hills') hills(c);
    else grove(c, anchor.seed + index);
    c.restore();
  }

  /** Fait flotter les fanions, les reflets de l’eau et la montgolfière sans reconstruire le décor. */
  draw(c: Ctx, time: number, reduced: boolean): void {
    const t = reduced ? 0 : time;
    for (const f of this.flags) {
      const p = venuePoint(f, 116), wave = Math.sin(t / 260 + f.index) * 3.5;
      c.fillStyle = AWNINGS[f.index % AWNINGS.length]; c.beginPath();
      c.moveTo(p.x, p.y - 8); c.lineTo(p.x + 20, p.y - 1 + wave); c.lineTo(p.x, p.y + 6); c.closePath(); c.fill();
      blob(c, p.x, p.y, 2.6, 2.6, '#fff8ea');
    }
    for (const pondAt of this.ponds) for (let i = 0; i < 3; i++) {
      const age = (t / 2600 + i / 3) % 1, scale = Math.min(1, pondAt.room / 108);
      c.save(); c.globalAlpha *= (1 - age) * .7; c.strokeStyle = '#e4f8ff'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(pondAt.x - 10 * scale, pondAt.y, (6 + age * 34) * scale, (4 + age * 20) * scale, 0, 0, Math.PI * 2);
      c.stroke(); c.restore();
    }
    for (const at of this.balloons) {
      const scale = Math.min(1, at.room / 108), lift = Math.sin(t / 1400 + at.seed) * 6;
      blob(c, at.x + 12 * scale, at.y + (18 - lift) * scale, 34 * scale, 27 * scale, '#0f3d1d4d');
      c.save(); c.translate(at.x, at.y + (lift - 8) * scale); c.scale(scale, scale);
      c.rotate(Math.sin(t / 2300) * .12); balloon(c); c.restore();
    }
  }
}
