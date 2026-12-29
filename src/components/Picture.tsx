import type { CSSProperties } from 'react';
import { asset } from '../lib/env';

interface Props { src: string; alt: string; width: number; height: number; widths?: number[]; sizes?: string; eager?: boolean; className?: string; style?: CSSProperties }

export function Picture({ src, alt, width, height, widths = [640, 1200], sizes = '100vw', eager, className, style }: Props) {
  const url = (w: number) => asset(`img/${src}-${w}.webp`);
  return (
    <img
      src={url(widths[widths.length - 1])} srcSet={widths.map((w) => `${url(w)} ${w}w`).join(', ')} sizes={sizes}
      alt={alt} width={width} height={height} loading={eager ? 'eager' : 'lazy'} decoding="async" className={className} style={style} draggable={false}
    />
  );
}
