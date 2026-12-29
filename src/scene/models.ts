import { suspend } from 'suspend-react';
import type { BufferGeometry, Mesh } from 'three';
import { bakeGrain } from './porcelain';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * The models are bundled into lazily loaded script chunks instead of being fetched as .glb files.
 * Some hosts refuse or restrict .glb, and a script is served everywhere.
 */
const sources = {
  molar: () => import('./models/molar.glb?base64'),
  crown: () => import('./models/crown.glb?base64'),
  abutment: () => import('./models/abutment.glb?base64'),
  implant: () => import('./models/implant.glb?base64'),
};
export type ModelName = keyof typeof sources;
export interface Model { geometry: BufferGeometry; scale: number }

async function load(name: ModelName): Promise<Model> {
  const { default: data } = await sources[name]();
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const gltf = await new GLTFLoader().parseAsync(bytes.buffer, '');
  let mesh: Mesh | undefined;
  gltf.scene.traverse((o) => { if ((o as Mesh).isMesh) mesh ??= o as Mesh; });
  if (!mesh) throw new Error(`No mesh in ${name}`);
  if (name === 'molar' || name === 'crown') bakeGrain(mesh.geometry);
  return { geometry: mesh.geometry, scale: mesh.scale.x };
}

/** Suspends until the models are ready. Each one is decoded once and shared. */
export const useModels = (names: readonly ModelName[]) => suspend(() => Promise.all(names.map(load)), ['aurelle-models', ...names]);
