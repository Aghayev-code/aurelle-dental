import { lazy, useCallback, useRef, useState } from 'react';
import { Action } from '../components/Action';
import { Picture } from '../components/Picture';
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '../lib/motion';
import { hasWebGL } from '../lib/env';
import { SceneFrame } from '../scene/SceneFrame';
import { SplitText } from 'gsap/SplitText';
import './Hero.css';

const HeroScene = lazy(() => import('../scene/HeroScene'));
// Fetch the model alongside the scene code, not after it.
if (hasWebGL()) void import('../scene/models/molar.glb?base64').catch(() => {});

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
        onSplit: (s) => gsap.from(s.lines, { yPercent: 130, duration: 0.95, stagger: 0.07, ease: 'expo.out' }),
      });
      gsap.from('.hero-quiet', { opacity: 0, y: 18, duration: 0.6, stagger: 0.06, delay: 0.25, clearProps: 'all' });
      gsap.to('.hero-copy', { yPercent: -14, opacity: 0, ease: 'none', scrollTrigger: { trigger: root.current, start: '12% top', end: '68% top', scrub: true } });
    });
  }, { scope: root });

  return (
    <section ref={root} id="top" className="hero" data-anchor-top="" aria-labelledby="hero-title">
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
          aria-label="A porcelain molar in three dimensions. Drag it, or use the left and right arrow keys, to turn it.">
          {/* The same tooth as a picture stands in until the 3D one is ready, and for good without WebGL. */}
          <Picture src="hero-still" alt="" width={1400} height={1400} widths={[800, 1400]} eager className="hero-still" />
          <SceneFrame eager className="hero-stage" fallback={null}>
            {(visible) => <HeroScene progress={progress} handle={handle} visible={visible} onReady={onReady} />}
          </SceneFrame>
        </div>
      </div>
    </section>
  );
}
