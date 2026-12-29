import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';

/** Lowers the pixel ratio on devices that cannot hold their frame rate. */
export function AdaptiveDpr({ max }: { max: number }) {
  const setDpr = useThree((s) => s.setDpr);
  return (
    <PerformanceMonitor
      factor={1} flipflops={3} onFallback={() => setDpr(1)}
      onChange={({ factor }) => setDpr(Math.min(window.devicePixelRatio, 0.9 + (max - 0.9) * factor))}
    />
  );
}

/** With reduced motion the scenes render on demand: a few frames when they appear, then none. */
export function RedrawWhenShown({ visible }: { visible: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!visible) return;
    const timers = [0, 80, 300, 900].map((ms) => setTimeout(() => invalidate(), ms));
    return () => timers.forEach(clearTimeout);
  }, [visible, invalidate]);
  return null;
}
