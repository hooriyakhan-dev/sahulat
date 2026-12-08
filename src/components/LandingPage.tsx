import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Copy,
  Droplets,
  FileCheck2,
  GraduationCap,
  Hammer,
  HeartPulse,
  Laptop,
  Package,
  Plus,
  Radio,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Tag,
  Zap,
} from 'lucide-react';
import type { PublicRoute } from './Header';
import {
  SAHULAT_CREST_PATH,
  SAHULAT_GALLERY_CATALOG,
  SAHULAT_IMAGES,
  type SahulatDivisionGroup,
} from './SahulatDefs';
import { TradeHeaderAnimation, type TradeTheme } from './TradeAnimations';

gsap.registerPlugin(ScrollTrigger);

const SHOWCASE_CARDS = [
  {
    num: '01',
    title: 'Cleaning & Steam Brush',
    desc: '160°C dry-vapor decontamination & bristle scrubbing by hospital-trained crews.',
    img: SAHULAT_IMAGES.clean,
    route: 'cleaning' as PublicRoute,
  },
  {
    num: '02',
    title: 'Master Plumber & RO',
    desc: 'Acoustic leak checks, instant/storage geysers, and 5-stage RO water filtration.',
    img: SAHULAT_IMAGES.plumbingGeyser,
    route: 'plumbing' as PublicRoute,
  },
  {
    num: '03',
    title: 'PMDC Doctor & Clinical RN',
    desc: 'Licensed doctors & nurses for vitals, wound dressing, IV care, and lab phlebotomy.',
    img: SAHULAT_IMAGES.doctorVitals,
    route: 'clinical' as PublicRoute,
  },
  {
    num: '04',
    title: 'Solar, HVAC & Electrical',
    desc: 'Breaker audits, hybrid solar UPS setup, and inverter AC cooling tune-ups.',
    img: SAHULAT_IMAGES.electricalSolar,
    route: 'packages' as PublicRoute,
  },
  {
    num: '05',
    title: 'Carpentry & Smart Locks',
    desc: 'Smart door locks, precision cabinetry joinery, appliance overhaul & repair.',
    img: SAHULAT_IMAGES.carpentryCraft,
    route: 'services' as PublicRoute,
  },
  {
    num: '06',
    title: 'Interior Wall Painting',
    desc: 'Low-VOC weather-shield interior coats, crisp drop sheets, and feature walls.',
    img: SAHULAT_IMAGES.paint,
    route: 'services' as PublicRoute,
  },
  {
    num: '07',
    title: 'Beautician & Bridal Salon',
    desc: 'Female aestheticians bringing clinical glow facials & bridal salon prep to your home.',
    img: SAHULAT_IMAGES.beautyBridal,
    route: 'clinical' as PublicRoute,
  },
  {
    num: '08',
    title: 'Sofa & Upholstery Steam',
    desc: 'Deep injection-extraction cleaning for sofas, mattresses, carpets & water tanks.',
    img: SAHULAT_IMAGES.cleaningSofa,
    route: 'cleaning' as PublicRoute,
  },
  {
    num: '09',
    title: 'Home Lab & Elder Physio',
    desc: 'Fasting morning blood draws and DPT orthopedic physiotherapy for seniors.',
    img: SAHULAT_IMAGES.clinicLab,
    route: 'clinical' as PublicRoute,
  },
  {
    num: '10',
    title: 'Quran, Madrasa & Home Tutors',
    desc: 'Online & physical home tuition for Quran Tajweed, Madrasa Hifz, Math, Science & English.',
    img: SAHULAT_IMAGES.eduQuranMadrasa,
    route: 'education' as PublicRoute,
  },
];

const TRADE_DEMOS = [
  {
    theme: 'cleaning' as TradeTheme,
    route: 'cleaning' as PublicRoute,
    Icon: Sparkles,
    label: 'Cleaning Brush',
    eta: '90 min arrival',
    title: '160°C Steam & Brush Sanitization',
    subtitle: 'Move your cursor across this canvas to scrub away surface dust — or launch the Cleaning Studio.',
    img: SAHULAT_IMAGES.clean,
  },
  {
    theme: 'education' as TradeTheme,
    route: 'education' as PublicRoute,
    Icon: GraduationCap,
    label: 'Quran & Tutors',
    eta: 'Online & Home Visit',
    title: 'Education, Quran & Madrasa Academy',
    subtitle: '1-on-1 home tutors, online live tuition, Tajweed Qari/Alima & O-Level Math/Science coaches.',
    img: SAHULAT_IMAGES.eduQuranMadrasa,
  },
  {
    theme: 'plumbing' as TradeTheme,
    route: 'plumbing' as PublicRoute,
    Icon: Droplets,
    label: 'Plumbing Flow',
    eta: '60 min dispatch',
    title: 'Master Plumbing & RO Filtration',
    subtitle: 'Pressurized water waves, acoustic leak tracing, and interactive geyser diagnostics.',
    img: SAHULAT_IMAGES.plumb,
  },
  {
    theme: 'doctor' as TradeTheme,
    route: 'clinical' as PublicRoute,
    Icon: HeartPulse,
    label: 'Doctor & ECG',
    eta: 'Licensed RN 45m',
    title: 'In-Home Clinical Nursing & Vitals',
    subtitle: 'Continuous live ECG waveform, licensed RN visits, and FIRSTCARE Rs 300 promo savings.',
    img: SAHULAT_IMAGES.doc,
  },
  {
    theme: 'beauty' as TradeTheme,
    route: 'clinical' as PublicRoute,
    Icon: Sparkles,
    label: 'Beautician',
    eta: 'Certified Aesthetic',
    title: 'At-Home Beautician & Clinical Facial',
    subtitle: 'Female certified aestheticians bringing sterilized hydration facials & glow care home.',
    img: SAHULAT_IMAGES.facial,
  },
  {
    theme: 'electrical' as TradeTheme,
    route: 'packages' as PublicRoute,
    Icon: Zap,
    label: 'Electrical & HVAC',
    eta: '60 min safety crew',
    title: 'Precision Electrical & Inverter Care',
    subtitle: 'Circuit arc protection, AC turbine tune-ups, and 15% Multi-Trade Smart Bundles.',
    img: SAHULAT_IMAGES.elec,
  },
  {
    theme: 'carpentry' as TradeTheme,
    route: 'track' as PublicRoute,
    Icon: Hammer,
    label: 'Carpentry & Track',
    eta: 'Live HTTP Polling',
    title: 'Carpentry Craft & Live Order Tracking',
    subtitle: 'Blueprint laser alignment, smart locks, and real-time SHL-XXXX booking status.',
    img: SAHULAT_IMAGES.carpenter,
  },
];

const PROMO_VOUCHERS = [
  {
    code: 'SAHULAT10',
    benefit: '10% OFF any service',
    detail: 'Valid on Home Care, Plumbing & Electrical',
    route: 'services' as PublicRoute,
  },
  {
    code: 'EDU20',
    benefit: '20% OFF Tuition & Quran',
    detail: 'Home Tutors, Online Classes & Madrasa Hifz',
    route: 'education' as PublicRoute,
  },
  {
    code: 'CLEAN20',
    benefit: '20% OFF Sanitization',
    detail: 'Use in Cleaning Brush Studio & Steam Visits',
    route: 'cleaning' as PublicRoute,
  },
  {
    code: 'FIRSTCARE',
    benefit: 'Rs 300 OFF Clinical',
    detail: 'Applies to RN Visits, Doctor & Physiotherapy',
    route: 'clinical' as PublicRoute,
  },
];

const PLATFORM_FEATURES = [
  {
    Icon: Sparkles,
    badge: 'Interactive Header',
    title: 'Brush-Wipe Cleaning Studio',
    desc: 'Scrub dust off the live header canvas with your mouse and calculate room-by-room steam quotes.',
    cta: 'Open Cleaning Studio',
    route: 'cleaning' as PublicRoute,
  },
  {
    Icon: Package,
    badge: 'Save up to 15%',
    title: 'Smart Multi-Trade Bundles',
    desc: 'Combine AC tune-ups, deep cleaning, and clinical visits into one custom package.',
    cta: 'Build a Bundle',
    route: 'packages' as PublicRoute,
  },
  {
    Icon: FileCheck2,
    badge: 'Service Passport',
    title: 'Lifetime Home Care History',
    desc: 'Every completed visit logs a permanent Service Passport with work summary, photos & smart maintenance reminders.',
    cta: 'Explore Services',
    route: 'services' as PublicRoute,
  },
  {
    Icon: Radio,
    badge: 'Live HTTP Polling',
    title: 'Track Booking by Reference',
    desc: 'Follow Pending → Confirmed → On the Way → Completed in real time without WebSockets.',
    cta: 'Track Order',
    route: 'track' as PublicRoute,
  },
  {
    Icon: Stethoscope,
    badge: 'Diagnostic Labs',
    title: 'Plumbing & Clinical Triage',
    desc: 'Run interactive price calculator breakdowns and triage checks before dispatching.',
    cta: 'Try Diagnostics',
    route: 'plumbing' as PublicRoute,
  },
];

const TRUST_ROWS = [
  ['Verified providers', 'CNIC and licence checked by admins before anyone accepts a single job.'],
  ['Wallet & Vouchers', 'Top up with JazzCash or Easypaisa, apply SAHULAT10, and get auto-refunds on cancel.'],
  ['Booking tracking', 'Pending, Confirmed, On the Way, In Progress, and Completed — trackable via SHL codes.'],
  ['Service Passport', 'Automatic permanent log of work summaries, before/after photos & relevant maintenance reminders.'],
  ['Digital Warranty', 'Every completed visit issues a printable 30-day warranty certificate with PIN seal.'],
];

const FAQS = [
  [
    'How do I book a service?',
    'Choose a service or trade studio, apply promo codes like SAHULAT10, select urgency, date, slot and address, then pay by Sahulat Wallet, JazzCash, Easypaisa, or cash.',
  ],
  [
    'Are providers verified?',
    'Yes. Every specialist submits CNIC and licence documents and only appears live after admin approval.',
  ],
  [
    'Can I cancel a booking?',
    'Yes, anytime before the specialist starts work. Payments made with Sahulat Wallet are refunded automatically.',
  ],
  [
    'Which cities do you cover?',
    'Karachi, Lahore, and Islamabad — built with Vercel-ready REST APIs and live polling.',
  ],
];

const REVIEWS = [
  ['Plumber arrived within the hour. Wallet payment and PIN verification were effortless.', 'Ayesha K., Karachi'],
  ['Organised clinical home visits and clear payouts with 10% platform commission. It just works.', 'Dr. Sara I., Karachi'],
  ['Steam sanitization left our kitchen spotless — live status updates all along.', 'Hamza S., Lahore'],
];

const MARQUEE_ITEMS = [
  'Electrician',
  'Home Tutors',
  'Quran Teaching',
  'Plumber',
  'Online Tuition',
  'Madrasa Hifz',
  'AC Repair',
  'Sanitization',
  'Clinical Nurse',
  'Physiotherapy',
];

interface LandingPageProps {
  setPub: (route: PublicRoute) => void;
  onEmergency?: () => void;
}

export function LandingPage({ setPub, onEmergency }: LandingPageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeTrade, setActiveTrade] = useState<TradeTheme>('cleaning');
  const [galleryGroup, setGalleryGroup] = useState<'all' | SahulatDivisionGroup>('all');
  const [replayCount, setReplayCount] = useState(0);
  const [brushStrokeKey, setBrushStrokeKey] = useState(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const go = (route: PublicRoute) => {
    setPub(route);
    window.scrollTo(0, 0);
  };

  const triggerEmergency = () => {
    if (onEmergency) onEmergency();
    else go('services');
  };

  const handleCopyVoucher = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    window.setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? null : prev));
    }, 2000);
  };

  const statementWords =
    'From a leaking tap to a post-op vitals check, Sahulat brings verified professionals to your door and clinical care to your calendar.'.split(
      ' '
    );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cleanupMagnet: (() => void) | undefined;

    const ctx = gsap.context(() => {
      const q = (sel: string) => gsap.utils.toArray<HTMLElement>(sel, root);

      gsap.from('.hs', { y: 20, opacity: 0, stagger: 0.07, duration: 0.65, ease: 'power3.out' });
      gsap.from('.hero-img', { clipPath: 'inset(100% 0 0 0)', duration: 0.9, ease: 'power4.inOut' });

      gsap.to('.hero-img img', {
        yPercent: -12,
        ease: 'none',
        scrollTrigger: { trigger: '.hero-img', scrub: true },
      });

      gsap.to('.mq2', { xPercent: -50, repeat: -1, duration: 28, ease: 'none' });
      ScrollTrigger.create({
        onUpdate: (self) =>
          gsap.to('.mqw', {
            skewX: gsap.utils.clamp(-8, 8, self.getVelocity() / -320),
            duration: 0.4,
            overwrite: true,
          }),
      });

      gsap.fromTo(
        '.w',
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.stmt',
            start: 'top 82%',
            end: 'bottom 58%',
            scrub: true,
          },
        }
      );

      const trackEl = root.querySelector('.track') as HTMLElement | null;
      if (trackEl) {
        gsap.to(trackEl, {
          x: () => -(trackEl.scrollWidth - window.innerWidth + 40),
          ease: 'none',
          scrollTrigger: {
            trigger: '.hz',
            pin: true,
            scrub: 0.6,
            end: () => `+=${Math.max(400, trackEl.scrollWidth)}`,
            invalidateOnRefresh: true,
          },
        });
      }

      q('.sc').forEach((card, idx) =>
        gsap.from(card, {
          rotate: idx % 2 ? 3 : -3,
          y: 40,
          ease: 'none',
          scrollTrigger: { trigger: '.hz', start: 'top 80%', end: 'top top', scrub: true },
        })
      );

      q('.st').forEach((el) =>
        gsap.from(el, {
          y: 50,
          opacity: 0,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 62%', scrub: true },
        })
      );

      q('.cnt').forEach((el) => {
        const targetVal = Number(el.dataset.v || '0');
        const suffix = el.dataset.s || '';
        const counter = { n: 0 };
        gsap.to(counter, {
          n: targetVal,
          duration: 1.8,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          onUpdate: () => {
            el.textContent = (targetVal % 1 ? counter.n.toFixed(1) : Math.round(counter.n)) + suffix;
          },
        });
      });

      q('.row').forEach((row) => {
        const line = row.querySelector('.ln');
        const rowText = row.querySelector('.rt');
        if (line) {
          gsap.from(line, {
            scaleX: 0,
            transformOrigin: 'left',
            ease: 'none',
            scrollTrigger: { trigger: row, start: 'top 92%', end: 'top 70%', scrub: true },
          });
        }
        if (rowText) {
          gsap.from(rowText, {
            x: -36,
            opacity: 0,
            ease: 'none',
            scrollTrigger: { trigger: row, start: 'top 92%', end: 'top 68%', scrub: true },
          });
        }
      });

      q('.cta-l').forEach((el) =>
        gsap.from(el, {
          yPercent: 100,
          duration: 0.9,
          ease: 'power4.out',
          scrollTrigger: { trigger: '.cta', start: 'top 78%' },
        })
      );

      const magBtn = root.querySelector('.mag') as HTMLElement | null;
      if (magBtn) {
        const onMove = (ev: MouseEvent) => {
          const rect = magBtn.getBoundingClientRect();
          gsap.to(magBtn, {
            x: (ev.clientX - rect.left - rect.width / 2) * 0.28,
            y: (ev.clientY - rect.top - rect.height / 2) * 0.28,
            duration: 0.35,
          });
        };
        const onLeave = () => gsap.to(magBtn, { x: 0, y: 0, duration: 0.55, ease: 'elastic.out(1, 0.45)' });
        magBtn.addEventListener('mousemove', onMove);
        magBtn.addEventListener('mouseleave', onLeave);
        cleanupMagnet = () => {
          magBtn.removeEventListener('mousemove', onMove);
          magBtn.removeEventListener('mouseleave', onLeave);
        };
      }
    }, rootRef);

    return () => {
      cleanupMagnet?.();
      ctx.revert();
    };
  }, []);

  const Dsp = 'font-display font-bold tracking-tight';
  const currentDemo = TRADE_DEMOS.find((d) => d.theme === activeTrade) || TRADE_DEMOS[0];

  return (
    <div ref={rootRef} className="bg-cream text-ink overflow-x-clip">
      {/* Flagship SAHULAT Frosted-Glass Hero Header Showcase (All Trades Scene) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-5 pt-2 pb-4">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative rounded-[2rem] md:rounded-[2.5rem] overflow-hidden glass-dark border border-white/20 shadow-[0_28px_64px_-16px_rgba(42,7,16,0.34)]"
        >
          <div className="relative h-[220px] sm:h-[310px] md:h-[380px] lg:h-[420px] overflow-hidden">
            <img
              src={SAHULAT_IMAGES.glassBanner}
              alt="Sahulat All-Division Craftsmen & Frosted Brand Showcase"
              className="w-full h-full object-cover object-center scale-[1.01] transition-transform duration-700 hover:scale-[1.03]"
            />
            <div className="glass-sweep absolute inset-0 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0708]/88 via-[#0B0708]/18 to-[#0B0708]/40" />

            {/* Top Floating Header Overlay Pills */}
            <div className="absolute top-3.5 sm:top-5 inset-x-4 sm:inset-x-6 flex flex-wrap items-center justify-between gap-2 z-10">
              <div className="glass-pill inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-cream shadow-lg">
                <img
                  src={SAHULAT_CREST_PATH}
                  alt="Sahulat Crest"
                  className="h-5 w-auto object-contain brightness-0 invert"
                />
                <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.16em] uppercase">
                  All Services · One Platform
                </span>
              </div>

              <button
                type="button"
                onClick={triggerEmergency}
                className="inline-flex items-center gap-2 rounded-full bg-[#1A050A]/85 hover:bg-wine backdrop-blur-xl border border-gold/50 text-cream px-3.5 sm:px-4 py-1.5 text-[11px] sm:text-xs font-bold shadow-xl transition"
              >
                <span className="w-2 h-2 rounded-full bg-[#FF4D6D] emergency-beacon shrink-0" />
                <AlertTriangle className="w-3.5 h-3.5 text-gold shrink-0" />
                <span>60m Emergency Dispatch</span>
              </button>
            </div>

            {/* Bottom Floating Architectural Trade Quick-Nav Strip */}
            <div className="absolute bottom-3.5 sm:bottom-5 inset-x-4 sm:inset-x-6 flex flex-wrap items-end justify-between gap-3 z-10">
              <div className="glass-pill rounded-2xl px-4 py-2.5 text-cream max-w-md backdrop-blur-xl">
                <div className="text-[10px] font-bold uppercase tracking-widest text-gold">
                  Karachi · Lahore · Islamabad
                </div>
                <div className="text-xs sm:text-sm font-semibold text-cream/95 mt-0.5">
                  Verified plumbers, electricians, HVAC, sanitization &amp; clinical doctors on demand.
                </div>
              </div>

              <div className="hidden md:flex items-center gap-1.5">
                {(
                  [
                    ['cleaning', 'Sanitization'],
                    ['plumbing', 'Plumbing'],
                    ['clinical', 'Clinical Care'],
                    ['packages', 'Bundles -15%'],
                  ] as Array<[PublicRoute, string]>
                ).map(([route, label]) => (
                  <button
                    key={route}
                    type="button"
                    onClick={() => go(route)}
                    className="glass-pill hover:bg-cream hover:text-ink text-cream text-xs font-bold px-3.5 py-2 rounded-full transition"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Split Architectural Hero + Interactive Trade Physics Stage Above the Fold */}
      <section className="max-w-7xl mx-auto px-5 pt-4 pb-14 lg:pt-6 lg:pb-16">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 text-left">
            <div className="hs inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-pill-light mb-4">
              <img
                src={SAHULAT_CREST_PATH}
                alt="Sahulat Crest"
                className="h-5 w-auto object-contain mix-blend-multiply"
              />
              <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-wine">
                CNIC &amp; PMDC Verified Fleet · Pakistan
              </span>
            </div>

            <h1 className="font-display font-extrabold hs text-[clamp(2.45rem,4.9vw,4.25rem)] leading-[1.03] tracking-tight text-ink">
              Everyday Care,{' '}
              <span className="relative inline-block font-serif italic font-normal text-wine pr-1">
                Engineered
                <svg
                  key={brushStrokeKey}
                  viewBox="0 0 260 18"
                  fill="none"
                  className="absolute -bottom-1.5 left-0 w-full h-3.5 pointer-events-none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 12 C 65 4, 180 5, 256 11"
                    stroke="#C23A52"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    className="animate-brush-draw"
                  />
                </svg>
              </span>{' '}
              with Trust.
            </h1>

            <p className="hs mt-4 text-sm sm:text-base md:text-lg text-ink/70 max-w-xl leading-relaxed">
              Dispatch background-checked electricians, acoustic plumbers, 160°C dry-steam crews, and licensed clinicians across Karachi, Lahore, and Islamabad.
            </p>

            {/* Structured Hero CTA Stack (No Messy Wrapping) */}
            <div className="hs mt-6 space-y-3 max-w-xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.015, y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => go('cleaning')}
                  className="inline-flex items-center justify-center gap-2 bg-wine text-cream font-bold text-sm rounded-2xl px-5 py-3.5 shadow-lg hover:bg-wined transition"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Cleaning Brush Studio</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.015, y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => go('services')}
                  className="inline-flex items-center justify-center gap-2 bg-ink text-cream font-bold text-sm rounded-2xl px-5 py-3.5 shadow-lg hover:opacity-90 transition"
                >
                  <span>Browse All Services</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </motion.button>
              </div>

              {/* Cohesive Burgundy-Black Glass Emergency 60m Dispatch Bar */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.01, y: -1 }}
                whileTap={{ scale: 0.99 }}
                onClick={triggerEmergency}
                className="w-full rounded-2xl bg-gradient-to-r from-[#1A050A] via-[#5E0B1E] to-[#2A0710] border border-gold/45 text-cream px-4 py-3 flex items-center justify-between gap-3 shadow-xl hover:brightness-110 transition text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-white/10 border border-gold/40 grid place-items-center shrink-0">
                    <AlertTriangle className="w-4 h-4 text-gold" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#FF4D6D] emergency-beacon shrink-0" />
                      <span className="font-display font-bold text-sm">Emergency 60-Min Dispatch</span>
                    </div>
                    <div className="text-[11px] text-cream/75 truncate">
                      Burst pipe, power trip, gas leak or urgent RN visit
                    </div>
                  </div>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-cream text-ink text-xs font-extrabold px-3 py-1.5">
                  <span>Dispatch</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </motion.button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => go('education')}
                  className="inline-flex items-center gap-1.5 glass-pill-light text-ink font-bold text-xs rounded-full px-4 py-2 hover:border-wine transition"
                >
                  <GraduationCap className="w-3.5 h-3.5 text-wine" />
                  <span>Tutors &amp; Quran</span>
                </button>
                <button
                  type="button"
                  onClick={() => go('clinical')}
                  className="inline-flex items-center gap-1.5 glass-pill-light text-ink font-bold text-xs rounded-full px-4 py-2 hover:border-wine transition"
                >
                  <HeartPulse className="w-3.5 h-3.5 text-wine" />
                  <span>Clinical Care</span>
                </button>
                <button
                  type="button"
                  onClick={() => go('track')}
                  className="inline-flex items-center gap-1.5 glass-pill-light text-ink font-bold text-xs rounded-full px-4 py-2 hover:border-wine transition"
                >
                  <Radio className="w-3.5 h-3.5 text-wine" />
                  <span>Live Order Tracker</span>
                </button>
                <button
                  type="button"
                  onClick={() => go('packages')}
                  className="inline-flex items-center gap-1.5 glass-pill-light text-ink font-bold text-xs rounded-full px-4 py-2 hover:border-wine transition"
                >
                  <Package className="w-3.5 h-3.5 text-wine" />
                  <span>Smart Bundles -15%</span>
                </button>
              </div>
            </div>

            <div className="hs mt-7 pt-5 border-t border-ink/10 grid grid-cols-3 gap-4 max-w-md">
              <div>
                <div className="font-mono font-bold text-xl text-wine">4.9 ★</div>
                <div className="text-[11px] font-semibold text-ink/60 mt-0.5">Verified rating</div>
              </div>
              <div>
                <div className="font-mono font-bold text-xl text-ink">12k+</div>
                <div className="text-[11px] font-semibold text-ink/60 mt-0.5">Visits completed</div>
              </div>
              <div className="flex flex-col justify-center">
                <div className="inline-flex items-center gap-1 font-mono font-bold text-sm text-ink">
                  <ShieldCheck className="w-4 h-4 text-wine shrink-0" />
                  <span>30-Day</span>
                </div>
                <div className="text-[11px] font-semibold text-ink/60 mt-0.5">PIN Warranty</div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Trade Physics Stage */}
          <div className="lg:col-span-6 hs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-bold tracking-widest text-wine uppercase">
                Live Trade Physics · Scrub &amp; Explore Stage
              </span>
              <button
                type="button"
                onClick={() => {
                  setBrushStrokeKey((k) => k + 1);
                  setReplayCount((c) => c + 1);
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-wine hover:underline underline-offset-4"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay Brush &amp; Physics</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-3">
              {TRADE_DEMOS.map(({ theme, Icon, label }) => {
                const active = activeTrade === theme;
                return (
                  <button
                    key={theme}
                    type="button"
                    onClick={() => {
                      setActiveTrade(theme);
                      setReplayCount((c) => c + 1);
                    }}
                    className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition ${
                      active ? 'text-cream' : 'glass-pill-light text-ink hover:border-wine'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="hero-trade-pill"
                        className="absolute inset-0 bg-wine rounded-full shadow-md"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10" />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative rounded-[2rem] glass-dark text-cream overflow-hidden min-h-[380px] lg:min-h-[440px] flex items-end shadow-2xl">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentDemo.img}
                  src={currentDemo.img}
                  alt={currentDemo.title}
                  initial={{ opacity: 0.25, scale: 1.03 }}
                  animate={{ opacity: 0.65, scale: 1 }}
                  exit={{ opacity: 0.2 }}
                  transition={{ duration: 0.4 }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-transparent" />
              <TradeHeaderAnimation theme={activeTrade} replayKey={replayCount} />

              {/* Floating Glass Telemetry Badge */}
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="hidden sm:flex items-center gap-2 absolute top-4 left-4 glass-pill text-cream text-[11px] font-bold px-3.5 py-1.5 rounded-full shadow-lg z-10"
              >
                <Clock className="w-3.5 h-3.5 text-gold" />
                <span>{currentDemo.eta}</span>
              </motion.div>

              <div className="relative z-10 p-6 md:p-7 w-full flex flex-wrap items-end justify-between gap-4">
                <div className="max-w-md">
                  <span className="glass-pill inline-flex items-center gap-1.5 text-cream text-[11px] font-bold px-3 py-1 rounded-full">
                    <currentDemo.Icon className="w-3.5 h-3.5 text-gold" />
                    <span>{currentDemo.label}</span>
                  </span>
                  <h2 className={`${Dsp} text-2xl md:text-3xl mt-2.5 leading-tight`}>{currentDemo.title}</h2>
                  <p className="text-cream/80 text-xs md:text-sm mt-1.5 leading-relaxed">{currentDemo.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => go(currentDemo.route)}
                  className="inline-flex items-center gap-1.5 bg-cream/95 backdrop-blur-md text-ink text-xs font-bold rounded-full px-5 py-3 shrink-0 shadow-lg hover:bg-white transition"
                >
                  <span>Open Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 1-Click Promo Voucher Bar */}
      <section className="max-w-7xl mx-auto px-5 pb-8">
        <div className="rounded-3xl glass-surface-strong p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-wine">
              <Tag className="w-4 h-4" />
              <span>Instant Checkout Savings · Server-Verified Promo Codes</span>
            </div>
            <span className="text-xs text-ink/55">Tap any voucher code to copy for checkout</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {PROMO_VOUCHERS.map((v) => {
              const isCopied = copiedCode === v.code;
              return (
                <motion.div
                  key={v.code}
                  whileHover={{ y: -3 }}
                  className="rounded-2xl glass-pill-light p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-wine">{v.code}</div>
                    <div className="font-display font-bold text-base text-ink mt-0.5">{v.benefit}</div>
                    <div className="text-[11px] text-ink/60 truncate">{v.detail}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyVoucher(v.code)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition ${
                        isCopied
                          ? 'bg-emerald-700 text-white'
                          : 'bg-ink text-cream hover:bg-wine'
                      }`}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => go(v.route)}
                      className="text-[11px] font-bold text-wine hover:underline"
                    >
                      Use now →
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Standout Capabilities Bento Grid */}
      <section className="max-w-7xl mx-auto px-5 py-10">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <span className="text-[11px] font-bold tracking-widest text-wine uppercase">
              BUILT FOR SPEED &amp; TRUST
            </span>
            <h2 className={`${Dsp} text-3xl md:text-4xl mt-1`}>Standout Sahulat Capabilities</h2>
          </div>
          <button
            type="button"
            onClick={() => go('packages')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-wine hover:underline underline-offset-4"
          >
            <span>Explore Bundles &amp; Studios</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLATFORM_FEATURES.map(({ Icon, badge, title, desc, cta, route }, idx) => (
            <motion.button
              key={title}
              type="button"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.06 }}
              whileHover={{ y: -5 }}
              onClick={() => go(route)}
              className="text-left glass-surface rounded-3xl p-6 flex flex-col justify-between hover:border-wine hover:shadow-xl transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold tracking-widest uppercase text-wine bg-wine/10 px-2.5 py-1 rounded-full">
                    {badge}
                  </span>
                  <span className="w-9 h-9 rounded-2xl glass-pill-light text-wine grid place-items-center">
                    <Icon className="w-4 h-4" />
                  </span>
                </div>
                <h3 className={`${Dsp} text-xl mt-4 text-ink`}>{title}</h3>
                <p className="text-xs text-ink/65 mt-2 leading-relaxed">{desc}</p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-wine">
                <span>{cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Architectural Crew, Family & Brand Emblem Visual Gallery (Showcasing All Sahulat Imagery) */}
      <section className="px-5 pb-14 pt-2 max-w-7xl mx-auto space-y-5">
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 hero-img relative h-[38vh] min-h-[270px] overflow-hidden rounded-[2.5rem] shadow-2xl border border-ink/10">
            <img
              src={SAHULAT_IMAGES.teamHero}
              alt="Whenever You Need Us — Sahulat Uniformed Crew"
              className="w-full h-[125%] object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-center justify-between gap-3 text-cream">
              <span className="glass-pill inline-flex items-center gap-2 text-xs font-bold px-4 py-1.5 rounded-full">
                <ShieldCheck className="w-4 h-4 text-gold" />
                <span>CNIC &amp; Licence Verified Professionals · Wallet Auto-Refunds</span>
              </span>
            </div>
          </div>
          <div className="lg:col-span-5 relative h-[38vh] min-h-[270px] overflow-hidden rounded-[2.5rem] shadow-2xl border border-ink/10 bg-ink">
            <img
              src={SAHULAT_IMAGES.team}
              alt="All Sahulat trade divisions in uniform"
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 text-cream">
              <div className="text-[11px] font-bold uppercase tracking-widest text-gold">
                7-DIVISION SPECIALIST CREW
              </div>
              <p className="font-display font-bold text-xl mt-1">
                Home Care, Sanitization &amp; Clinical Care
              </p>
              <button
                type="button"
                onClick={() => go('providers')}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-cream underline underline-offset-4 hover:text-gold"
              >
                <span>Inspect verified specialists</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Family Trust Banner + Official Sahulat Emblem Showcase + Division Quick Thumbnails */}
        <div className="grid md:grid-cols-12 gap-5 items-stretch">
          <div className="md:col-span-7 relative min-h-[240px] overflow-hidden rounded-[2.25rem] shadow-xl border border-ink/10 bg-ink group">
            <img
              src={SAHULAT_IMAGES.family}
              alt="Trusted Pakistani families served by Sahulat"
              className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/40 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 text-cream max-w-md">
              <div className="text-[11px] font-bold uppercase tracking-widest text-gold">
                FAMILY-FIRST HOME SAFETY
              </div>
              <h3 className="font-display font-bold text-2xl mt-1 leading-tight">
                Trusted by Families Across Pakistan
              </h3>
              <p className="text-xs text-cream/80 mt-1">
                Verified ID checks, OTP entry gates, and automatic Service Passport history for every household visit.
              </p>
            </div>
          </div>

          <div className="md:col-span-5 rounded-[2.25rem] glass-surface-strong p-5 flex flex-col justify-between">
            <div className="flex items-center gap-4">
              <div className="w-24 h-20 rounded-2xl bg-paper border border-ink/10 p-2 grid place-items-center shrink-0 overflow-hidden">
                <img
                  src={SAHULAT_IMAGES.emblemBanner}
                  alt="Sahulat All Services One Platform Emblem"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-wine">
                  Every Division On Demand
                </div>
                <div className="font-display font-extrabold text-lg text-ink leading-tight mt-0.5">
                  30+ Visual Fleet &amp; Studio Photos
                </div>
                <p className="text-xs text-ink/60 mt-1">
                  Inspect all specialist teams &amp; divisions below.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 mt-4">
              {(
                [
                  [SAHULAT_IMAGES.clean, 'Clean', 'cleaning'],
                  [SAHULAT_IMAGES.plumbingGeyser, 'Plumb/RO', 'plumbing'],
                  [SAHULAT_IMAGES.electricalSolar, 'Solar/AC', 'packages'],
                  [SAHULAT_IMAGES.doctorVitals, 'Doctor', 'clinical'],
                  [SAHULAT_IMAGES.carpentryCraft, 'Wood', 'services'],
                  [SAHULAT_IMAGES.paint, 'Paint', 'services'],
                  [SAHULAT_IMAGES.beautyBridal, 'Bridal', 'clinical'],
                  [SAHULAT_IMAGES.clinicLab, 'Home Lab', 'clinical'],
                ] as Array<[string, string, PublicRoute]>
              ).map(([src, label, route]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => go(route)}
                  className="group relative h-16 rounded-xl overflow-hidden border border-ink/10 bg-ink text-left"
                >
                  <img
                    src={src}
                    alt={label}
                    className="w-full h-full object-cover opacity-85 group-hover:scale-110 transition duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent" />
                  <span className="absolute bottom-1 left-1.5 right-1 text-[10px] font-bold text-cream truncate">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Varied Editorial Section: Education, Home Tutors & Madrasa Showcase */}
        <div className="rounded-[2.25rem] bg-ink text-cream overflow-hidden border border-white/15 shadow-2xl grid lg:grid-cols-12">
          <div className="lg:col-span-6 p-7 sm:p-9 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-gold bg-white/10 px-3 py-1 rounded-full">
                <BookOpen className="w-3.5 h-3.5" />
                <span>NEW DIVISION · ONLINE &amp; HOME TUITION</span>
              </span>
              <h2 className="font-display font-extrabold text-3xl md:text-4xl mt-4 leading-tight">
                Home Tutors, Quran Teaching &amp; Madrasa Education
              </h2>
              <p className="text-sm text-cream/75 mt-3 leading-relaxed">
                Choose flexible <strong>Online Video Classes</strong> or verified <strong>Physical / Home Tutors</strong> for Quran Nazra &amp; Tajweed, Madrasa Hifz, Islamic Studies, Mathematics, Science, English &amp; O-Level/Matric subjects.
              </p>

              <div className="grid grid-cols-2 gap-2.5 mt-5 text-xs">
                {[
                  ['Quran & Tajweed', 'Qari & Qariya scholars'],
                  ['Madrasa Hifz Track', 'Sabaq, Sabqi & Manzil'],
                  ['Online Live Tuition', 'Zoom / Meet board'],
                  ['Math, Science & English', 'O-Level, Matric & Primary'],
                ].map(([label, sub]) => (
                  <div key={label} className="rounded-xl bg-white/10 border border-white/10 px-3 py-2.5">
                    <div className="font-bold text-cream">{label}</div>
                    <div className="text-[11px] text-gold/90 mt-0.5">{sub}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => go('education')}
                className="inline-flex items-center gap-2 bg-cream text-ink font-bold text-xs sm:text-sm rounded-full px-5 py-3 hover:bg-gold transition"
              >
                <GraduationCap className="w-4 h-4 text-wine" />
                <span>Explore Education Studio</span>
              </button>
              <button
                type="button"
                onClick={() => go('provider-register')}
                className="inline-flex items-center gap-2 border border-white/25 text-cream font-bold text-xs sm:text-sm rounded-full px-5 py-3 hover:bg-white/10 transition"
              >
                <Laptop className="w-4 h-4 text-gold" />
                <span>Join as Tutor / Qari</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-3 p-4 bg-black/30">
            {[
              { src: SAHULAT_IMAGES.eduQuranMadrasa, title: 'Quran & Tajweed', tag: 'Online / Home' },
              { src: SAHULAT_IMAGES.eduHomeTutor, title: '1-on-1 Home Tutors', tag: 'Math & Science' },
              { src: SAHULAT_IMAGES.eduOnlineTuition, title: 'Online Tuition', tag: 'Interactive Board' },
              { src: SAHULAT_IMAGES.eduSchoolScience, title: 'School Subjects', tag: 'English & Biology' },
            ].map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => go('education')}
                className="group relative h-44 rounded-2xl overflow-hidden border border-white/10 text-left"
              >
                <img
                  src={item.src}
                  alt={item.title}
                  className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3">
                  <div className="text-xs font-bold text-cream truncate">{item.title}</div>
                  <div className="text-[10px] text-gold truncate">{item.tag}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Complete Filterable 32-Photo Sahulat Division Gallery (Every Image in Action) */}
        <div className="rounded-[2.25rem] glass-surface-strong p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-wine">
                ALL DIVISIONS IN ACTION · LIVE PHOTO ROSTER
              </span>
              <h2 className="font-display font-extrabold text-2xl md:text-3xl mt-0.5">
                Tutors, Quran Scholars, Clinic Doctors, Beauticians, Plumbers &amp; Cleaning Teams
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', 'All Photos (32)'],
                  ['education', 'Education & Quran (5)'],
                  ['clinic', 'Clinic & Lab (5)'],
                  ['beautician', 'Beautician (2)'],
                  ['plumbing', 'Plumbing & RO (3)'],
                  ['electrical', 'Electrical & Solar (4)'],
                  ['cleaning', 'Cleaning (3)'],
                  ['craft', 'Craft & Paint (3)'],
                  ['crew', 'Fleet & Family (7)'],
                ] as Array<['all' | SahulatDivisionGroup, string]>
              ).map(([grp, label]) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setGalleryGroup(grp)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                    galleryGroup === grp
                      ? 'bg-wine text-cream shadow'
                      : 'glass-pill-light text-ink/80 hover:border-wine'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {SAHULAT_GALLERY_CATALOG.filter(
              (item) => galleryGroup === 'all' || item.group === galleryGroup
            ).map((item) => {
              const targetRoute: PublicRoute =
                item.group === 'education'
                  ? 'education'
                  : item.group === 'clinic' || item.group === 'beautician'
                    ? 'clinical'
                    : item.group === 'plumbing'
                      ? 'plumbing'
                      : item.group === 'cleaning'
                        ? 'cleaning'
                        : item.group === 'electrical'
                          ? 'packages'
                          : item.group === 'crew'
                            ? 'providers'
                            : 'services';

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileHover={{ y: -3, scale: 1.01 }}
                  onClick={() => go(targetRoute)}
                  className="group relative h-36 rounded-2xl overflow-hidden bg-ink border border-ink/10 text-left shadow-sm"
                >
                  <img
                    src={item.src}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0708]/92 via-[#0B0708]/20 to-transparent" />
                  <div className="absolute bottom-2.5 left-2.5 right-2.5">
                    <div className="text-[11px] font-bold text-cream leading-tight truncate">
                      {item.label}
                    </div>
                    <div className="text-[10px] text-gold truncate">{item.role}</div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Outlined Skew Marquee */}
      <div className="bg-ink text-cream py-5 overflow-hidden">
        <div className="mqw">
          <div className={`mq2 flex w-max gap-12 ${Dsp} text-5xl md:text-7xl`}>
            {[0, 1].map((dup) => (
              <div key={dup} className="flex gap-12 shrink-0 items-center">
                {MARQUEE_ITEMS.map((item) => (
                  <span key={`${dup}-${item}`} className="flex items-center gap-12">
                    <span style={{ WebkitTextStroke: '1.5px #F2ECE2', color: 'transparent' }}>{item}</span>
                    <Sparkles className="w-7 h-7 text-gold shrink-0" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Scroll-Scrubbed Statement */}
      <section className="stmt max-w-5xl mx-auto px-5 py-24">
        <p className={`${Dsp} text-3xl md:text-6xl leading-[1.15]`}>
          {statementWords.map((word, idx) => (
            <span key={idx} className="w">
              {word}{' '}
            </span>
          ))}
        </p>
      </section>

      {/* Pinned Horizontal Scroll Track */}
      <section className="hz h-screen flex flex-col justify-center overflow-hidden bg-wined text-cream">
        <h2 className={`${Dsp} text-4xl md:text-6xl px-6 mb-8`}>What do you need today?</h2>
        <div className="track flex gap-6 px-6 w-max">
          {SHOWCASE_CARDS.map((card) => (
            <article
              key={card.num}
              className="sc relative w-[78vw] md:w-[420px] h-[56vh] rounded-[2rem] overflow-hidden bg-ink shrink-0 border border-white/10"
            >
              <img
                src={card.img}
                alt={card.title}
                className="absolute inset-0 w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
              <div className={`${Dsp} absolute top-4 left-5 text-7xl text-cream/85`}>{card.num}</div>
              <div className="absolute bottom-5 left-5 right-5">
                <h3 className={`${Dsp} text-3xl`}>{card.title}</h3>
                <p className="text-cream/75 text-sm mt-1">{card.desc}</p>
                <button
                  type="button"
                  onClick={() => go(card.route)}
                  className="mt-3 inline-flex items-center gap-1.5 bg-cream text-ink text-sm font-bold rounded-full px-5 py-2"
                >
                  <span>Open studio</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3 Architectural Steps */}
      <section id="how" className="max-w-5xl mx-auto px-5 py-24">
        <h2 className={`${Dsp} text-4xl md:text-6xl mb-14`}>
          Three steps.
          <br />
          <span className="font-serif italic text-wine font-normal">That is all.</span>
        </h2>
        {[
          ['01', 'Choose', 'Pick a verified home trade, custom Smart Bundle, or licensed clinical visit in your city.'],
          ['02', 'Book & pay', 'Apply promo vouchers like SAHULAT10 and pay by Sahulat Wallet, JazzCash, Easypaisa, or cash.'],
          ['03', 'Track & seal', 'Follow live polling stages until your 4-digit PIN issues a digital 30-day Warranty Certificate.'],
        ].map(([num, title, desc]) => (
          <div key={num} className="st flex gap-6 md:gap-10 items-center py-8 border-t border-ink/20">
            <span className={`${Dsp} text-[5rem] md:text-[7.5rem] leading-none text-wine shrink-0`}>{num}</span>
            <div>
              <h3 className={`${Dsp} text-3xl md:text-5xl`}>{title}</h3>
              <p className="mt-2 text-ink/65 max-w-md">{desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Count-up KPIs */}
      <section className="bg-ink text-cream py-20">
        <div className="max-w-5xl mx-auto px-5 grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            [500, '+', 'Verified specialists'],
            [3, '', 'Cities covered'],
            [4.9, '★', 'Average rating'],
            [12, 'k+', 'Visits completed'],
          ].map(([val, suffix, label]) => (
            <div key={String(label)}>
              <div className={`${Dsp} text-6xl md:text-7xl`}>
                <span className="cnt" data-v={val} data-s={suffix}>
                  0
                </span>
              </div>
              <div className="text-cream/60 text-sm mt-1">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Scroll-Drawn Hairline Trust Rows */}
      <section className="max-w-5xl mx-auto px-5 py-24">
        <h2 className={`${Dsp} text-4xl md:text-6xl mb-10`}>Built to be trusted</h2>
        {TRUST_ROWS.map(([title, desc], idx) => (
          <div key={title} className="row relative py-7 group">
            <div className="ln absolute top-0 left-0 right-0 h-px bg-ink" />
            <div className="rt flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <span className="text-wine font-bold font-mono">0{idx + 1}</span>
              <h3 className={`${Dsp} text-3xl md:text-5xl group-hover:text-wine transition-colors`}>
                {title}
              </h3>
              <p className="text-ink/65 w-full md:w-auto md:ml-auto md:max-w-xs text-sm md:text-base">
                {desc}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Alternating Wine Testimonials */}
      <section className="bg-wine text-cream py-24">
        <div className="max-w-5xl mx-auto px-5 grid gap-10">
          {REVIEWS.map(([quote, author], idx) => (
            <figure key={author} className={idx % 2 ? 'md:text-right' : ''}>
              <blockquote className={`${Dsp} text-2xl md:text-4xl leading-snug`}>“{quote}”</blockquote>
              <figcaption className="mt-2 text-cream/65 text-sm">{author}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-5 py-24">
        <h2 className={`${Dsp} text-4xl md:text-5xl mb-8`}>Questions</h2>
        <div className="space-y-3">
          {FAQS.map(([q, a]) => (
            <details key={q} className="glass-surface rounded-2xl px-5 py-4 group">
              <summary className="font-bold cursor-pointer text-base md:text-lg list-none flex items-center justify-between">
                <span>{q}</span>
                <Plus className="w-5 h-5 text-wine group-open:rotate-45 transition-transform shrink-0" />
              </summary>
              <p className="text-ink/65 mt-2.5 text-sm leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Magnetic CTA */}
      <section className="cta bg-ink text-cream py-28 text-center overflow-hidden">
        <div className="overflow-hidden">
          <h2 className={`cta-l font-display font-extrabold text-5xl md:text-8xl`}>Book your first</h2>
        </div>
        <div className="overflow-hidden">
          <h2 className={`cta-l font-serif italic text-5xl md:text-8xl text-gold font-normal`}>
            service today.
          </h2>
        </div>
        <button
          type="button"
          onClick={() => go('register')}
          className="mag mt-10 inline-flex items-center gap-2 bg-cream text-ink font-bold rounded-full px-9 py-4 text-lg shadow-xl"
        >
          <span>Create free account</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </section>
    </div>
  );
}
