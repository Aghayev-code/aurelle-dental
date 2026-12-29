import { useEffect, useRef, useState } from 'react';
import { figure, inject } from '../vendor/dental-arch.js';
import './ArchFigure.css';

/** The Hairline dental arch: a line drawing whose teeth rise under a pointer or a fingertip. */
export function ArchFigure() {
  const stage = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), read = useRef<HTMLSpanElement>(null);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    inject(document);
    const label = document.createElement('span');
    const sync = new MutationObserver(() => { const t = label.textContent ?? ''; read.current!.textContent = t === 'rest' ? '' : t.charAt(0).toUpperCase() + t.slice(1); if (t !== 'rest') setTouched(true); });
    sync.observe(label, { childList: true, characterData: true, subtree: true });
    const mounted = figure.mount({ stage: stage.current!, svg: svg.current!, read: label }, figure.range[1]);
    return () => { sync.disconnect(); mounted.destroy(); };
  }, []);
  return (
    <figure className="arch">
      <div ref={stage} data-hairline="dental-arch" className="arch-stage">
        <svg ref={svg} viewBox="24 24 352 268" role="img" aria-label="Line drawing of a dental arch with fourteen teeth" />
      </div>
      <figcaption className="small soft"><span ref={read} aria-hidden="true" />{!touched && <span className="arch-hint">Pass over the arch to lift a tooth</span>}&nbsp;</figcaption>
    </figure>
  );
}
