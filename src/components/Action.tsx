import type { MouseEvent, ReactNode } from 'react';
import { goTo } from '../lib/motion';
import './Action.css';

/** An in-page link. `solid` and `outline` are the only two button looks on the site. */
export function Action({ href, look = 'solid', children, onNavigate, className = '' }: { href: string; look?: 'solid' | 'outline' | 'text'; children: ReactNode; onNavigate?: () => void; className?: string }) {
  const click = (e: MouseEvent) => {
    if (!href.startsWith('#') || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); onNavigate?.(); goTo(href);
  };
  return <a href={href} className={`${look === 'text' ? 'link' : `button button-${look}`} ${className}`} onClick={click}><span>{children}</span></a>;
}
