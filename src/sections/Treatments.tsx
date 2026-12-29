import { useRef, useState } from 'react';
import { Picture } from '../components/Picture';
import { TreatmentSheet } from '../components/TreatmentSheet';
import { treatments, type Treatment } from '../content/site';
import './Treatments.css';

const SIZES: Record<Treatment['id'], string> = {
  cosmetic: '(max-width: 60rem) 100vw, 40vw', veneers: '(max-width: 60rem) 84vw, 40vw', implants: '(max-width: 60rem) 100vw, 50vw',
  whitening: '100vw', orthodontics: '(max-width: 60rem) 100vw, 58vw', 'smile-design': '(max-width: 60rem) 100vw, 58vw',
};

/** An editorial catalogue: each treatment has its own page, its own picture and its own scale. */
export function Treatments({ onAsk }: { onAsk: (name: string) => void }) {
  const [open, setOpen] = useState<Treatment | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  return (
    <section id="treatments" className="treatments" aria-labelledby="treatments-title">
      <div className="container treatments-head">
        <h2 id="treatments-title" data-lines>Six ways to care for a smile.</h2>
        <p className="lead soft">Some change how teeth look, others how they work. Most plans use fewer of them than you might expect.</p>
      </div>
      {treatments.map((t) => {
        const dark = t.id === 'implants' || t.id === 'smile-design';
        return (
          <article key={t.id} className={`plate plate-${t.id} ${dark ? 'on-dark' : ''}`} data-tone={dark ? 'dark' : undefined} aria-labelledby={`t-${t.id}`}>
            <div className="container plate-grid">
              <div className="plate-media frame" data-unveil={dark ? undefined : ''}>
                <Picture {...t.image} sizes={SIZES[t.id]} />
              </div>
              <div className="plate-copy">
                <h3 id={`t-${t.id}`} data-lines>{t.name}</h3>
                <p>{t.line}</p>
                <button type="button" className="link" aria-haspopup="dialog" onClick={(e) => { opener.current = e.currentTarget; setOpen(t); }}>
                  <span>Learn more<span className="visually-hidden"> about {t.name}</span></span>
                </button>
              </div>
            </div>
          </article>
        );
      })}
      <TreatmentSheet treatment={open} onClose={() => { setOpen(null); opener.current?.focus({ preventScroll: true }); }} onAsk={onAsk} />
    </section>
  );
}
