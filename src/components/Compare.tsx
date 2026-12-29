import { useState } from 'react';
import { Picture } from './Picture';
import './Compare.css';

/** Before and after on one frame. A native range input gives mouse, touch and keyboard control. */
export function Compare({ before, after, label }: { before: string; after: string; label: string }) {
  const [pos, setPos] = useState(50);
  const pic = { width: 1200, height: 800, sizes: '(max-width: 60rem) 100vw, 66vw' };
  return (
    <div className="compare" style={{ '--pos': `${pos}%` } as React.CSSProperties}>
      <Picture {...pic} src={after} alt={`${label}, model after`} />
      <div className="compare-before"><Picture {...pic} src={before} alt={`${label}, model before`} /></div>
      <span className="compare-tag is-before" style={{ opacity: pos > 16 ? 1 : 0 }}>Before</span>
      <span className="compare-tag is-after" style={{ opacity: pos < 84 ? 1 : 0 }}>After</span>
      <div className="compare-line" aria-hidden="true"><i /></div>
      <input type="range" min={0} max={100} step={1} value={pos} onChange={(e) => setPos(+e.target.value)} aria-label={`${label}: share of the before image shown`} aria-valuetext={`${pos}% before`} />
    </div>
  );
}
