/** Coordonne le fondu autour d'un changement de plan sans modifier le temps de course. */
type Shot = { key: string; incident: boolean };
type Fade = { start: number; duration: number; peak: number; from: number; switched: boolean };
type TransitionFrame = { hold: boolean; opacity: number };
const INCIDENT_MS = 1000;
const DRIVER_MS = 200;

export class ShotTransition {
  private shown: Shot | null = null;
  private fade: Fade | null = null;
  private previous: TransitionFrame = { hold: false, opacity: 0 };

  /** Indique si l'image sortante est encore à l'écran. */
  get holding(): boolean { return this.previous.hold; }

  /** Oublie le plan précédent lors d'une sortie du mode ou d'une interruption. */
  reset(): void {
    this.shown = this.fade = null;
    this.previous = { hold: false, opacity: 0 };
  }

  /** Atténue le plan sortant, commute au milieu du fondu et révèle le plan entrant. */
  frame(next: Shot, time: number, reduced: boolean): TransitionFrame {
    if (reduced || !this.shown) {
      this.reset();
      this.shown = next;
      return this.previous;
    }

    let fade = this.fade;
    const changed = this.shown.key !== next.key;
    const long = this.shown.incident || next.incident;
    if (fade && !fade.switched && time - fade.start >= fade.duration / 2) {
      this.shown = next;
      fade.switched = true;
    } else if (changed && (!fade || fade.switched || (long && fade.duration === DRIVER_MS))) {
      const peak = long ? 1 : Math.max(.45, this.previous.opacity);
      fade = this.fade = { start: time, duration: long ? INCIDENT_MS : DRIVER_MS, peak,
        from: this.previous.opacity, switched: false };
    }

    if (!fade || time - fade.start >= fade.duration) {
      this.fade = null;
      return this.previous = { hold: false, opacity: 0 };
    }
    const progress = (time - fade.start) / fade.duration;
    const hold = !fade.switched;
    const easing = (1 - Math.cos(Math.PI * (hold ? progress * 2 : 2 - progress * 2))) / 2;
    const opacity = hold ? fade.from + (fade.peak - fade.from) * easing : fade.peak * easing;
    return this.previous = { hold, opacity };
  }
}
