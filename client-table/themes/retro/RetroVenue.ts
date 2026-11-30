/**
 * Compose le décor Rétro 64 : gradins de supporters, haies d’arbres, château, personnages et habitants animés.
 * Liens : client-table/themes/SceneryLayout.ts, client-table/themes/retro/RetroProps.ts,
 * client-table/themes/retro/RetroLandmarks.ts, client-table/themes/retro/RetroActors.ts.
 * Référencé par client-table/themes/ThemeWorld.ts.
 */
import type { SceneryLayout, VenueFrame, SceneryAnchor } from '../SceneryLayout.js';
import { venuePoint } from '../SceneryLayout.js';
import { noise } from '../neon/neon.js';
import { drawActor, refereeFor, type Actor } from './RetroActors.js';
import { paintBillboard, paintBlockBase, paintCastle, paintHeroes, paintPipes } from './RetroLandmarks.js';
import { blob, grove, launchPad, pond, tree } from './RetroProps.js';

/** Désigne le contexte Canvas 2D partagé par les fonctions de dessin du module. */
type Ctx = CanvasRenderingContext2D;
const AWNINGS = ['#e8262b', '#ffd93b', '#2f7be8', '#37b34a'];
const SHIRTS = ['#ff5a4f', '#ffd93b', '#4aa3ff', '#ffffff', '#6ad45c', '#ff8fd0'];
/** Ordre d’attribution des grands espaces libres pendant la course, du plus large au plus petit. */
const RACE_SPOTS = ['castle', 'heroes', 'block', 'plant', 'rival', 'balloon', 'pond'] as const;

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

/** Assoit un supporter : un cousin de Champignol au chapeau à pois, ou un spectateur en maillot. */
function fan(c: Ctx, x: number, y: number, seed: number): void {
  const shirt = SHIRTS[seed % SHIRTS.length];
  c.fillStyle = shirt; c.fillRect(x - 4, y, 8, 5);
  if (noise(seed) > .45) {
    blob(c, x, y, 3, 2.8, '#ffe0c0');
    blob(c, x, y - 2.6, 5.4, 3.8, '#fffaf0');
    for (const dx of [-3.2, 0, 3.2]) blob(c, x + dx, y - (dx ? 2.2 : 4), 1.5, 1.4, seed % 3 ? '#e8262b' : '#2f7be8');
  } else {
    blob(c, x, y - 1.5, 3.4, 3.4, noise(seed + 5) > .5 ? '#ffd2a1' : '#a86a43');
    blob(c, x, y - 3.4, 3.4, 1.8, SHIRTS[(seed + 2) % SHIRTS.length]);
  }
}

/** Construit des gradins de bois remplis de supporters et couverts d’auvents rayés. */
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
    fan(c, p.x, p.y, f.index * 7 + row * 3);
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

/** Compose le décor Rétro 64 : gradins de supporters, haies d’arbres, château, personnages et habitants animés. */
export class RetroVenue {
  private flags: VenueFrame[] = [];
  private actors: Actor[] = [];

  /** Peint les éléments fixes et mémorise les emplacements qui recevront les animations. */
  paint(c: Ctx, layout: SceneryLayout): void {
    this.flags = []; this.actors = [];
    c.clearRect(0, 0, 1920, 1080);
    /** Alterne gradins et haies d’arbres d’une réservation à la suivante. */
    layout.stands.forEach((run, i) => {
      if (i % 2) hedge(c, run); else bleachers(c, run);
      tyreWall(c, run);
      for (const f of run) if (f.index % 15 === 4) this.flags.push(f);
    });
    if (!layout.track) {
      // Sur les menus, les six personnages se présentent sur leurs panneaux autour de la table.
      for (const anchor of layout.anchors) this.place(c, anchor, 84, /* Peint le panneau du personnage attitré de cet emplacement. */ () => paintBillboard(c, anchor.seed));
      return;
    }
    /** Remplit chaque grand espace libre avec un repère différent, à l’échelle de la place disponible. */
    layout.anchors.forEach((anchor, i) => this.landmark(c, anchor, i));
    const referee = refereeFor(layout.track);
    if (referee) this.actors.push(referee);
  }

  /** Dessine un repère à l’endroit voulu, retourné vers les joueurs du haut dans la moitié haute de la table. */
  private place(c: Ctx, anchor: SceneryAnchor, size: number, paint: () => void): { scale: number; turn: number } {
    const scale = Math.min(1.25, anchor.room / size), turn = anchor.y < 500 ? Math.PI : 0;
    c.save(); c.translate(anchor.x, anchor.y); c.rotate(turn); c.scale(scale, scale); paint(); c.restore();
    return { scale, turn };
  }

  /** Dessine le paysage correspondant au rang de l’emplacement libre et inscrit son habitant animé. */
  private landmark(c: Ctx, anchor: SceneryAnchor, index: number): void {
    const kind = RACE_SPOTS[index % RACE_SPOTS.length];
    const size = kind === 'heroes' ? 118 : 104;
    const { scale, turn } = this.place(c, anchor, size, /* Peint la partie fixe du repère choisi. */ () => {
      if (kind === 'castle') paintCastle(c);
      else if (kind === 'heroes') paintHeroes(c);
      else if (kind === 'block') paintBlockBase(c);
      else if (kind === 'plant') paintPipes(c);
      else if (kind === 'rival') paintBillboard(c, 2 + anchor.seed % 4);
      else if (kind === 'balloon') launchPad(c);
      else if (anchor.seed % 2) grove(c, anchor.seed + index);
      else pond(c);
    });
    const alive = kind === 'block' || kind === 'plant' || kind === 'balloon' || (kind === 'pond' && !(anchor.seed % 2));
    if (alive) this.actors.push({ kind, x: anchor.x, y: anchor.y, scale, turn, seed: anchor.seed });
  }

  /** Fait flotter les fanions et vivre les habitants sans reconstruire le décor. */
  draw(c: Ctx, time: number, reduced: boolean): void {
    const t = reduced ? 0 : time;
    for (const f of this.flags) {
      const p = venuePoint(f, 116), wave = Math.sin(t / 260 + f.index) * 3.5;
      c.fillStyle = AWNINGS[f.index % AWNINGS.length]; c.beginPath();
      c.moveTo(p.x, p.y - 8); c.lineTo(p.x + 20, p.y - 1 + wave); c.lineTo(p.x, p.y + 6); c.closePath(); c.fill();
      blob(c, p.x, p.y, 2.6, 2.6, '#fff8ea');
    }
    for (const actor of this.actors) drawActor(c, actor, t);
  }
}
