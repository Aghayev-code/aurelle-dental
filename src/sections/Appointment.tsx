import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { treatments } from '../content/site';
import { clearSaved, emptyRequest, ENDPOINT, isoDay, submit, validate, type BookingRequest, type Errors, type Field } from '../lib/booking';
import './Appointment.css';

const ORDER: Field[] = ['name', 'email', 'phone', 'treatment', 'date', 'message'];
const longDate = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export function Appointment({ asked }: { asked: string }) {
  const [v, setV] = useState<BookingRequest>(emptyRequest);
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<'idle' | 'busy' | 'local' | 'sent' | 'failed'>('idle');
  const form = useRef<HTMLFormElement>(null), result = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (asked) setV((o) => ({ ...o, treatment: asked })); }, [asked]);
  useEffect(() => { if (state === 'local' || state === 'sent') result.current?.focus(); }, [state]);

  const set = (k: Field, value: string) => {
    const next = { ...v, [k]: value }; setV(next);
    if (errors[k]) setErrors((e) => ({ ...e, [k]: validate(next)[k] }));
  };
  const blur = (k: Field) => { if (v[k]) setErrors((e) => ({ ...e, [k]: validate(v)[k] })); };
  const send = async (e: FormEvent) => {
    e.preventDefault();
    const found = validate(v); setErrors(found);
    const first = ORDER.find((k) => found[k]);
    if (first) { form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return; }
    setState('busy');
    try { setState(await submit(v)); } catch { setState('failed'); }
  };
  const props = (k: Field) => ({
    id: `f-${k}`, name: k, value: v[k], 'aria-invalid': errors[k] ? true : undefined, 'aria-describedby': errors[k] ? `e-${k}` : undefined,
    onChange: (e: { target: { value: string } }) => set(k, e.target.value), onBlur: () => blur(k),
  });
  const field = (k: Field, label: string, control: ReactNode, optional = false) => (
    <div className={`field field-${k}`}>
      <label htmlFor={`f-${k}`}>{label}{optional && <span className="soft"> (optional)</span>}</label>
      {control}
      {errors[k] && <p id={`e-${k}`} className="field-error">{errors[k]}</p>}
    </div>
  );
  const done = state === 'local' || state === 'sent';

  return (
    <section id="appointment" className="appointment" aria-labelledby="appointment-title">
      <div className="container appointment-grid">
        <div className="appointment-side">
          <h2 id="appointment-title" data-lines>Begin with a conversation.</h2>
          <p className="lead soft">Tell us what brings you here and when you are usually free. A request is not a booking: the clinic would reply to agree a time with you.</p>
          {!ENDPOINT && <p className="demo">This is a demonstration form. What you enter stays in this browser and is not sent to anyone.</p>}
        </div>
        {done ? (
          <div className="receipt">
            <h3 ref={result} tabIndex={-1}>{state === 'sent' ? 'Your request was sent.' : 'Your request was saved in this browser only.'}</h3>
            <p>{state === 'sent' ? 'No appointment has been made yet. The clinic will contact you to agree a time.' : 'No appointment has been made, and no clinic has received it. On a live site, this is what the clinic would see:'}</p>
            <dl>
              <div><dt>Name</dt><dd>{v.name}</dd></div><div><dt>Contact</dt><dd>{v.email}<br />{v.phone}</dd></div>
              <div><dt>Treatment</dt><dd>{v.treatment}</dd></div><div><dt>Preferred date</dt><dd>{longDate(v.date)}</dd></div>
              {v.message && <div><dt>Message</dt><dd>{v.message}</dd></div>}
            </dl>
            <button type="button" className="button button-outline" onClick={() => { clearSaved(); setV(emptyRequest); setState('idle'); }}><span>{state === 'sent' ? 'Start Another Request' : 'Delete and Start Again'}</span></button>
          </div>
        ) : (
          <form ref={form} noValidate onSubmit={send} className="form">
            {field('name', 'Full name', <input {...props('name')} type="text" autoComplete="name" required />)}
            {field('email', 'Email', <input {...props('email')} type="email" inputMode="email" autoComplete="email" required />)}
            {field('phone', 'Phone', <input {...props('phone')} type="tel" autoComplete="tel" required />)}
            {field('treatment', 'Preferred treatment', (
              <select {...props('treatment')} required>
                <option value="" disabled>Choose a treatment</option>
                {treatments.map((t) => <option key={t.id}>{t.name}</option>)}
                <option>Not sure yet</option>
              </select>
            ))}
            {field('date', 'Preferred date', <input {...props('date')} type="date" min={isoDay()} required />)}
            {field('message', 'Message', <textarea {...props('message')} rows={4} />, true)}
            <div className="form-end">
              <button type="submit" className="button button-solid" disabled={state === 'busy'}><span>{state === 'busy' ? 'Sending' : 'Request an Appointment'}</span></button>
              <p className="small soft">Please leave out medical details. See the <a href="./privacy.html">privacy page</a>.</p>
            </div>
            <p role="status" className="form-status">{state === 'failed' && 'The request could not be sent. Your answers are still here, so you can try again.'}</p>
          </form>
        )}
      </div>
    </section>
  );
}
