/** Décrit la fourche et la traction partagées par la table et le téléphone. */
import type { Team, Vec2 } from './gameState.js';
import type { BaseMsg } from './messages.js';

export type SlingAnchors = [Vec2, Vec2];

export type HybridSlingshot = {
  id: number;
  team: Team;
  version: number;
  anchors: SlingAnchors;
  /** La poche apparaît lorsque l'appui du téléphone est confirmé. */
  pouch: Vec2 | null;
};

export type SlingshotForkMsg = BaseMsg & { type: 'SlingshotFork'; offer: number }
  & ({ anchors: SlingAnchors; version: number; team: Team } | { anchors: null; abort?: boolean });

export type PhoneSlingshotMsg = BaseMsg & { type: 'PhoneSlingshot'; id: number }
  & ({ action: 'start' | 'cancel' } | { action: 'aim' | 'release'; drag: Vec2 });
