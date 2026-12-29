import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useCompact, useReducedMotion } from '../lib/env';
import { AdaptiveDpr, RedrawWhenShown, WarmUp } from './helpers';
import { useModels } from './models';
import { createChampagne, createPorcelain } from './porcelain';
import { Studio } from './Studio';
import { useDrag } from './useDrag';

const PARTS = ['crown', 'abutment', 'implant'] as const;
const { damp, lerp, smootherstep } = THREE.MathUtils;

/** One key pose per chapter. The scroll position blends between neighbours. */
interface Pose { gap: number; yaw: number; pitch: number; scale: number; y: number; key: number; rim: number; glow: number }
const POSES: Pose[] = [
  { gap: 0,    yaw: 0.5, pitch: 0.92, scale: 1.75, y: -0.75, key: 2.4, rim: 1.0, glow: 0.7 },   // reading the surface
  { gap: 1,    yaw: 1.9, pitch: 0.16, scale: 0.86, y: 0.32,  key: 1.7, rim: 3.4, glow: 0.5 },   // the parts apart
  { gap: 0.34, yaw: 3.3, pitch: -0.12, scale: 1.72, y: -0.15, key: 1.1, rim: 5.0, glow: 0.9 },  // the margin, close
  { gap: 0,    yaw: 5.2, pitch: 0.24, scale: 1.02, y: 0.36,  key: 3.0, rim: 1.6, glow: 1.6 },   // together, at rest
];
const at = (t: number, k: keyof Pose) => {
  const f = THREE.MathUtils.clamp(t, 0, 1) * (POSES.length - 1), i = Math.min(Math.floor(f), POSES.length - 2);
  return lerp(POSES[i][k], POSES[i + 1][k], smootherstep(f - i, 0.18, 0.82));
};

interface Props { progress: RefObject<number>; handle: RefObject<HTMLElement | null>; labels: RefObject<HTMLElement | null>; visible: boolean }

function Assembly({ progress, handle, labels }: Omit<Props, 'visible'>) {
  const compact = useCompact(), still = useReducedMotion();
  const models = useModels(PARTS);
  const porcelain = useMemo(createPorcelain, []), metal = useMemo(createChampagne, []);
  const root = useRef<THREE.Group>(null), parts = useRef<(THREE.Group | null)[]>([]), key = useRef<THREE.DirectionalLight>(null), rim = useRef<THREE.DirectionalLight>(null);
  const p = useRef(0), v = useMemo(() => new THREE.Vector3(), []);
  const invalidate = useThree((s) => s.invalidate);
  const drag = useDrag(handle, invalidate);
  useEffect(() => () => { porcelain.material.dispose(); metal.dispose(); }, [porcelain, metal]);

  useEffect(() => { invalidate(); }, [invalidate, compact]);

  useFrame(({ camera, viewport, size }, delta) => {
    if (!root.current) return;
    const dt = Math.min(delta, 0.05);
    // With reduced motion the scene rests on the parts laid out, the pose that explains most.
    p.current = still ? 1 / 3 : damp(p.current, progress.current, 10, dt);
    const t = p.current, d = drag.current;
    if (!d.held) { d.angle += d.velocity * dt; d.velocity *= Math.exp(-3.2 * dt); }
    if (Math.abs(d.velocity) > 0.01) invalidate();
    const gap = at(t, 'gap'), fit = compact ? 1 - 0.12 * gap : 1, unit = compact ? Math.min(viewport.width * 0.05, viewport.height * 0.024) : Math.min(viewport.height * 0.034, viewport.width * 0.0364);
    root.current.scale.setScalar(unit * fit * at(t, 'scale'));
    root.current.position.set(compact ? viewport.width * -0.09 * gap : 0, at(t, 'y') + (compact ? viewport.height * (0.15 - gap * 0.03) : 0), 0);
    root.current.rotation.set(at(t, 'pitch'), at(t, 'yaw') + d.angle, compact ? 0 : -0.05);
    [gap * 6.4, gap * 0.6, gap * -4.6].forEach((y, i) => parts.current[i]?.position.setY(y));
    if (key.current) key.current.intensity = at(t, 'key');
    if (rim.current) rim.current.intensity = at(t, 'rim');
    porcelain.uniforms.uGlow.value = at(t, 'glow');
    // The labels are real text placed over the parts they name.
    const show = THREE.MathUtils.clamp((gap - 0.78) * 5, 0, 1);
    const list = labels.current?.children;
    if (list) root.current.updateWorldMatrix(true, true);
    if (list) for (let i = 0; i < 3; i++) {
      const el = list[i] as HTMLElement, g = parts.current[i];
      if (!g) continue;
      v.set(0, [4, -0.2, -9][i], 0).applyMatrix4(g.matrixWorld).project(camera);
      const edge = unit * fit * at(t, 'scale') * [6.2, 4.2, 3.2][i] * (size.height / viewport.height);
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width + edge}px, ${((1 - v.y) / 2) * size.height}px)`;
      el.style.opacity = String(show);
    }
  });

  return (
    <>
      <directionalLight ref={key} position={[-4, 4, 5]} color="#fff4e4" />
      <directionalLight ref={rim} position={[5, 1.5, -5]} color="#ffcf9a" />
      <group ref={root}>
        {models.map((m, i) => (
          <group key={PARTS[i]} ref={(el) => { parts.current[i] = el; }}>
            <mesh geometry={m.geometry} material={i ? metal : porcelain.material} scale={m.scale} />
          </group>
        ))}
      </group>
    </>
  );
}

export default function CraftScene({ visible, ...props }: Props) {
  const compact = useCompact(), still = useReducedMotion();
  const max = compact ? 1.35 : 1.5;
  return (
    <Canvas
      dpr={[1, max]} frameloop={!visible ? 'never' : still ? 'demand' : 'always'} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 27, position: [0, 0, 9], near: 0.5, far: 30 }} aria-hidden="true" style={{ pointerEvents: 'none' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.95; }}
    >
      <AdaptiveDpr max={max} />
      <Studio mood="night" compact={compact} />
      <Assembly {...props} />
      {!visible && <WarmUp />}
      {still && <RedrawWhenShown visible={visible} />}
    </Canvas>
  );
}
