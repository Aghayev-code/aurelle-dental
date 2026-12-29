import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles';
import './legal.css';

const pages = {
  privacy: {
    title: 'Privacy Policy',
    intro: 'This page describes what this demonstration site actually does. A real clinic must replace it with a policy reviewed for its own country and systems.',
    parts: [
      ['What you enter', 'The appointment form checks your answers on your own device. If no booking service is connected, your answers are saved in this browser only, so you can see how the form works. You can delete them with the button shown after you submit.'],
      ['What is sent', 'In demonstration mode nothing you type is sent anywhere. If the owner of this site connects a booking service, form answers go to that service, and this page must name it.'],
      ['Cookies and tracking', 'The site sets no cookies and contains no analytics, advertising or tracking code. Fonts, images and 3D models are served with the site itself.'],
      ['Before going live', 'A clinic handles health data. It should add its legal name and contact details, its lawful basis for processing, how long it keeps records, and how patients can see, correct or erase their data.'],
    ],
  },
  terms: {
    title: 'Terms',
    intro: 'Aurelle Dental is a fictional brand created to demonstrate a website. There is no clinic, no dental team and no service to buy.',
    parts: [
      ['No medical advice', 'Treatment descriptions are general information. They cannot replace an examination by a licensed dentist, and nothing here promises a result.'],
      ['No appointments', 'Sending the form does not create a booking or any agreement. The page says so when you submit it.'],
      ['Images', 'Tooth models, study models, the reception and the consultation room are computer-generated. Photographs of rooms and equipment come from Pexels under its licence. None of them shows a patient of Aurelle Dental.'],
      ['Before going live', 'A clinic should replace this page with its own terms, including cancellation, fees, complaints and the authority that regulates it.'],
    ],
  },
} as const;
const page = pages[document.body.dataset.page as keyof typeof pages] ?? pages.terms;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <header className="container legal-head"><a className="legal-logo" href="./index.html" aria-label="Aurelle Dental, home">AURELLE</a><a className="legal-back" href="./index.html">Back to the site</a></header>
    <main className="container legal">
      <h1>{page.title}</h1>
      <p className="lead">{page.intro}</p>
      {page.parts.map(([h, t]) => <section key={h}><h2>{h}</h2><p>{t}</p></section>)}
    </main>
  </StrictMode>,
);
