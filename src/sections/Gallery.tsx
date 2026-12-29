import { useRef, useState, type KeyboardEvent } from 'react';
import { Compare } from '../components/Compare';
import { gallery } from '../content/site';
import './Gallery.css';

export function Gallery() {
  const [i, setI] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const item = gallery[i];
  const key = (e: KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = (i + d + gallery.length) % gallery.length; setI(n); tabs.current[n]?.focus();
  };
  return (
    <section className="gallery" aria-labelledby="gallery-title">
      <div className="container grid">
        <div className="gallery-side">
          <h2 id="gallery-title" data-lines>Smile gallery</h2>
          <div role="tablist" aria-label="Example" className="gallery-tabs" onKeyDown={key}>
            {gallery.map((g, n) => (
              <button key={g.id} ref={(el) => { tabs.current[n] = el; }} type="button" role="tab" id={`tab-${g.id}`} aria-selected={n === i} aria-controls="gallery-panel" tabIndex={n === i ? 0 : -1} onClick={() => setI(n)}>{g.label}</button>
            ))}
          </div>
          <p className="gallery-note">{item.note}</p>
          <p className="demo">Illustrative 3D study models. These are not patients and do not show or promise a clinical result. Real cases can be added with written consent.</p>
        </div>
        <div className="gallery-main" role="tabpanel" id="gallery-panel" aria-labelledby={`tab-${item.id}`}><Compare key={item.id} before={item.before} after={item.after} label={item.label} /></div>
      </div>
    </section>
  );
}
