/** Convertit la traction normalisée du téléphone dans le repère du copilote. */
import { panelOf } from '../../layout.js';
import type { SlingAnchors } from '../../protocol/hybridSlingshot.js';
import type { Team, Vec2 } from '../../types.js';

/** Retrouve le milieu des deux appuis de la fourche. */
export function forkCenter([a, b]: SlingAnchors): Vec2 {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/** Borne la traction à la portée maximale et l'oriente comme le poste sur la table. */
export function phoneSlingPouch(anchor: Vec2, team: Team, drag: Vec2, maxPull: number): Vec2 {
  const scale = maxPull / Math.max(1, Math.hypot(drag.x, drag.y));
  const { rot } = panelOf(team, 'copilot');
  const c = Math.cos(rot), s = Math.sin(rot);
  return { x: anchor.x + scale * (drag.x * c - drag.y * s), y: anchor.y + scale * (drag.x * s + drag.y * c) };
}
