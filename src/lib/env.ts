import { useSyncExternalStore } from 'react';

function mediaStore(query: string) {
  const mq = window.matchMedia(query);
  return {
    subscribe: (cb: () => void) => { mq.addEventListener('change', cb); return () => mq.removeEventListener('change', cb); },
    get: () => mq.matches,
  };
}
const reduced = mediaStore('(prefers-reduced-motion: reduce)');
const compact = mediaStore('(max-width: 60rem)');
export const useReducedMotion = () => useSyncExternalStore(reduced.subscribe, reduced.get);
export const useCompact = () => useSyncExternalStore(compact.subscribe, compact.get);
export const prefersReducedMotion = () => reduced.get();

let webgl: boolean | undefined;
/** True when the browser can create a WebGL2 context. `?webgl=off` forces the fallback for testing. */
export function hasWebGL(): boolean {
  if (webgl !== undefined) return webgl;
  if (new URLSearchParams(location.search).get('webgl') === 'off') return (webgl = false);
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    webgl = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { webgl = false; }
  return webgl;
}

export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
