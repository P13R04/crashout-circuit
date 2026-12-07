/** État d'affichage local du spectateur, alimenté par le flux public. */
import type { RaceViewState } from '../server/protocol/raceView.js';
import type { Team } from '../server/types.js';

import type { EmoteId, EmoteTarget } from '../server/protocol/emotes.js';

export type CameraMode = 'director' | 'plan' | 'free' | 'pov' | 'tps' | 'travelling' | 'overview';

export interface SpectatorView {
  state: RaceViewState | null;
  mode: CameraMode;
  followTeam: Team;
  connected: boolean;
  sceneStatus: 'idle' | 'loading' | 'ready' | 'module' | 'webgl' | 'render';
  sceneFailed: boolean;
  status: string;
  emotes: { emote: EmoteId; target: EmoteTarget; at: number; dur: number; seed: number }[];
  now(): number;
}
