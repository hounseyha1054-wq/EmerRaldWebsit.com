/**
 * Restaurant details shown across the site. Change them here once and the
 * navbar, hero, reservation section and footer all follow.
 */
export const SITE = {
  name: 'Emerald Bistro',
  city: 'Phnom Penh, Cambodia',
  address: '#123 Street 128, Phnom Penh, Cambodia',
  phone: '+855 16 903 850',
  phoneHref: 'tel:+85516903850',
  email: 'Hounseyha1054@gmail.com',
  timeZone: 'Asia/Phnom_Penh',
  /* Opening hours in 24-hour time, keyed by day of week (0 = Sunday). */
  hours: {
    0: { open: 10, close: 23 },
    1: { open: 11, close: 22 },
    2: { open: 11, close: 22 },
    3: { open: 11, close: 22 },
    4: { open: 11, close: 22 },
    5: { open: 11, close: 22 },
    6: { open: 10, close: 23 },
  },
  hoursText: [
    { days: 'Mon – Fri', time: '11:00 AM – 10:00 PM' },
    { days: 'Sat – Sun', time: '10:00 AM – 11:00 PM' },
  ],
  /* Add { label: 'Facebook', url: 'https://…' } entries to show social links
     in the footer. Nothing is shown while this list is empty. */
  socials: [],
};

const hourLabel = (h) => `${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 || h === 24 ? 'AM' : 'PM'}`;

/**
 * Whether the restaurant is open right now, in the restaurant's own time zone.
 * Returns { open: boolean, label: string } such as
 * { open: true, label: 'Open now · until 10:00 PM' }.
 */
export const getOpenStatus = (now = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: SITE.timeZone,
    weekday: 'short',
    hour: 'numeric',
    hour12: false,
  }).formatToParts(now);
  const weekday = parts.find((p) => p.type === 'weekday').value;
  const hour = Number(parts.find((p) => p.type === 'hour').value) % 24;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekday);

  const today = SITE.hours[day];
  if (hour >= today.open && hour < today.close) {
    return { open: true, label: `Open now · until ${hourLabel(today.close)}` };
  }
  if (hour < today.open) {
    return { open: false, label: `Closed · opens ${hourLabel(today.open)}` };
  }
  const tomorrow = SITE.hours[(day + 1) % 7];
  return { open: false, label: `Closed · opens ${hourLabel(tomorrow.open)} tomorrow` };
};

/** Smooth-scroll to a section of the home page by its element id. */
export const scrollToSection = (id) =>
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
