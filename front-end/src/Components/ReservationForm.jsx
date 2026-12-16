import { useState } from 'react';
import { FiClock, FiLock, FiMail, FiMapPin, FiPhone } from 'react-icons/fi';
import axios from 'axios';
import { useNotification } from '../context/NotificationContext';
import { Url_backend } from '../App';
import { useAuth } from '../context/AuthContext';
import { useCookies } from '../context/CookieContext';
import { SITE } from '../lib/site';
import SectionHeading from './SectionHeading';
import Reveal from './Reveal';

const TIME_SLOTS = (() => {
  const slots = [];
  for (let hour = 9; hour < 21; hour++) {
    const s = hour % 12 === 0 ? 12 : hour % 12;
    const sp = hour < 12 ? 'AM' : 'PM';
    const e = (hour + 1) % 12 === 0 ? 12 : (hour + 1) % 12;
    const ep = hour + 1 < 12 ? 'AM' : 'PM';
    slots.push(`${s}:00 ${sp} - ${e}:00 ${ep}`);
  }
  return slots;
})();

const EMPTY = { name: '', email: '', phone: '', date: '', time: TIME_SLOTS[0], guests: '2' };

/* Today's date as YYYY-MM-DD in the visitor's own time zone */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const ReservationForm = ({ onAuthRequired }) => {
  const { isLoggedIn, token, user } = useAuth();
  const { accepted, accept } = useCookies();
  const notify = useNotification();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  /* Fill in what we already know about a guest when they sign in */
  const [prefilledFor, setPrefilledFor] = useState(null);
  const userKey = user?.id || user?.email || null;
  if (userKey !== prefilledFor) {
    setPrefilledFor(userKey);
    if (user) {
      setForm((f) => ({ ...f, name: f.name || user.name || '', email: f.email || user.email || '' }));
    }
  }

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!accepted) { notify.warning('Please accept cookies first.'); return; }
    if (!isLoggedIn) { onAuthRequired(); return; }
    const { name, email, phone, date, time, guests } = form;
    if (!name || !email || !phone || !date) {
      notify.error('Please fill in all required fields');
      return;
    }
    setLoading(true);
    try {
      const response = await axios.post(
        `${Url_backend}/api/reservation/add`,
        { name, email, phone, date, time, guests },
        { headers: { token } }
      );
      if (response.data.success) {
        notify.success(response.data.message || 'Reservation confirmed!');
        setForm({ ...EMPTY, name: user?.name || '', email: user?.email || '' });
      } else {
        notify.error(response.data.message || 'Something went wrong');
      }
    } catch (err) {
      notify.error(err.response?.data?.message || 'Error making reservation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const gated = !accepted || !isLoggedIn;

  const inputClass =
    'w-full px-4 py-3.5 bg-zinc-950/60 border border-zinc-700 hover:border-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl text-white placeholder-zinc-600 outline-none transition-all duration-200 text-sm';
  const labelClass = 'block text-[11px] font-semibold tracking-[0.18em] text-zinc-400 mb-2 uppercase';

  const contactRows = [
    { icon: FiMapPin, label: 'Location', lines: [SITE.name, SITE.address] },
    { icon: FiClock, label: 'Opening hours', lines: SITE.hoursText.map(({ days, time }) => `${days}: ${time}`) },
    { icon: FiPhone, label: 'Phone', lines: [SITE.phone], href: SITE.phoneHref },
    { icon: FiMail, label: 'Email', lines: [SITE.email], href: `mailto:${SITE.email}` },
  ];

  return (
    <section id="reservations" className="relative bg-zinc-950 py-24 sm:py-28 px-5 sm:px-6">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      <div className="max-w-7xl mx-auto">
        <SectionHeading eyebrow="Reserve your evening" title="Dine With Us">
          Tell us when you would like to come and how many of you there will be.
        </SectionHeading>

        <Reveal className="grid grid-cols-1 lg:grid-cols-5 rounded-3xl overflow-hidden border border-zinc-800 shadow-2xl shadow-black/60">
          {/* Form side */}
          <div className="lg:col-span-3 bg-zinc-900 p-7 sm:p-12 relative">
            {/* Shown until cookies are accepted and the guest is signed in */}
            {gated && (
              <div className="absolute inset-0 z-10 backdrop-blur-md bg-zinc-900/80 flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 rounded-full bg-emerald-600/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-2xl mb-5">
                  <FiLock />
                </div>
                <h4 className="text-white font-serif text-2xl mb-2">
                  {!accepted ? 'Cookies required' : 'Sign in to book'}
                </h4>
                <p className="text-zinc-400 text-sm mb-7 max-w-xs leading-relaxed">
                  {!accepted
                    ? 'Reservations are tied to your account, and signing in needs cookies.'
                    : 'You need an account to make a reservation at Emerald Bistro.'}
                </p>
                <button
                  type="button"
                  onClick={!accepted ? accept : onAuthRequired}
                  className="px-8 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-[0.2em] rounded-full transition-all shadow-lg shadow-emerald-950/60"
                >
                  {!accepted ? 'ACCEPT COOKIES' : 'SIGN IN / SIGN UP'}
                </button>
              </div>
            )}

            <h3 className="text-2xl sm:text-3xl font-serif text-white mb-2">Make a Reservation</h3>
            <p className="text-zinc-500 text-sm mb-9">Fill in your details and we'll confirm your table.</p>

            {/* `inert` keeps keyboard focus out of the form while it is covered */}
            <form onSubmit={handleSubmit} className="space-y-5" inert={gated}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="res-name" className={labelClass}>Full name</label>
                  <input id="res-name" value={form.name} onChange={update('name')} type="text" autoComplete="name" placeholder="John Doe" required className={inputClass} />
                </div>
                <div>
                  <label htmlFor="res-email" className={labelClass}>Email address</label>
                  <input id="res-email" value={form.email} onChange={update('email')} type="email" autoComplete="email" placeholder="john@example.com" required className={inputClass} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="res-phone" className={labelClass}>Phone number</label>
                  <input id="res-phone" value={form.phone} onChange={update('phone')} type="tel" autoComplete="tel" placeholder="+855 12 345 678" required className={inputClass} />
                </div>
                <div>
                  <label htmlFor="res-date" className={labelClass}>Date</label>
                  <input id="res-date" value={form.date} onChange={update('date')} type="date" required min={today()} className={`${inputClass} [color-scheme:dark]`} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="res-time" className={labelClass}>Time slot</label>
                  <select id="res-time" value={form.time} onChange={update('time')} className={`${inputClass} field-select`}>
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot} className="bg-zinc-900">{slot}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="res-guests" className={labelClass}>Number of guests</label>
                  <select id="res-guests" value={form.guests} onChange={update('guests')} className={`${inputClass} field-select`}>
                    {[...Array(10)].map((_, i) => (
                      <option key={i + 1} value={i + 1} className="bg-zinc-900">
                        {i + 1} {i === 0 ? 'guest' : 'guests'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full !mt-8 py-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 disabled:cursor-not-allowed text-white text-xs font-bold tracking-[0.2em] rounded-xl transition-all duration-300 shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-3"
              >
                {loading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="31.4 31.4" />
                    </svg>
                    CONFIRMING…
                  </>
                ) : (
                  'CONFIRM RESERVATION'
                )}
              </button>
            </form>
          </div>

          {/* Info side */}
          <div
            id="contact"
            className="lg:col-span-2 bg-gradient-to-br from-emerald-700 via-emerald-800 to-emerald-950 p-7 sm:p-12 relative overflow-hidden"
          >
            <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-emerald-500/20 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full border border-gold-300/15 pointer-events-none" />

            <div className="relative z-10">
              <p className="text-gold-200 text-xs tracking-[0.4em] font-semibold mb-3 uppercase">Visit us</p>
              <h3 className="text-2xl sm:text-3xl font-serif text-white mb-2">Contact &amp; Hours</h3>
              <p className="text-emerald-100/70 text-sm mb-10">We look forward to welcoming you.</p>

              <ul className="space-y-7">
                {contactRows.map(({ icon: Icon, label, lines, href }) => (
                  <li key={label} className="flex gap-4">
                    <span className="flex-shrink-0 w-11 h-11 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-gold-200 text-lg">
                      <Icon />
                    </span>
                    <div className="min-w-0">
                      <p className="text-emerald-200/80 text-[11px] tracking-[0.2em] font-semibold uppercase mb-1">{label}</p>
                      {lines.map((line) =>
                        href ? (
                          <a key={line} href={href} className="block text-white font-medium text-sm hover:text-gold-200 transition-colors break-all">
                            {line}
                          </a>
                        ) : (
                          <p key={line} className="text-white/90 text-sm leading-relaxed">{line}</p>
                        )
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

export default ReservationForm;
