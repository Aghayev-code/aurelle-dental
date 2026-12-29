import { Environment, Lightformer } from '@react-three/drei';

/** A photographic softbox set rendered once into an environment map. No HDR download. */
export function Studio({ mood, compact }: { mood: 'day' | 'night'; compact: boolean }) {
  const day = mood === 'day';
  return (
    <Environment resolution={compact ? 128 : 256} frames={1}>
      <color attach="background" args={[day ? '#857d70' : '#0c0b0a']} />
      <Lightformer form="rect" intensity={day ? 9 : 5} color="#fffaf2" position={[-5, 2.4, 2.6]} scale={[1.5, 6, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={day ? 2.2 : 0.5} color="#ffffff" position={[0, 7, 0]} scale={[8, 8, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={day ? 4 : 3.4} color="#ffdcb0" position={[6, 0.5, -3]} scale={[1.2, 8, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={0.02} color="#3a332b" position={[3.4, 0, 4.6]} scale={[2.6, 9, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={day ? 1.1 : 0.15} color="#efe2cf" position={[0, -6, 0]} scale={[10, 10, 1]} target={[0, 0, 0]} />
    </Environment>
  );
}
