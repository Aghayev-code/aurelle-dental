import { useRef } from 'react';
import { Picture } from '../components/Picture';
import { gsap, MOTION_OK, useGSAP } from '../lib/motion';
import './Clinic.css';

export function Clinic() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    // The room opens from a doorway to its full width as you arrive.
    mm.add(`${MOTION_OK} and (min-width: 60.01rem)`, () => {
      gsap.fromTo('.clinic-wide .frame', { clipPath: 'inset(8% 24% 8% 24%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.clinic-wide', start: 'top 85%', end: 'top 12%', scrub: true } });
      gsap.fromTo('.clinic-wide img', { scale: 1.16 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.clinic-wide', start: 'top 85%', end: 'bottom 60%', scrub: true } });
    });
  }, { scope: root });
  return (
    <section ref={root} className="clinic" aria-labelledby="clinic-title">
      <div className="container"><h2 id="clinic-title" data-lines>A clinic that lowers its voice.</h2></div>
      <figure className="clinic-wide">
        <div className="frame"><Picture src="reception" width={1920} height={1097} widths={[800, 1280, 1920]} sizes="100vw" alt="A reception room with a curved fluted desk, pale plaster walls, arched niches and long morning light" /></div>
      </figure>
      <div className="container grid clinic-rooms">
        <div className="clinic-text">
          <p className="lead">Plaster, stone and daylight do most of the work. Nothing flashes, nothing plays on a wall, and the first room you enter has chairs you would choose to sit in.</p>
          <p className="demo">The reception and consultation rooms are computer-generated concepts. The other pictures are licensed stock photographs. Replace them with your own rooms.</p>
        </div>
        <figure className="clinic-consult">
          <div className="frame" data-unveil><Picture src="consult" width={1200} height={1500} sizes="(max-width: 60rem) 84vw, 42vw" alt="Two round chairs at a small stone table in a quiet consultation room" /></div>
          <figcaption>Consultation takes place at a table, not in the chair.</figcaption>
        </figure>
        <figure className="clinic-room">
          <div className="frame" data-unveil><Picture src="chair" width={1800} height={1200} widths={[640, 1200, 1800]} sizes="(max-width: 60rem) 100vw, 58vw" alt="A reclined treatment chair in front of a bright window" /></div>
          <figcaption>Treatment room, planned around natural light.</figcaption>
        </figure>
        <figure className="clinic-lamp">
          <div className="frame" data-unveil><Picture src="print" width={1200} height={900} sizes="(max-width: 60rem) 60vw, 25vw" alt="A framed watercolour of six teeth on a grey wall" /></div>
          <figcaption>A watercolour in the corridor.</figcaption>
        </figure>
      </div>
    </section>
  );
}
