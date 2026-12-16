import { FiFeather, FiShoppingBag, FiCalendar } from 'react-icons/fi';
import platesImage from '../assets/ui/about-plates.webp';
import drinkImage from '../assets/ui/about-drink.webp';
import Reveal from './Reveal';
import { scrollToSection } from '../lib/site';

const HIGHLIGHTS = [
  {
    icon: FiFeather,
    title: 'Made fresh',
    text: 'Every plate is prepared to order in our kitchen, from pasta and pizza to rice, noodles and chicken.',
  },
  {
    icon: FiShoppingBag,
    title: 'Order online',
    text: 'Build your order from the menu and pay by KHQR with ABA PayWay in a few taps.',
  },
  {
    icon: FiCalendar,
    title: 'Reserve a table',
    text: 'Pick a date, a time slot and your party size, and your table will be waiting.',
  },
];

const About = () => (
  <section id="about" className="relative bg-zinc-950 py-24 sm:py-28 px-5 sm:px-6 overflow-hidden">
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-20 items-center">
      {/* Photos */}
      <Reveal className="relative max-w-xl mx-auto w-full lg:mx-0">
        <div className="absolute -inset-6 rounded-[3rem] bg-emerald-600/10 blur-3xl pointer-events-none" />
        <img
          src={platesImage}
          alt="Small plates served at Emerald Bistro"
          loading="lazy"
          className="relative w-[82%] aspect-[4/3] object-cover rounded-3xl border border-white/10 shadow-2xl shadow-black/60"
        />
        <img
          src={drinkImage}
          alt="A signature iced drink with mint"
          loading="lazy"
          className="absolute -bottom-10 right-0 w-[42%] aspect-[4/5] object-cover rounded-3xl border-4 border-zinc-950 shadow-2xl shadow-black/70"
        />
        <div className="absolute -top-5 right-[12%] bg-zinc-900/90 backdrop-blur border border-gold-400/30 rounded-2xl px-5 py-3 text-center shadow-xl">
          <p className="font-serif text-2xl text-gold-200 leading-none">2024</p>
          <p className="text-[10px] tracking-[0.3em] text-zinc-400 mt-1">ESTABLISHED</p>
        </div>
      </Reveal>

      {/* Story */}
      <div className="pt-8 lg:pt-0">
        <Reveal>
          <p className="text-gold-300 text-xs tracking-[0.4em] font-semibold mb-4 uppercase">Our story</p>
          <h2 className="text-4xl sm:text-5xl font-serif text-white tracking-tight leading-tight mb-6">
            A table in the heart of <span className="italic text-emerald-400">Phnom Penh</span>
          </h2>
          <p className="text-zinc-400 leading-relaxed mb-10 max-w-xl">
            Emerald Bistro has been serving Phnom Penh since 2024 — a celebration of flavour,
            craftsmanship and culture. Come for a relaxed lunch, a long dinner with friends, or
            order ahead and enjoy your favourites your way.
          </p>
        </Reveal>

        <ul className="space-y-6">
          {HIGHLIGHTS.map(({ icon: Icon, title, text }, i) => (
            <Reveal as="li" key={title} delay={i * 120} className="flex gap-5">
              <span className="shrink-0 w-12 h-12 rounded-2xl bg-emerald-600/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400 text-xl">
                <Icon />
              </span>
              <div>
                <h3 className="text-white font-semibold mb-1">{title}</h3>
                <p className="text-zinc-400 text-sm leading-relaxed">{text}</p>
              </div>
            </Reveal>
          ))}
        </ul>

        <Reveal delay={200} className="mt-10">
          <button
            onClick={() => scrollToSection('menu')}
            className="text-gold-300 hover:text-gold-200 text-xs font-bold tracking-[0.22em] border-b border-gold-400/50 hover:border-gold-200 pb-1 transition-colors"
          >
            EXPLORE THE MENU
          </button>
        </Reveal>
      </div>
    </div>
  </section>
);

export default About;
