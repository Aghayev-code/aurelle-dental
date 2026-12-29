import { Action } from '../components/Action';
import { contact, nav, social, treatments } from '../content/site';
import './Footer.css';

export function Footer() {
  return (
    <footer id="contact" className="footer on-dark" data-tone="dark" data-anchor-top="" aria-label="Contact and site information">
      <div className="container">
        <div className="footer-top">
          <h2 data-lines>Where Precision Meets the Art of Your Smile.</h2>
          <Action href="#appointment">Book a Consultation</Action>
        </div>
        <div className="footer-grid">
          <div>
            <h3>Contact</h3>
            <dl>{contact.map((c) => <div key={c.label}><dt>{c.label}</dt><dd>{c.value}</dd></div>)}</dl>
          </div>
          <nav aria-label="Footer">
            <h3>Explore</h3>
            <ul>{nav.slice(0, 3).map((n) => <li key={n.href}><Action look="text" href={n.href}>{n.label}</Action></li>)}</ul>
          </nav>
          <div>
            <h3>Treatments</h3>
            <ul>{treatments.map((t) => <li key={t.id}><Action look="text" href={`#t-${t.id}`}>{t.name}</Action></li>)}</ul>
          </div>
          <div>
            <h3>Social</h3>
            <ul>{social.map((s) => <li key={s.label}><a className="link" href={s.href} target="_blank" rel="noreferrer"><span>{s.label}<span className="visually-hidden"> home page, opens in a new tab</span></span></a></li>)}</ul>
            <p className="demo">Placeholder links to each network’s home page.</p>
          </div>
        </div>
        <p className="footer-mark" aria-hidden="true">AURELLE</p>
        <div className="footer-end small">
          <p>© {new Date().getFullYear()} Aurelle Dental. A fictional demonstration brand, not an operating clinic.</p>
          <ul>
            <li><a className="link" href="./privacy.html"><span>Privacy Policy</span></a></li>
            <li><a className="link" href="./terms.html"><span>Terms</span></a></li>
            <li><a className="link" href="https://www.pexels.com/" target="_blank" rel="noreferrer"><span>Photographs: Pexels</span></a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
