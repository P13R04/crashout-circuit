/**
 * Barre de caméras, sélecteur d'ambiance et bandeau de score du client spectateur.
 * Liens : server/types.ts, client-table/themes/themes.ts, client-spectator/spectatorState.ts.
 */
import type { Team } from '../../server/types.js';
import { THEMES, type ThemeId } from '../../client-table/themes/themes.js';
import type { CameraMode, SpectatorView } from '../spectatorState.js';

/** Actions utilisateur déclenchées par le bandeau et la barre de caméras. */
export interface CameraUiCallbacks {
  onSelectCamera(mode: CameraMode, team?: Team): void;
  onResetFree(): void;
  onThemeChange(theme: ThemeId | null): void;
}

const PHASE_LABEL: Record<string, string> = {
  LOBBY: 'ACCUEIL',
  SETUP: 'PRÉPARATION',
  MAP: 'CRÉATION',
  READY: 'PRÊT',
  RACE: 'EN COURSE',
  PAUSED: 'PAUSE',
  RESULT: 'ARRIVÉE',
};

/** Synchronise les boutons de caméra, le score des deux équipes et les aides visuelles. */
export class CameraControlsUI {
  private readonly buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-cam-mode]')];
  private readonly recenter = document.getElementById('btn-recenter') as HTMLButtonElement;
  private readonly themeSelect = document.getElementById('theme-select') as HTMLSelectElement;
  private readonly hintEl = document.getElementById('cam-hint')!;
  private readonly statusEl = document.getElementById('conn-pill')!;
  private readonly phaseEl = document.getElementById('phase-label')!;
  private readonly timerEl = document.getElementById('timer-label')!;
  private readonly teamMeta = {
    A: {
      lap: document.getElementById('team-a-lap')!,
      hp: document.getElementById('team-a-hp') as HTMLElement,
      speed: document.getElementById('team-a-speed')!,
    },
    B: {
      lap: document.getElementById('team-b-lap')!,
      hp: document.getElementById('team-b-hp') as HTMLElement,
      speed: document.getElementById('team-b-speed')!,
    },
  };

  constructor(callbacks: CameraUiCallbacks, initialTheme: ThemeId | null) {
    this.themeSelect.add(new Option('Ambiance de la course', ''));
    for (const theme of THEMES) {
      const opt = document.createElement('option');
      opt.value = theme.id;
      opt.textContent = theme.name;
      this.themeSelect.append(opt);
    }
    this.themeSelect.value = initialTheme ?? '';
    this.themeSelect.addEventListener('change', () => callbacks.onThemeChange(this.themeSelect.value ? this.themeSelect.value as ThemeId : null));
    this.recenter.addEventListener('click', () => callbacks.onResetFree());

    for (const btn of this.buttons) {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.camMode as CameraMode;
        const team = btn.dataset.camTeam as Team | undefined;
        callbacks.onSelectCamera(mode, team);
      });
    }
  }

  /** Indique le thème appliqué, y compris quand il suit le choix de la table. */
  setThemeName(id?: ThemeId): void {
    const current = THEMES.find(theme => theme.id === id);
    const automatic = this.themeSelect.options[0];
    const label = current && !this.themeSelect.value ? 'Ambiance de la course · ' + current.name : 'Ambiance de la course';
    if (automatic.textContent !== label) automatic.textContent = label;
  }

  /** Met à jour le bandeau HTML à partir de l'état courant sans recréer le DOM. */
  sync(view: SpectatorView): void {
    this.statusEl.textContent = view.status;
    this.statusEl.classList.toggle('online', view.connected);
    this.recenter.hidden = view.mode !== 'free';

    for (const btn of this.buttons) {
      const mode = btn.dataset.camMode as CameraMode;
      const team = btn.dataset.camTeam as Team | undefined;
      btn.disabled = team === 'B' && !!view.state?.soloTest
        || (mode !== 'plan' && (!view.state?.track || view.sceneFailed));
      const active = mode === view.mode && (!team || team === view.followTeam);
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }

    const s = view.state;
    if (!s) {
      this.phaseEl.textContent = 'CONNEXION';
      this.timerEl.textContent = '';
      this.hintEl.textContent = 'En attente de la partie…';
      return;
    }

    this.phaseEl.textContent = s.phase === 'RESULT' && s.winner
      ? s.winner === 'draw' ? 'ÉGALITÉ' : s.winner === 'A' ? 'VICTOIRE CYAN' : 'VICTOIRE ROSE'
      : PHASE_LABEL[s.phase] ?? s.phase;
    this.timerEl.textContent = this.formatClock(view);
    const hint = this.hintText(view);
    if (this.hintEl.textContent !== hint) this.hintEl.textContent = hint;

    for (const team of ['A', 'B'] as const) {
      const car = s.cars[team];
      const lapShown = Math.min(s.params.lapsToWin, car.lap + 1);
      this.teamMeta[team].lap.textContent = `Tour ${lapShown}/${s.params.lapsToWin}`;
      this.teamMeta[team].hp.style.width = `${Math.max(0, Math.min(100, 100 * car.hp / s.params.hpMax))}%`;
      this.teamMeta[team].speed.textContent = car.disabled ? 'Panne' : `${Math.round(Math.abs(car.speed))} px/s`;
    }
  }

  /** Calcule le temps restant affiché lorsque le chronomètre de séance est actif. */
  private formatClock(view: SpectatorView): string {
    const s = view.state;
    if (!s || s.phase !== 'RACE' || s.raceDeadline <= 0) return '';
    const now = view.now();
    if (s.sessionStartAt > now) return '';
    const rem = Math.max(0, Math.ceil((s.raceDeadline - now) / 1000));
    const mm = Math.floor(rem / 60);
    const ss = String(rem % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  /** Choisit le court conseil contextuel adapté à la caméra active. */
  private hintText(view: SpectatorView): string {
    const hasTrack = !!view.state?.track && ['READY', 'RACE', 'PAUSED', 'RESULT'].includes(view.state.phase);
    if (view.sceneStatus === 'module') return 'Moteur 3D introuvable · Rechargez après la compilation';
    if (view.sceneStatus === 'webgl') return 'WebGL indisponible · Vue 2D active';
    if (view.sceneStatus === 'render') return 'Erreur de rendu 3D · Vue 2D active';
    if (view.sceneStatus === 'loading') return 'Chargement 3D…';
    if (!hasTrack) return 'Vue globale en attente du circuit';
    if (view.mode === 'plan') return 'Cliquez sur une voiture pour son POV';
    if (view.mode === 'free') return 'ZQSD pour voler · ↑/↓ ou molette pour l’altitude · Ctrl pour ralentir · Glisser pour orienter';
    if (view.mode === 'pov') return `POV · Équipe ${view.followTeam === 'A' ? 'Cyan' : 'Rose'}`;
    if (view.mode === 'overview') return 'Circuit 3D · Vue d’ensemble';
    if (view.mode === 'travelling') return 'Caméra de bord de piste · alternance automatique';
    return `TPS · Équipe ${view.followTeam === 'A' ? 'Cyan' : 'Rose'}`;
  }
}
