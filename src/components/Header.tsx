import { useEffect, useRef, useState } from 'react';
import { nav } from '../content/site';
import { gsap, goTo, lockScroll, ScrollTrigger, useGSAP } from '../lib/motion';
import { prefersReducedMotion } from '../lib/env';
import { Action } from './Action';
import './Header.css';

export function Header() {
  const bar = useRef<HTMLElement>(null), menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');

  useGSAP(() => {
    const el = bar.current!;
    // Colour follows the section under the bar.
    gsap.utils.toArray<HTMLElement>('[data-tone="dark"]').forEach((s) =>
      ScrollTrigger.create({ trigger: s, start: 'top 40px', end: 'bottom 40px', onToggle: (self) => el.classList.toggle('is-dark', self.isActive) }));
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => {
      el.classList.toggle('is-stuck', self.scroll() > 40);
      el.classList.toggle('is-away', self.direction === 1 && self.scroll() > innerHeight * 0.7);
    } });
    nav.forEach(({ href }) => {
      const s = document.querySelector(href);
      if (s) ScrollTrigger.create({ trigger: s, start: 'top 45%', end: 'bottom 45%', onToggle: (self) => setActive((a) => (self.isActive ? href : a === href ? '' : a)) });
    });
  });

  const show = () => {
    menu.current!.showModal(); setOpen(true); lockScroll(true);
    if (!prefersReducedMotion()) {
      gsap.fromTo(menu.current, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.75, ease: 'expo.inOut' });
      gsap.fromTo('.menu-links li, .menu-foot', { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.06, delay: 0.3 });
    }
  };
  const hide = (then?: () => void) => {
    const done = () => { menu.current?.close(); setOpen(false); lockScroll(false); then?.(); };
    if (prefersReducedMotion()) return done();
    gsap.to(menu.current, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.5, ease: 'expo.inOut', onComplete: done });
  };
  useEffect(() => {
    const mq = matchMedia('(min-width: 60.01rem)');
    const close = () => { if (mq.matches && menu.current?.open) { menu.current.close(); setOpen(false); lockScroll(false); } };
    mq.addEventListener('change', close);
    return () => mq.removeEventListener('change', close);
  }, []);

  const logo = <a className="logo" href="#top" aria-label="Aurelle Dental, back to top" onClick={(e) => { e.preventDefault(); if (menu.current?.open) hide(() => goTo('#top')); else goTo('#top'); }}>AURELLE<small>Dental</small></a>;
  return (
    <header ref={bar} className="header">
      <div className="container header-row">
        {logo}
        <nav aria-label="Main" className="header-nav">
          {nav.map((n) => (
            <a key={n.href} href={n.href} aria-current={active === n.href ? 'true' : undefined} onClick={(e) => { e.preventDefault(); goTo(n.href); }}>{n.label}</a>
          ))}
        </nav>
        <Action href="#appointment" look="outline" className="header-cta">Book a Consultation</Action>
        <button type="button" className="menu-toggle" aria-haspopup="dialog" aria-expanded={open} onClick={show}><span>Menu</span></button>
      </div>
      <dialog ref={menu} className="menu on-dark" aria-label="Menu" onCancel={(e) => { e.preventDefault(); hide(); }}>
        <div className="container header-row">
          {logo}
          <button type="button" className="menu-toggle" onClick={() => hide()}><span>Close</span></button>
        </div>
        <div className="container menu-body">
          <ul className="menu-links">
            {nav.map((n) => <li key={n.href}><a href={n.href} onClick={(e) => { e.preventDefault(); hide(() => goTo(n.href)); }}>{n.label}</a></li>)}
          </ul>
          <div className="menu-foot">
            <a className="button button-solid" href="#appointment" onClick={(e) => { e.preventDefault(); hide(() => goTo('#appointment')); }}><span>Book a Consultation</span></a>
            <p className="demo">Aurelle Dental is a fictional clinic made to demonstrate this website.</p>
          </div>
        </div>
      </dialog>
    </header>
  );
}
