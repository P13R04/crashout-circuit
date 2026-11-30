/** Joue l'alerte de réparation en direct pour le copilote sur téléphone. */
import type { FeedbackMsg } from '../../server/types.js';
import { playerTeam } from '../../client-shared/seatLabels.js';
import type { PhoneSession } from '../session.js';
import { actionButton } from '../ui/press.js';

const CLIP = new URL('../audio/repair-alert.mp3', import.meta.url);
const BLOCKED = 'Son indisponible. Touchez « Tester le son » pour réessayer.';

export class RepairAlert {
  readonly root = document.createElement('div');
  private readonly status = document.createElement('p');
  private context?: AudioContext;
  private audio?: AudioBuffer;
  private loading?: Promise<void>;
  private room = '';
  private lastAt = -Infinity;

  constructor(private readonly session: PhoneSession) {
    this.root.hidden = true;
    this.root.className = 'copilot-repair-audio';
    this.status.className = 'detail';
    this.status.setAttribute('role', 'status');
    this.root.append(actionButton('Tester le son', () => void this.test(), 'copilot-repair-audio-test'), this.status);
    window.addEventListener('pointerup', this.prepare);
    window.addEventListener('keydown', this.prepare);
  }

  /** Le test est disponible dès que le QR ou le lobby confirme la place. */
  update(): void {
    this.root.hidden = !this.isCopilot();
    if (this.room !== this.session.room) {
      this.room = this.session.room;
      this.lastAt = -Infinity;
      this.status.textContent = '';
    }
  }

  /** Filtre les événements en direct par équipe et ignore une seconde livraison du même signal. */
  onFeedback(msg: FeedbackMsg): void {
    const seat = this.session.seat;
    if (msg.kind !== 'carDisabled' || !seat || !this.isCopilot() || this.session.state?.phase !== 'RACE'
      || msg.team !== playerTeam(seat) || msg.t <= this.lastAt) return;
    this.lastAt = msg.t;
    if (document.hidden) return;
    if (!this.play()) this.status.textContent = BLOCKED;
  }

  /** Prépare le son à partir d'un geste utilisateur sans le jouer. */
  private prepare = (): void => {
    if (!this.isCopilot() || document.hidden || this.context?.state === 'running' && this.audio) return;
    void this.unlock().catch(() => {});
  };

  /** Vérifie la lecture réelle du fichier après un appui du copilote. */
  private async test(): Promise<void> {
    if (!this.isCopilot() || document.hidden) return;
    this.status.textContent = 'Chargement du son…';
    try {
      await this.unlock();
      if (this.isCopilot() && !document.hidden) this.status.textContent = this.play() ? 'Son d’alerte joué.' : BLOCKED;
    } catch {
      if (this.isCopilot()) this.status.textContent = BLOCKED;
    }
  }

  /** Réveille le contexte dans le geste d'origine et partage le chargement du MP3. */
  private async unlock(): Promise<void> {
    const context = this.context ??= new AudioContext();
    const resumed = context.state === 'running' ? Promise.resolve() : context.resume();
    this.loading ??= this.load(context).catch(error => { this.loading = undefined; throw error; });
    await Promise.all([resumed, this.loading]);
  }

  /** Décode une seule fois l'extrait servi avec le client mobile. */
  private async load(context: AudioContext): Promise<void> {
    const response = await fetch(CLIP);
    if (!response.ok) throw new Error('Son de réparation inaccessible');
    this.audio = await context.decodeAudioData(await response.arrayBuffer());
  }

  /** Joue immédiatement si le téléphone est prêt, sans mettre d'ancienne alerte en attente. */
  private play(): boolean {
    if (this.context?.state !== 'running' || !this.audio) return false;
    const source = this.context.createBufferSource();
    source.buffer = this.audio;
    source.connect(this.context.destination);
    source.onended = () => source.disconnect();
    source.start();
    return true;
  }

  /** Limite le son et son bouton au poste copilote confirmé. */
  private isCopilot(): boolean {
    return this.session.canPlay && !!this.session.seat?.endsWith('-copilot') && this.session.state?.phase !== 'RESULT';
  }
}
