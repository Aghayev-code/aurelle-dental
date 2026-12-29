import { lazy, useRef } from 'react';
import { Picture } from '../components/Picture';
import { craft } from '../content/site';
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '../lib/motion';
import { SceneFrame } from '../scene/SceneFrame';
import './Craft.css';

const CraftScene = lazy(() => import('../scene/CraftScene'));

/** The signature moment: a crown, a connector and an implant, taken apart and closed again by the scroll. */
export function Craft() {
  const root = useRef<HTMLElement>(null), handle = useRef<HTMLDivElement>(null), labels = useRef<HTMLDivElement>(null), progress = useRef(0);
  useGSAP(() => {
    ScrollTrigger.create({ trigger: root.current, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { progress.current = s.progress; } });
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const beats = gsap.utils.toArray<HTMLElement>('.craft-beat');
      // Each beat owns a quarter of the track and hands over at the same moment the scene changes pose.
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true } });
      beats.forEach((b, i) => {
        const mid = i / (beats.length - 1);
        if (i) tl.fromTo(b, { autoAlpha: 0, y: 44 }, { autoAlpha: 1, y: 0, duration: 0.07 }, mid - 0.13);
        if (i < beats.length - 1) tl.to(b, { autoAlpha: 0, y: -44, duration: 0.07 }, mid + 0.13);
      });
      tl.set({}, {}, 1);
    });
  }, { scope: root });

  return (
    <section ref={root} className="craft" data-tone="dark" aria-labelledby="craft-title">
      <div className="craft-sticky on-dark">
        <SceneFrame className="craft-stage" fallback={<Picture src="assembly" alt="" width={1200} height={1600} className="craft-still" />}>
          {(visible) => <CraftScene progress={progress} handle={handle} labels={labels} visible={visible} />}
        </SceneFrame>
        <div ref={labels} className="craft-labels" aria-hidden="true"><span>Porcelain crown</span><span>Connector</span><span>Implant</span></div>
        <div ref={handle} className="craft-handle" tabIndex={0} role="img" aria-label="A crown, connector and implant in three dimensions. Drag, or use the left and right arrow keys, to turn them." />
        <div className="container craft-copy">
          <h2 id="craft-title" className="visually-hidden">How a restoration comes together</h2>
          {craft.map((c) => <div key={c.title} className="craft-beat"><h3>{c.title}</h3><p className="lead soft">{c.body}</p></div>)}
        </div>
      </div>
    </section>
  );
}
