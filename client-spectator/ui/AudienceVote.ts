/** Affiche la fenêtre, les choix communs et le résultat précédent du vote du public. */
import { AUDIENCE_BONUSES, type AudienceBonus, type AudiencePoll } from '../../server/protocol/audience.js';

export class AudienceVote {
  private readonly root = document.querySelector<HTMLElement>('#audience-vote')!;
  private readonly timer = document.querySelector<HTMLElement>('#audience-timer')!;
  private readonly result = document.querySelector<HTMLElement>('#audience-result')!;
  private readonly error = document.querySelector<HTMLElement>('#audience-error')!;
  private readonly buttons = new Map<AudienceBonus, { button: HTMLButtonElement; count: HTMLElement }>();
  private poll: AudiencePoll | null = null;
  private key = '';
  private selected: AudienceBonus | null = null;
  private sending = false;

  constructor(private readonly send: (poll: AudiencePoll, bonus: AudienceBonus) => Promise<void>) {
    const options = document.querySelector<HTMLElement>('#audience-options')!;
    for (const bonus of Object.keys(AUDIENCE_BONUSES) as AudienceBonus[]) {
      const button = document.createElement('button');
      const label = document.createElement('span');
      const count = document.createElement('span');
      button.type = 'button';
      button.title = AUDIENCE_BONUSES[bonus].detail;
      label.textContent = AUDIENCE_BONUSES[bonus].label;
      count.className = 'audience-count';
      button.append(label, count);
      button.addEventListener('click', () => { void this.choose(bonus); });
      options.append(button);
      this.buttons.set(bonus, { button, count });
    }
  }

  /** Met à jour le compte à rebours et les choix à partir de l'heure serveur. */
  sync(poll: AudiencePoll | null, now: number, connected: boolean): void {
    this.poll = poll;
    this.root.hidden = !poll || !connected;
    if (!poll || !connected) return;
    const key = `${poll.raceId}:${poll.round}`;
    if (key !== this.key) {
      this.key = key;
      this.selected = null;
      this.sending = false;
      this.error.textContent = '';
    }
    const seconds = Math.max(0, Math.ceil((poll.closesAt - now) / 1000));
    this.setText(this.timer, poll.paused ? 'En pause' : seconds ? `${seconds} s` : 'Clôture…');
    const winner = poll.result?.bonus;
    this.setText(this.result, winner ? `Dernier vote — ${AUDIENCE_BONUSES[winner].label}`
      : poll.result ? 'Dernier vote sans voix' : '');
    for (const [bonus, { button, count }] of this.buttons) {
      button.hidden = !poll.options.includes(bonus);
      button.disabled = poll.paused || seconds === 0 || this.sending;
      if (this.selected === bonus) button.classList.add('active');
      else button.classList.remove('active');
      const pressed = String(this.selected === bonus);
      if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
      this.setText(count, String(poll.counts[bonus]));
    }
  }

  /** Confirme un bulletin et ignore les réponses d'une manche déjà terminée. */
  private async choose(bonus: AudienceBonus): Promise<void> {
    if (!this.poll || this.sending) return;
    const key = this.key;
    this.sending = true;
    this.error.textContent = '';
    try {
      await this.send(this.poll, bonus);
      if (this.key === key) this.selected = bonus;
    } catch {
      if (this.key === key) this.error.textContent = 'Vote non enregistré';
    } finally {
      if (this.key === key) this.sending = false;
    }
  }

  /** Évite de republier un texte identique pendant les images du décompte. */
  private setText(el: HTMLElement, text: string): void {
    if (el.textContent !== text) el.textContent = text;
  }
}
