/** Gère le repli, l'agrandissement et le déplacement de la fenêtre du chat. */
type Point = { x: number; y: number };
type Drag = { id: number; start: Point; offset: Point };

export class EmoteDockWindow {
  private readonly toggle = document.querySelector<HTMLButtonElement>('#emote-toggle')!;
  private readonly enlarge = document.querySelector<HTMLButtonElement>('#emote-enlarge')!;
  private drag: Drag | null = null;
  private moved = false;

  constructor(private readonly dock: HTMLElement, private readonly scrollToEnd: () => void) {
    this.toggle.addEventListener('click', () => this.resize(!dock.classList.contains('collapsed'), false));
    this.enlarge.addEventListener('click', () => this.resize(false, !dock.classList.contains('enlarged')));
    dock.addEventListener('pointerdown', this.grab);
    dock.addEventListener('pointermove', this.move);
    dock.addEventListener('lostpointercapture', this.release);
    window.addEventListener('resize', () => {
      if (dock.classList.contains('floating')) this.place(this.anchor());
    });
  }

  /** Rouvre le chat au besoin et le garde visible après changement de taille. */
  private resize(collapsed: boolean, enlarged: boolean): void {
    const anchor = this.anchor();
    this.dock.classList.toggle('collapsed', collapsed);
    this.dock.classList.toggle('enlarged', enlarged);
    this.toggle.setAttribute('aria-expanded', String(!collapsed));
    this.enlarge.setAttribute('aria-pressed', String(enlarged));
    this.enlarge.title = enlarged ? 'Rétablir la taille du chat' : 'Agrandir le chat';
    this.enlarge.setAttribute('aria-label', this.enlarge.title);
    if (this.moved || enlarged) this.place(anchor);
    else this.dock.classList.remove('floating');
    if (!collapsed) this.scrollToEnd();
  }

  /** Prend la bordure ou l'en-tête et laisse les boutons et le fil interactifs. */
  private grab = (event: PointerEvent): void => {
    const target = event.target;
    if (this.drag || event.button !== 0 || !(target instanceof Element) || target.closest('button')) return;
    if (target !== this.dock && !target.closest('.dock-head')) return;
    const { x, y } = this.anchor();
    this.drag = { id: event.pointerId, start: { x: event.clientX, y: event.clientY },
      offset: { x: event.clientX - x, y: event.clientY - y } };
    this.dock.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  /** Détache la fenêtre dès que le déplacement commence. */
  private move = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || drag.id !== event.pointerId) return;
    if (!this.dock.classList.contains('dragging')
      && Math.hypot(event.clientX - drag.start.x, event.clientY - drag.start.y) < 4) return;
    this.moved = true;
    this.dock.classList.add('dragging');
    this.place({ x: event.clientX - drag.offset.x, y: event.clientY - drag.offset.y });
  };

  /** Termine la prise après un relâchement ou une annulation du contact. */
  private release = (event: PointerEvent): void => {
    if (this.drag?.id !== event.pointerId) return;
    this.drag = null;
    this.dock.classList.remove('dragging');
  };

  private anchor(): Point {
    const { left, top } = this.dock.getBoundingClientRect();
    return { x: left, y: top };
  }

  /** Conserve une marge de 8 px autour du chat lors du déplacement. */
  private place({ x, y }: Point): void {
    this.dock.classList.add('floating');
    const { width, height } = this.dock.getBoundingClientRect();
    this.dock.style.left = `${Math.max(8, Math.min(x, innerWidth - width - 8))}px`;
    this.dock.style.top = `${Math.max(8, Math.min(y, innerHeight - height - 8))}px`;
  }
}
