/** Choisit le message public selon la phase et l'état du flux. */
import type { SpectatorView } from '../spectatorState.js';

type Message = { kind: string; title: string; detail?: string; team?: 'A' | 'B' };

/** Utilise la même heure serveur que la simulation pour les feux de départ. */
export function raceMessage(view: Pick<SpectatorView, 'state' | 'status' | 'connected'>, now: number): Message | null {
  if (!view.connected) {
    if (view.status.startsWith('RECONNEXION')) return { kind: 'reconnect', title: 'Connexion interrompue', detail: 'Reconnexion en cours…' };
    if (view.status === 'SERVEUR INJOIGNABLE') return { kind: 'reconnect', title: 'Serveur injoignable' };
    if (view.status === 'SÉANCE INDISPONIBLE') return { kind: 'reconnect', title: 'Séance indisponible' };
    return { kind: 'wait', title: 'Connexion…' };
  }
  const state = view.state;
  switch (state?.phase) {
    case 'SETUP': return { kind: 'wait', title: 'Les équipes se préparent' };
    case 'MAP': return { kind: 'map', title: 'Les équipes dessinent le circuit' };
    case 'READY': return { kind: 'ready', title: 'Circuit prêt', detail: 'En attente du départ.' };
    case 'PAUSED': return { kind: 'pause', title: 'Course en pause' };
    case 'RESULT': {
      const team = state.winner === 'A' || state.winner === 'B' ? state.winner : undefined;
      const title = team === 'A' ? 'Victoire Cyan' : team === 'B' ? 'Victoire Rose' : state.winner === 'draw' ? 'Égalité' : 'Course terminée';
      const cyan = `Cyan · ${state.cars.A.lap}/${state.params.lapsToWin} tours`;
      const rose = `Rose · ${state.cars.B.lap}/${state.params.lapsToWin} tours`;
      return { kind: 'result', title, team, detail: state.soloTest ? cyan : `${cyan}   /   ${rose}` };
    }
    case 'RACE': {
      if (!state.sessionStartAt) return { kind: 'ready', title: 'En attente du départ' };
      const left = state.sessionStartAt - now;
      if (left > 0) return { kind: 'countdown', title: String(Math.ceil(left / 1000)) };
      return left > -650 ? { kind: 'countdown', title: 'Partez !' } : null;
    }
    default: return { kind: 'wait', title: 'En attente de la prochaine course' };
  }
}

export class RaceScreen {
  private readonly root = document.querySelector<HTMLElement>('#race-screen')!;
  private readonly title = this.root.querySelector('h1')!;
  private readonly detail = this.root.querySelector('p')!;

  /** Change le texte seulement quand la phase ou le décompte évolue. */
  sync(message: Message | null): void {
    this.root.hidden = !message;
    if (!message) return;
    this.root.dataset.kind = message.kind;
    this.root.dataset.team = message.team ?? '';
    if (this.title.textContent !== message.title) this.title.textContent = message.title;
    const detail = message.detail ?? '';
    if (this.detail.textContent !== detail) this.detail.textContent = detail;
    this.detail.hidden = !detail;
  }
}
