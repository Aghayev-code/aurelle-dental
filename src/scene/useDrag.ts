import { useEffect, useRef, type RefObject } from 'react';

/** Horizontal drag with inertia, for mouse and touch. Vertical swipes still scroll the page. */
export function useDrag(target: RefObject<HTMLElement | null>, onActive?: () => void) {
  const state = useRef({ angle: 0, velocity: 0, held: false });
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const s = state.current;
    let x = 0, t = 0;
    const down = (e: PointerEvent) => { if (e.button) return; s.held = true; s.velocity = 0; x = e.clientX; t = e.timeStamp; el.setPointerCapture(e.pointerId); el.dataset.held = ''; };
    const move = (e: PointerEvent) => {
      if (!s.held) return;
      const d = (e.clientX - x) * 0.0085, dt = Math.max(1, e.timeStamp - t) / 1000;
      s.angle += d; s.velocity = s.velocity * 0.6 + (d / dt) * 0.4; x = e.clientX; t = e.timeStamp; onActive?.();
    };
    const up = () => { s.held = false; delete el.dataset.held; onActive?.(); };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); s.velocity += e.key === 'ArrowLeft' ? -1.6 : 1.6; onActive?.();
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('keydown', key);
    };
  }, [target, onActive]);
  return state;
}
