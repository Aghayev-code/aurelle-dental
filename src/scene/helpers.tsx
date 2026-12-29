import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';

/** Lowers the pixel ratio on devices that cannot hold their frame rate. */
export function AdaptiveDpr({ max }: { max: number }) {
  const setDpr = useThree((s) => s.setDpr);
  return (
    <PerformanceMonitor
      factor={1} ms={200} iterations={4} step={0.34} flipflops={3} onFallback={({ factor }) => setDpr(0.65 + (max - 0.65) * factor)}
      onChange={({ factor }) => setDpr(Math.min(window.devicePixelRatio, 0.65 + (max - 0.65) * factor))}
    />
  );
}

/** Draws one frame while the scene is still offscreen, so shaders are compiled before the reader arrives. */
export function WarmUp() {
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    const id = setTimeout(() => advance(0.016), 60);
    return () => clearTimeout(id);
  }, [advance]);
  return null;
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
