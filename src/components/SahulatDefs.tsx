import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { RotateCcw, Sparkles } from 'lucide-react';
import type { ServiceCategory } from '../types/sahulat';
import { TradeHeaderAnimation, type TradeTheme } from './TradeAnimations';

gsap.registerPlugin(ScrollTrigger);

export const SAHULAT_LOGO_PATH = '/assets/sahulat-logo-alpha.png';
export const SAHULAT_CREST_PATH = '/assets/sahulat-crest.png';

export const SAHULAT_IMAGES = {
  room: '/src/assets/images/hero_sahulat_care_1796539763040.jpg',
  elec: '/src/assets/images/service_electrical_hvac_1796539763164.jpg',
  plumb: '/src/assets/images/service_plumbing_repair_1796539765553.jpg',
  clean: '/src/assets/images/service_deep_sanitization_1796539764001.jpg',
  doc: '/src/assets/images/service_health_visit_1796539763650.jpg',
  carpenter: '/src/assets/images/service_carpentry_craft_1796540221859.jpg',
  appliance: '/src/assets/images/service_appliance_tech_1796540222303.jpg',
  physio: '/src/assets/images/service_elder_physio_1796540222324.jpg',
  team: '/src/assets/images/specialist_team_banner_1796540223355.jpg',
} as const;

export function formatPKR(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-US')}`;
}

export function getServiceImage(title: string, category: ServiceCategory, explicitUrl?: string): string {
  if (explicitUrl) return explicitUrl;
  const lower = title.toLowerCase();
  if (lower.includes('plumb') || lower.includes('geyser') || lower.includes('ro')) {
    return SAHULAT_IMAGES.plumb;
  }
  if (lower.includes('electr') || lower.includes('hvac') || lower.includes('ac')) {
    return SAHULAT_IMAGES.elec;
  }
  if (lower.includes('carpent') || lower.includes('lock') || lower.includes('cabinet')) {
    return SAHULAT_IMAGES.carpenter;
  }
  if (lower.includes('appliance') || lower.includes('washer') || lower.includes('fridge')) {
    return SAHULAT_IMAGES.appliance;
  }
  if (lower.includes('physio') || lower.includes('elder')) {
    return SAHULAT_IMAGES.physio;
  }
  if (category === 'Clinical Health') return SAHULAT_IMAGES.doc;
  if (category === 'Sanitization') return SAHULAT_IMAGES.clean;
  return SAHULAT_IMAGES.room;
}

export function SvgDefs() {
  return (
    <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
      <filter id="rough" x="-5%" y="-15%" width="110%" height="130%">
        <feTurbulence type="fractalNoise" baseFrequency=".02 .08" numOctaves={2} seed={7} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={8} />
      </filter>
      <filter id="rough2">
        <feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves={2} seed={3} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={5} />
      </filter>
    </svg>
  );
}

/**
 * Seamless Sahulat Crest + Brand Lockup using the transparent cropped crest
 * without heavy rectangular boxes.
 */
export function Logo({
  onClick,
  surface = 'light',
  size = 'sm',
}: {
  onClick: () => void;
  surface?: 'light' | 'dark';
  size?: 'sm' | 'lg';
}) {
  if (surface === 'dark') {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group flex items-center gap-3 text-left shrink-0"
        aria-label="Sahulat home"
      >
        <span className="bg-cream rounded-2xl px-4 py-2.5 shadow-xl inline-block transition-transform duration-300 group-hover:scale-105">
          <img
            src={SAHULAT_LOGO_PATH}
            alt="Sahulat — All Services. One Platform."
            className="h-14 w-auto object-contain mix-blend-multiply"
          />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-2.5 text-left shrink-0"
      aria-label="Sahulat home"
    >
      <img
        src={SAHULAT_CREST_PATH}
        alt="Sahulat emblem"
        className={`w-auto object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105 ${
          size === 'lg' ? 'h-12' : 'h-10'
        }`}
      />
      <div className="leading-none">
        <span className={`font-display font-extrabold tracking-tight text-ink ${size === 'lg' ? 'text-2xl' : 'text-[22px]'}`}>
          <span className="text-wine">S</span>ahulat
        </span>
      </div>
    </button>
  );
}

const TRADE_PATHS: Record<string, string> = {
  electrician: 'M13 2L4 14h7l-1 8 9-12h-7z',
  plumber: 'M12 2.7S5 10 5 14.5a7 7 0 0014 0C19 10 12 2.7 12 2.7z',
  ac: 'M12 2v20M4.9 7l14.2 10M4.9 17L19.1 7',
  cleaning: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16v4M17 18h4',
  carpenter: 'M3 17L17 3l4 4L7 21zM8 12l2 2M11 9l2 2',
  gp: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  heart: 'M12 21s-8-5.5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.5-8 11-8 11z',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
};

export function TradeIcon({
  categoryOrTitle,
  className = 'w-6 h-6',
}: {
  categoryOrTitle: string;
  className?: string;
}) {
  const lower = categoryOrTitle.toLowerCase();
  let key = 'shield';
  if (lower.includes('electr') || lower.includes('hvac') || lower.includes('appliance')) key = 'electrician';
  else if (lower.includes('plumb') || lower.includes('geyser')) key = 'plumber';
  else if (lower.includes('clean') || lower.includes('sanitiz') || lower.includes('pest')) key = 'cleaning';
  else if (lower.includes('carpent') || lower.includes('lock')) key = 'carpenter';
  else if (lower.includes('nurs') || lower.includes('lab') || lower.includes('clinical')) key = 'gp';
  else if (lower.includes('physio') || lower.includes('elder')) key = 'heart';

  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={TRADE_PATHS[key]} />
    </svg>
  );
}

export function CursorAndCurtain() {
  return (
    <div
      className="curtain fixed inset-0 z-[70] pointer-events-none bg-wine/90"
      style={{ transform: 'scaleX(0)' }}
    />
  );
}

const THEME_BADGE_LABELS: Record<TradeTheme, string> = {
  cleaning: 'Brush & 160°C Steam Clean Active',
  plumbing: 'Pressurized Pipe & Flow Check Active',
  doctor: 'Live Clinical ECG & Vitals Mode Active',
  electrical: 'Circuit Arc & HVAC Cooling Mode Active',
  carpentry: 'Precision Craft & Laser Mode Active',
  default: 'Verified Marketplace Platform',
};

export function PageHero({
  title,
  sub,
  img,
  compact = false,
  theme = 'default',
  replayKey = 0,
  onReplay,
}: {
  title: string;
  sub: string;
  img: string;
  compact?: boolean;
  theme?: TradeTheme;
  replayKey?: number;
  onReplay?: () => void;
}) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap
        .timeline()
        .fromTo('.pb', { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: 'power3.inOut' })
        .from('.pw', { yPercent: 100, opacity: 0, duration: 0.7, ease: 'power3.out' }, 0.15)
        .from('.ps', { y: 18, opacity: 0, duration: 0.6 }, '-=.35');

      gsap.to('.pimg', {
        yPercent: 14,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          scrub: true,
          start: 'top top',
          end: 'bottom top',
        },
      });
    }, rootRef);

    return () => ctx.revert();
  }, [title, theme, replayKey]);

  return (
    <section ref={rootRef} className="relative bg-ink text-cream overflow-hidden select-none">
      <img alt="" className="pimg absolute inset-0 w-full h-[135%] object-cover opacity-55" src={img} />
      <div className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/60 to-ink/25" />

      <TradeHeaderAnimation theme={theme} replayKey={replayKey} />

      <div className={`relative z-10 max-w-7xl mx-auto px-5 ${compact ? 'pt-10 pb-12' : 'pt-16 pb-20'}`}>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className="glass-pill inline-flex items-center gap-1.5 text-cream text-[11px] font-bold tracking-wider uppercase px-3.5 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-gold" />
            {THEME_BADGE_LABELS[theme]}
          </span>
          {onReplay && (
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-cream bg-wine/85 hover:bg-wine px-3.5 py-1.5 rounded-full transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay animation
            </button>
          )}
        </div>

        <div className="relative inline-block pb-2">
          <div className="overflow-hidden">
            <h1
              className={`pw font-display font-extrabold leading-none tracking-tight ${
                compact ? 'text-[clamp(2.2rem,5vw,3.5rem)]' : 'text-[clamp(2.9rem,8vw,5.6rem)]'
              }`}
            >
              {title}
            </h1>
          </div>
          <div className="pb mt-2 h-1.5 w-full rounded-full bg-gradient-to-r from-gold via-wine to-transparent origin-left" />
        </div>

        <p className="ps mt-4 max-w-xl text-base md:text-lg text-cream/85 font-medium leading-relaxed">
          {sub}
        </p>
      </div>
    </section>
  );
}
