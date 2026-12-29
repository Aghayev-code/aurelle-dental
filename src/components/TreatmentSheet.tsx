import { useEffect, useRef } from 'react';
import type { Treatment } from '../content/site';
import { gsap, goTo, lockScroll } from '../lib/motion';
import { prefersReducedMotion } from '../lib/env';
import './TreatmentSheet.css';

/** A native modal dialog, so focus trapping, Escape and the inert page come from the browser. */
export function TreatmentSheet({ treatment, onClose, onAsk }: { treatment: Treatment | null; onClose: () => void; onAsk: (name: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!treatment || !d || d.open) return;
    d.showModal(); d.scrollTop = 0; lockScroll(true);
    if (!prefersReducedMotion()) gsap.fromTo(d, { xPercent: 100 }, { xPercent: 0, duration: 0.7, ease: 'expo.out', clearProps: 'transform' });
  }, [treatment]);
  useEffect(() => () => lockScroll(false), []);

  const close = (then?: () => void) => {
    const d = ref.current!;
    const done = () => { d.close(); gsap.set(d, { clearProps: 'transform' }); lockScroll(false); onClose(); then?.(); };
    if (prefersReducedMotion()) return done();
    gsap.to(d, { xPercent: 100, duration: 0.4, ease: 'power3.in', onComplete: done });
  };
  return (
    <dialog ref={ref} className="sheet" aria-labelledby="sheet-title" onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (e.target === ref.current) close(); }}>
      {treatment && (
        <div className="sheet-body">
          <button type="button" className="link sheet-close" onClick={() => close()}><span>Close</span></button>
          <h2 id="sheet-title">{treatment.name}</h2>
          <p className="lead">{treatment.body}</p>
          <h3>What to expect</h3>
          <ol>{treatment.visits.map((v) => <li key={v}>{v}</li>)}</ol>
          <h3>A good question to bring</h3>
          <p className="sheet-ask">{treatment.ask}</p>
          <button type="button" className="button button-solid" onClick={() => { onAsk(treatment.name); close(() => goTo('#appointment')); }}><span>Ask About This Treatment</span></button>
          <p className="demo">General information written for a demonstration site. It is not medical advice.</p>
        </div>
      )}
    </dialog>
  );
}
