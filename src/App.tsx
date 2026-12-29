import { useState } from 'react';
import { Header } from './components/Header';
import { useReveals, useSmoothScroll } from './lib/motion';
import { Appointment } from './sections/Appointment';
import { Approach } from './sections/Approach';
import { Clinic } from './sections/Clinic';
import { Craft } from './sections/Craft';
import { Footer } from './sections/Footer';
import { Gallery } from './sections/Gallery';
import { Hero } from './sections/Hero';
import { Intro } from './sections/Intro';
import { Team } from './sections/Team';
import { Treatments } from './sections/Treatments';
import { Words } from './sections/Words';

/** Rendered last, so its triggers are measured after every section has added its own. */
function PageMotion() { useSmoothScroll(); useReveals(); return null; }

export function App() {
  const [asked, setAsked] = useState('');
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <main id="main">
        <Hero /><Intro /><Treatments onAsk={setAsked} /><Craft /><Clinic /><Approach /><Gallery /><Team /><Words /><Appointment asked={asked} />
      </main>
      <Footer />
      <Header />
      <PageMotion />
    </>
  );
}
