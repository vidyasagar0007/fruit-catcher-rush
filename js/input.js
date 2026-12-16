export class InputManager {
  constructor(canvas, signal) {
    this.canvas = canvas;
    this.width = 480;
    this.sensitivity = 1;
    this.reset();
    const move = (e) => {
      if (!this.game?.active || (!e.isPrimary && e.isPrimary !== undefined)) return;
      if (e.pointerType !== 'mouse' && this.pointerId !== e.pointerId) return;
      const b = canvas.getBoundingClientRect();
      if (!b.width) return;
      this.pointerX = Math.min(this.width, Math.max(0, ((e.clientX - b.left) * this.width) / b.width));
      this.isPointerActive = true;
    };
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (!e.isPrimary || !this.game?.active) return;
        this.pointerId = e.pointerId;
        if (canvas.hasPointerCapture && e.pointerType !== 'mouse') canvas.setPointerCapture(e.pointerId);
        move(e);
      },
      { signal },
    );
    canvas.addEventListener('pointermove', move, { signal });
    const up = (e) => {
      if (e.pointerId === this.pointerId) this.pointerId = null;
    };
    for (const event of ['pointercancel', 'lostpointercapture', 'pointerup'])
      canvas.addEventListener(event, up, { signal });
    const direction = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
    window.addEventListener(
      'keydown',
      (e) => {
        const g = this.game;
        if (!g || g.platform.busy || e.altKey || e.ctrlKey || e.metaKey) return;
        if (['Space', 'KeyP', 'Escape'].includes(e.code) && (g.active || g.ui.panel === 'pause')) {
          if (
            e.code === 'Space' &&
            g.ui.panel === 'pause' &&
            document.activeElement.closest('button:not([data-do=resume])')
          )
            return;
          e.preventDefault();
          if (!e.repeat) g.togglePause();
          return;
        }
        if (!g.active || !direction[e.code]) return;
        e.preventDefault();
        this.isPointerActive = false;
        this.keys[direction[e.code]] = true;
      },
      { signal },
    );
    window.addEventListener(
      'keyup',
      (e) => {
        if (direction[e.code]) this.keys[direction[e.code]] = false;
      },
      { signal },
    );
  }
  reset() {
    this.pointerId = null;
    this.isPointerActive = false;
    this.pointerX = null;
    this.keys = { left: false, right: false };
  }
}
