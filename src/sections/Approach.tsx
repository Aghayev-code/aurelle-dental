import { useRef, useState } from 'react';
import { ArchFigure } from '../components/ArchFigure';
import { approach } from '../content/site';
import { gsap, ScrollTrigger, useGSAP } from '../lib/motion';
import './Approach.css';

export function Approach() {
  const root = useRef<HTMLElement>(null), line = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(0);
  useGSAP(() => {
    gsap.utils.toArray<HTMLElement>('.step').forEach((el, i) =>
      ScrollTrigger.create({ trigger: el, start: 'top 58%', end: 'bottom 58%', onToggle: (s) => s.isActive && setCurrent(i) }));
    gsap.fromTo(line.current, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 58%', end: 'bottom 58%', scrub: true } });
  }, { scope: root });
  return (
    <section ref={root} id="approach" className="approach" aria-labelledby="approach-title">
      <div className="container approach-grid">
        <div className="approach-side">
          <h2 id="approach-title" data-lines>Nothing begins until you understand it.</h2>
          <ArchFigure />
        </div>
        <ol className="steps">
          <span ref={line} className="steps-line" aria-hidden="true" />
          {approach.map((s, i) => (
            <li key={s.title} className="step" data-state={i === current ? 'current' : i < current ? 'past' : 'next'}>
              <span className="step-number" aria-hidden="true">{`0${i + 1}`}</span>
              <div><h3>{s.title}</h3><p>{s.body}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
