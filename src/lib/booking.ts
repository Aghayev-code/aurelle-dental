export interface BookingRequest { name: string; email: string; phone: string; treatment: string; date: string; message: string }
export type Field = keyof BookingRequest;
export type Errors = Partial<Record<Field, string>>;

export const emptyRequest: BookingRequest = { name: '', email: '', phone: '', treatment: '', date: '', message: '' };
export const ENDPOINT: string | undefined = import.meta.env.VITE_BOOKING_ENDPOINT || undefined;
const KEY = 'aurelle-demo-request';

/** Local calendar date as yyyy-mm-dd, the format a date input uses. */
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function validate(v: BookingRequest, today = isoDay()): Errors {
  const e: Errors = {};
  if (v.name.trim().split(/\s+/).filter(Boolean).length < 2) e.name = 'Enter your first and last name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Enter an email address such as name@example.com.';
  const digits = v.phone.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15 || /[^\d\s()+.-]/.test(v.phone)) e.phone = 'Enter a phone number with 7 to 15 digits.';
  if (!v.treatment) e.treatment = 'Choose a treatment, or “Not sure yet”.';
  if (!v.date) e.date = 'Choose a preferred date.';
  else if (v.date < today) e.date = 'Choose today or a later date.';
  else if (new Date(`${v.date}T12:00`).getDay() === 0) e.date = 'The demo clinic is closed on Sundays. Choose another day.';
  if (v.message.length > 600) e.message = 'Keep the message under 600 characters.';
  return e;
}

/** Sends to VITE_BOOKING_ENDPOINT when configured. Otherwise the request stays in this browser. */
export async function submit(v: BookingRequest): Promise<'sent' | 'local'> {
  if (ENDPOINT) {
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
    if (!r.ok) throw new Error(`Request failed with status ${r.status}`);
    return 'sent';
  }
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: nothing is stored */ }
  return 'local';
}
export const clearSaved = () => { try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } };
