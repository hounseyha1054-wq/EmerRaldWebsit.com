import Reveal from './Reveal';

/** The eyebrow + serif title + ornament used at the top of each section. */
const SectionHeading = ({ eyebrow, title, children, align = 'center' }) => {
  const centered = align === 'center';
  return (
    <Reveal className={`mb-14 ${centered ? 'text-center' : ''}`}>
      <p className="text-gold-300 text-xs tracking-[0.4em] font-semibold mb-4 uppercase">{eyebrow}</p>
      <h2 className="text-4xl sm:text-5xl md:text-6xl font-serif text-white tracking-tight mb-6">{title}</h2>
      <div className={`flex items-center gap-4 ${centered ? 'justify-center' : ''}`}>
        {centered && <div className="h-px w-16 bg-gradient-to-r from-transparent to-gold-400/70" />}
        <div className="w-1.5 h-1.5 rotate-45 bg-gold-400" />
        <div className="h-px w-16 bg-gradient-to-l from-transparent to-gold-400/70" />
      </div>
      {children && (
        <p className={`mt-6 text-zinc-400 text-base max-w-xl leading-relaxed ${centered ? 'mx-auto' : ''}`}>
          {children}
        </p>
      )}
    </Reveal>
  );
};

export default SectionHeading;
