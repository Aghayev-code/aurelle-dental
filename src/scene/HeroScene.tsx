import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useCompact, useReducedMotion } from '../lib/env';
import { AdaptiveDpr, RedrawWhenShown } from './helpers';
import { useModels } from './models';
import { createPorcelain } from './porcelain';
import { Studio } from './Studio';
import { useDrag } from './useDrag';

const MODEL = ['molar'] as const;
const { damp } = THREE.MathUtils;
const mix = THREE.MathUtils.lerp;
const ease = (t: number) => 1 - Math.pow(1 - THREE.MathUtils.clamp(t, 0, 1), 4);

interface Props { progress: RefObject<number>; handle: RefObject<HTMLElement | null>; visible: boolean; onReady: () => void }

function Shadow({ mesh }: { mesh: RefObject<THREE.Mesh | null> }) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d')!; const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(6,16,13,.8)'); r.addColorStop(0.32, 'rgba(6,16,13,.46)'); r.addColorStop(0.68, 'rgba(6,16,13,.12)'); r.addColorStop(1, 'rgba(6,16,13,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh ref={mesh} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Tooth({ progress, handle, onReady }: Omit<Props, 'visible'>) {
  const compact = useCompact();
  const still = useReducedMotion();
  const [source] = useModels(MODEL);
  const porcelain = useMemo(createPorcelain, []);
  const rig = useRef<THREE.Group>(null), spin = useRef<THREE.Group>(null), shadow = useRef<THREE.Mesh>(null);
  const born = useRef(-1), pointer = useRef({ x: 0, y: 0 }), p = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  const drag = useDrag(handle, invalidate);

  useEffect(() => () => porcelain.material.dispose(), [porcelain]);
  useEffect(() => { onReady(); invalidate(); }, [onReady, invalidate]);
  useEffect(() => {
    if (still || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const move = (e: PointerEvent) => { pointer.current.x = (e.clientX / innerWidth) * 2 - 1; pointer.current.y = (e.clientY / innerHeight) * 2 - 1; };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, [still]);

  useFrame(({ clock, camera, viewport, size: screen }, delta) => {
    if (!rig.current || !spin.current || !shadow.current) return;
    const dt = Math.min(delta, 0.05), now = clock.elapsedTime;
    if (born.current < 0) born.current = now;
    const enter = still ? 1 : ease((now - born.current) / 2.6);
    p.current = still ? 0 : damp(p.current, progress.current, 6, dt);
    const t = p.current, turn = THREE.MathUtils.smootherstep(t, 0, 1);

    const d = drag.current;
    if (!d.held) { d.angle += d.velocity * dt; d.velocity *= Math.exp(-3.2 * dt); }
    if (Math.abs(d.velocity) > 0.01) invalidate();

    const { width: w, height: h } = viewport;
    // The layout decides where the sculpture stands: it fills the free cell of the hero grid.
    const cell = handle.current, unit = h / screen.height;
    const cw = (cell?.offsetWidth ?? screen.width) * unit, ch = (cell?.offsetHeight ?? screen.height) * unit;
    const inner = cell?.offsetParent as HTMLElement | null;
    const cx = ((inner?.offsetLeft ?? 0) + (cell?.offsetLeft ?? 0) + (cell?.offsetWidth ?? 0) / 2 - screen.width / 2) * unit;
    const cy = -((cell?.offsetTop ?? 0) + (cell?.offsetHeight ?? 0) / 2 - screen.height / 2) * unit;
    const size = compact ? Math.min(ch * 0.042, cw * 0.052) : Math.min(ch * 0.0355, cw * 0.042);
    const x = cx, y = cy + ch * (compact ? 0.06 : 0.04);
    const float = still ? 0 : Math.sin(now * 0.75) * 0.045;
    // Scroll tips the biting surface towards the camera and draws the sculpture to the centre.
    rig.current.position.set(mix(x, compact ? 0 : w * 0.03, turn), mix(y, h * -0.02, turn) + float - (1 - enter) * 0.9, turn * 1.2);
    rig.current.scale.setScalar(size * mix(0.94, 1, enter) * mix(1, compact ? 1.45 : 1.32, turn));
    const s = spin.current.rotation;
    const px = compact ? 0 : pointer.current.x, py = compact ? 0 : pointer.current.y;
    s.x = damp(s.x, mix(0.36, 1.32, turn) + py * 0.1, 5, dt); if (still) s.x = mix(0.36, 1.32, turn);
    s.z = mix(-0.17, 0, turn);
    const base = 0.62 + (1 - enter) * -1.5 + turn * 2.1 + (still ? 0 : Math.sin(now * 0.22) * 0.12);
    spin.current.userData.y = still ? 0 : damp(spin.current.userData.y ?? 0, px * 0.34, 4, dt);
    s.y = base + spin.current.userData.y + d.angle;

    camera.position.set(px * 0.12, 0.1 - py * 0.08, mix(9.4, 9, enter)); camera.lookAt(0, 0, 0);
    porcelain.uniforms.uGlow.value = mix(0.9, 1.7, turn) * enter;
    const sh = shadow.current; sh.position.set(rig.current.position.x + 0.12, cy - ch * (compact ? 0.42 : 0.42), 0);
    sh.scale.set(size * (17 - float * 30), size * (17 - float * 30), 1);
    (sh.material as THREE.MeshBasicMaterial).opacity = enter * (1 - turn * 1.4) * (0.9 - float * 3);
  });

  return (
    <>
      <Shadow mesh={shadow} />
      <group ref={rig}><group ref={spin}>
        <group position-y={2.9}>
          <mesh geometry={source.geometry} material={porcelain.material} scale={source.scale} />
        </group>
      </group></group>
    </>
  );
}

export default function HeroScene({ progress, handle, visible, onReady }: Props) {
  const compact = useCompact();
  const still = useReducedMotion();
  const max = compact ? 1.5 : 1.75;
  return (
    <Canvas
      dpr={[1, max]} frameloop={!visible ? 'never' : still ? 'demand' : 'always'}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 27, position: [0, 0.1, 9], near: 0.5, far: 30 }} aria-hidden="true" style={{ pointerEvents: 'none' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.98; }}
    >
      <AdaptiveDpr max={max} />
      <Studio mood="day" compact={compact} />
      <directionalLight position={[-4.5, 5, 4]} intensity={1.7} color="#fff6e8" />
      <directionalLight position={[5, 1, -4]} intensity={1.2} color="#ffd9ac" />
      <Tooth progress={progress} handle={handle} onReady={onReady} />
      {still && <RedrawWhenShown visible={visible} />}
    </Canvas>
  );
}
