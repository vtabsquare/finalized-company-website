import React, { useRef, useState } from 'react';
import { CalendarCheck, ExternalLink } from 'lucide-react';
import { trackGa4Event } from '../../lib/ga4';
import { trackBusinessEvent } from '../../lib/analyticsService';
import type { Item } from './catalogue';
import { bookingLink } from './logic.mjs';

const inbox = '/seo-intelligence/consult/';
async function post(path: string, data: object) {
  const lead = path.startsWith(inbox);
  const response = await fetch(path, {
    method: 'POST',
    redirect: 'error',
    cache: 'no-store',
    credentials: lead ? 'omit' : 'same-origin',
    signal: AbortSignal.timeout(18000),
    headers: { 'Content-Type': 'application/json', ...(lead ? { 'X-Vtab-Consult': '1' } : {}) },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw Error();
  return response.json();
}

function dateToday() {
  const d = new Date();
  return new Date(d.valueOf() - 60000 * d.getTimezoneOffset()).toISOString().slice(0, 10);
}

function serviceLink(id: string) {
  let urls: Record<string, string> = {};
  try {
    urls = JSON.parse(import.meta.env.VITE_BOOKINGS_SERVICES || '{}') || {};
  } catch {}
  return bookingLink(urls[id]) || bookingLink(import.meta.env.VITE_MICROSOFT_BOOKINGS_URL);
}

export function Booking({ item, lock }: { item: Item; lock: (busy: boolean) => void }) {
  const url = serviceLink(item.id);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [form, setForm] = useState({
    fullName: '',
    workEmail: '',
    companyName: '',
    teamSize: '',
    preferredDate: '',
    time: '',
    timeline: 'Exploring',
    note: '',
    website: '',
  });
  const top = useRef<HTMLDivElement>(null);
  const [review, setReview] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');
  const pending = useRef(false);
  const code = useRef('');
  const field = (key: keyof typeof form) => ({
    name: key,
    required: true,
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm({ ...form, [key]: e.target.value }),
  });
  const when = form.preferredDate + ' · ' + form.time + ' · ' + zone;
  function check() {
    if (
      !form.fullName.trim() ||
      !form.companyName.trim() ||
      !/^\S+@[^@\s]+\.[^@\s]+$/.test(form.workEmail.trim()) ||
      form.website
    )
      return 'Please check your name, company and work email.';
    if (!url && !(new Date(form.preferredDate + 'T' + form.time).valueOf() > Date.now()))
      return 'Choose a future date and time.';
    return '';
  }
  async function send() {
    if (pending.current || sent) return;
    const problem = check();
    if (problem) {
      setError(problem);
      setReview(false);
      return;
    }
    pending.current = true;
    lock(true);
    setBusy(true);
    setError('');
    try {
      const { fullName, workEmail, companyName, preferredDate, teamSize, note, timeline, website } = form;
      const message = [
        'Demo for ' + item.title,
        url
          ? 'Visitor will select a time in Microsoft Bookings. Follow up if no booking arrives.'
          : 'Preferred time: ' + when,
        'Project: ' + timeline,
        note.trim(),
      ]
        .filter(Boolean)
        .join('\n');
      const result = await post('/api/enquiry', {
        fullName: fullName.trim(),
        workEmail: workEmail.trim(),
        companyName: companyName.trim(),
        preferredDate,
        teamSize,
        website,
        referralSource: 'website-ai-agent',
        interestArea: item.title,
        message,
      });
      if (result.received !== true) throw Error();
      setSent(true);
      try {
        trackGa4Event('generate_lead');
        trackBusinessEvent('demo_request');
      } catch {
        /* Analytics must never cause a second submission. */
      }
      try {
        code.current = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
          .replaceAll('+', '-')
          .replaceAll('/', '_')
          .replace(/=+$/, '');
        const { nonce } = await post(inbox + 'challenge', {});
        const lead = await post(inbox + 'send', {
          nonce,
          code: code.current,
          name: fullName.trim(),
          email: workEmail.trim(),
          company: companyName.trim(),
          phone: '',
          timeline,
          topic: item.topic,
          website,
          notice: 'consult-v1',
          consent: true,
          locationConsent: false,
          location: null,
        });
        if (lead.received === true) setReceipt(code.current);
      } catch {
        /* The enquiry was delivered. Never re-send it if inbox sync failed. */
      }
    } catch {
      setError(
        'Delivery could not be confirmed. Check your email before retrying, or contact Information@vtabsquare.com.',
      );
    } finally {
      pending.current = false;
      lock(false);
      setBusy(false);
    }
  }
  React.useEffect(() => {
    top.current?.scrollIntoView({ block: 'start' });
  }, [review, sent]);
  if (sent)
    return (
      <div ref={top} className="va-stack">
        <CalendarCheck color="#5deacc" size={28} />
        <h2>Demo request received</h2>
        <b>{item.title}</b>
        {url ? (
          <>
            <p>
              Choose an available time below. Microsoft will confirm the meeting after you finish booking.
            </p>
            <a href={url} target="_blank" rel="noopener noreferrer">
              Open Microsoft Bookings in a new tab <ExternalLink size={14} />
            </a>
            <iframe
              src={url}
              className="va-calendar"
              title="Microsoft Bookings"
              referrerPolicy="no-referrer"
            />
          </>
        ) : (
          <p>
            Requested for {when}. The team will confirm availability by email. This time is not reserved yet.
          </p>
        )}
        {receipt ? (
          <details>
            <summary>Save your private withdrawal code</summary>
            <code>{receipt}</code>
            <p>
              Use “Withdraw a consultation” in the footer to remove the inbox record. Contact the team
              separately about any scheduled meeting or sent enquiry.
            </p>
          </details>
        ) : (
          <small>
            {busy
              ? 'Saving your follow-up details…'
              : 'For changes or removal, email Information@vtabsquare.com.'}
          </small>
        )}
      </div>
    );
  return (
    <div ref={top} className="va-stack">
      <small>DEMO · {review ? '3 OF 3' : '2 OF 3'}</small>
      <h2>{review ? 'Review your request' : item.title}</h2>
      {review ? (
        <div className="va-stack">
          <b>{item.title}</b>
          <p>
            {form.fullName} · {form.companyName}
            <br />
            {form.workEmail}
            <br />
            {form.teamSize} · {form.timeline}
          </p>
          <p>{url ? 'Next, select your slot in Microsoft Bookings.' : when}</p>
          <p>{form.note}</p>
          <button className="va-primary" disabled={busy} onClick={send}>
            {busy ? 'Sending…' : url ? 'Send and view availability' : 'Send demo request'}
          </button>
          <button
            disabled={busy}
            onClick={() => {
              setError('');
              setReview(false);
            }}
          >
            Edit details
          </button>
        </div>
      ) : (
        <form
          className="va-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const issue = check();
            setError(issue);
            if (!issue) setReview(true);
          }}
        >
          <label>
            Full name
            <input {...field('fullName')} maxLength={100} minLength={2} autoComplete="name" />
          </label>
          <label>
            Work email
            <input {...field('workEmail')} maxLength={254} type="email" autoComplete="email" />
          </label>
          <label>
            Company
            <input {...field('companyName')} maxLength={120} autoComplete="organization" />
          </label>
          <div className="va-grid">
            <label>
              Team size
              <select {...field('teamSize')}>
                <option value="">Select size</option>
                {['1-10 Employees', '10-50 Employees', '50-250 Employees', '250+ Enterprise'].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Project start
              <select {...field('timeline')}>
                <option>Exploring</option>
                <option>Within 30 days</option>
                <option>Within 90 days</option>
              </select>
            </label>
          </div>
          {!url && (
            <>
              <div className="va-grid">
                <label>
                  Preferred date
                  <input type="date" min={dateToday()} {...field('preferredDate')} />
                </label>
                <label>
                  Local time
                  <input type="time" {...field('time')} />
                </label>
              </div>
              <small>{zone} · Subject to confirmation</small>
            </>
          )}
          <label>
            What should we cover? (optional)
            <textarea {...field('note')} required={false} maxLength={700} rows={2} />
          </label>
          <input {...field('website')} required={false} hidden tabIndex={-1} autoComplete="off" />
          <label className="va-consent">
            <input type="checkbox" required />I agree that VTAB Square may contact me about this demo.
          </label>
          <small>
            We send your request to our team and keep your details in our private inbox for up to 90 days.
            Project and timing guide follow-up priority. You can withdraw via the footer.
          </small>
          <button className="va-primary">Review request</button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
