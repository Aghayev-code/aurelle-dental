import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { hasWebGL } from '../lib/env';

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/**
 * Mounts a 3D scene only when it is close to the viewport and tells it whether it is visible,
 * so an offscreen canvas never spends GPU time. Shows `fallback` without WebGL or after an error.
 */
export function SceneFrame({ className, fallback, eager = false, children }: {
  className?: string; fallback: ReactNode; eager?: boolean; children: (visible: boolean) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(eager);
  const [visible, setVisible] = useState(eager);
  const supported = hasWebGL();

  useEffect(() => {
    const el = ref.current;
    if (!el || !supported) return;
    const nearIO = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); nearIO.disconnect(); } }, { rootMargin: '120% 0px' });
    let on = false;
    const sync = () => setVisible(on && document.visibilityState === 'visible');
    const visIO = new IntersectionObserver(([e]) => { on = e.isIntersecting; sync(); });
    nearIO.observe(el); visIO.observe(el);
    document.addEventListener('visibilitychange', sync);
    return () => { nearIO.disconnect(); visIO.disconnect(); document.removeEventListener('visibilitychange', sync); };
  }, [supported]);

  return (
    <div ref={ref} className={className} data-webgl={supported ? 'on' : 'off'}>
      {supported ? <Boundary fallback={fallback}><Suspense fallback={null}>{near && children(visible)}</Suspense></Boundary> : fallback}
    </div>
  );
}
