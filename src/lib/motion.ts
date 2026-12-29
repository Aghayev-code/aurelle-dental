import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
gsap.defaults({ ease: 'power4.out', duration: 1.1 });
export { gsap, ScrollTrigger, useGSAP };

export const MOTION_OK = '(prefers-reduced-motion: no-preference)';
let lenis: Lenis | null = null;

/** Smooth wheel scrolling driven by GSAP's clock. Touch keeps the native scroll. */
export function useSmoothScroll() {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const l = (lenis = new Lenis({ lerp: 0.115, anchors: false }));
      const tick = (time: number) => l.raf(time * 1000);
      l.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      return () => { gsap.ticker.remove(tick); l.destroy(); lenis = null; };
    });
    return () => mm.revert();
  }, []);
}
export const lockScroll = (on: boolean) => {
  if (on) lenis?.stop(); else lenis?.start();
  document.documentElement.style.overflow = on ? 'hidden' : '';
};

/** Scrolls to a section and moves keyboard focus there. */
export function goTo(hash: string) {
  const el = document.querySelector<HTMLElement>(hash);
  if (!el) return;
  const target = el.dataset.anchorTop !== undefined ? el : el.querySelector<HTMLElement>('h2') ?? el;
  const offset = el.dataset.anchorTop !== undefined ? 0 : -Math.min(140, innerHeight * 0.16);
  const y = target.getBoundingClientRect().top + scrollY + offset;
  if (lenis) lenis.scrollTo(y, { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y });
  try { history.pushState(null, '', hash); } catch { /* sandboxed frames may refuse it */ }
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

/**
 * Page-wide reveals, declared in markup:
 *   data-lines  a headline rises line by line behind a mask
 *   data-unveil an image is uncovered from its lower edge while it settles
 * Everything is visible by default, so nothing is lost without motion.
 */
export function useReveals() {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.utils.toArray<HTMLElement>('[data-lines]').forEach((el) => {
        SplitText.create(el, {
          type: 'lines', mask: 'lines', autoSplit: true, aria: 'none', linesClass: 'line',
          onSplit: (self) => gsap.from(self.lines, { yPercent: 130, duration: 1.25, stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 86%', once: true } }),
        });
      });
      gsap.utils.toArray<HTMLElement>('[data-unveil]').forEach((el) => {
        const media = el.querySelector('img');
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 84%', once: true }, defaults: { duration: 1.5, ease: 'expo.inOut' } });
        tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', clearProps: 'clipPath' });
        if (media) tl.fromTo(media, { scale: 1.22 }, { scale: 1, duration: 1.9, ease: 'expo.out', clearProps: 'transform' }, 0.25);
      });
    });
    const refresh = () => ScrollTrigger.refresh();
    document.fonts.ready.then(refresh);
    addEventListener('load', refresh);
    return () => { removeEventListener('load', refresh); mm.revert(); };
  });
}
