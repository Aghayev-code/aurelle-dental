interface Mounted { set(value: number): void; destroy(): void }
export const figure: { range: [number, number, number]; mount(parts: { stage: HTMLElement; svg: SVGSVGElement; read: HTMLElement }, value: number): Mounted };
export function inject(root: Node): void;
