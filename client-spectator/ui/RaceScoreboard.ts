/** Actualise le compteur de tours partagé par les deux vues spectateur. */
import type { RaceViewState } from '../../server/protocol/raceView.js';

export class RaceScoreboard {
  private readonly roseCard = document.getElementById('team-b-card')!;
  private readonly laps = { A: document.getElementById('team-a-lap')!, B: document.getElementById('team-b-lap')! };

  /** Affiche le tour en cours et masque l'équipe Rose en solo. */
  sync(state: RaceViewState | null): void {
    this.roseCard.hidden = state?.soloTest === true;
    for (const team of ['A', 'B'] as const) {
      const lap = state?.track ? Math.min(state.params.lapsToWin, state.cars[team].lap + 1) : 0;
      const label = lap && state ? `Tour ${lap}/${state.params.lapsToWin}` : 'Tour —';
      if (this.laps[team].textContent !== label) this.laps[team].textContent = label;
    }
  }
}
