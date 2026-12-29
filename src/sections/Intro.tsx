import { Picture } from '../components/Picture';
import './Intro.css';

export function Intro() {
  return (
    <section id="about" className="intro" aria-labelledby="intro-title">
      <div className="container grid">
        <figure className="intro-photo">
          <div className="frame" data-unveil><Picture src="lamp" width={1060} height={1325} widths={[640, 1060]} sizes="(max-width: 60rem) 100vw, 42vw" alt="An operating lamp in soft window light" /></div>
        </figure>
        <div className="intro-copy">
          <h2 id="intro-title" data-lines>More Than Dentistry. A Different Perspective.</h2>
          <p className="lead">A smile is seen by everyone and understood by very few. We begin with the few minutes most visits leave out: looking properly, and asking what you would like.</p>
          <p className="soft">Modern equipment shows us more than the eye can. Craft decides what to do with it. Between the two sits a conversation, held at your pace, in a room that feels nothing like a waiting room.</p>
        </div>
        <figure className="intro-detail">
          <div className="frame" data-unveil><Picture src="instruments" width={1200} height={900} sizes="(max-width: 60rem) 62vw, 25vw" alt="Six dental instruments hanging in order from their unit" /></div>
        </figure>
      </div>
    </section>
  );
}
