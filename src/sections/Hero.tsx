import { lazy, useCallback, useRef, useState } from 'react';
import { Action } from '../components/Action';
import { Picture } from '../components/Picture';
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '../lib/motion';
import { SceneFrame } from '../scene/SceneFrame';
import { SplitText } from 'gsap/SplitText';
import './Hero.css';

const HeroScene = lazy(() => import('../scene/HeroScene'));

export function Hero() {
  const root = useRef<HTMLElement>(null), handle = useRef<HTMLDivElement>(null), progress = useRef(0);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  useGSAP(() => {
    ScrollTrigger.create({ trigger: root.current, start: 'top top', end: 'bottom top', onUpdate: (s) => { progress.current = s.progress; } });
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      // The one orchestrated entrance: headline, then the quiet parts, while the porcelain turns into the light.
      SplitText.create('.hero h1', {
        type: 'lines', mask: 'lines', autoSplit: true, aria: 'none', linesClass: 'line',
        onSplit: (s) => gsap.from(s.lines, { yPercent: 130, duration: 1.5, stagger: 0.12, delay: 0.15, ease: 'expo.out' }),
      });
      gsap.from('.hero-quiet', { opacity: 0, y: 18, duration: 1.1, stagger: 0.1, delay: 0.75, clearProps: 'all' });
      gsap.to('.hero-copy', { yPercent: -14, opacity: 0, ease: 'none', scrollTrigger: { trigger: root.current, start: '12% top', end: '68% top', scrub: 0.4 } });
    });
  }, { scope: root });

  return (
    <section ref={root} id="top" className="hero" data-anchor-top="" aria-labelledby="hero-title">
      <SceneFrame eager className="hero-stage" fallback={<Picture src="hero-still" alt="" width={1400} height={1400} widths={[800, 1400]} eager className="hero-still" />}>
        {(visible) => <HeroScene progress={progress} handle={handle} visible={visible} onReady={onReady} />}
      </SceneFrame>
      <div className="container hero-inner">
        <div className="hero-copy">
          <p className="hero-quiet hero-brand">Premium cosmetic dentistry and advanced dental care</p>
          <h1 id="hero-title">Confidence Begins With Your Smile.</h1>
          <p className="hero-quiet lead hero-lead">Discover a more thoughtful approach to modern dentistry, where advanced techniques meet exceptional attention to detail.</p>
          <div className="hero-quiet hero-actions">
            <Action href="#treatments">Explore Our Treatments</Action>
            <Action href="#appointment" look="text">Book a Consultation</Action>
          </div>
        </div>
        <div ref={handle} className="hero-handle" tabIndex={0} role="img" data-ready={ready || undefined}
          aria-label="A porcelain molar in three dimensions. Drag it, or use the left and right arrow keys, to turn it." />
      </div>
    </section>
  );
}
