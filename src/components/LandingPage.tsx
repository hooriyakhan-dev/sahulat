import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Droplets,
  Hammer,
  HeartPulse,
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
import { SAHULAT_CREST_PATH, SAHULAT_IMAGES } from './SahulatDefs';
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
    desc: 'Acoustic leak checks, geysers, and RO water filtration sorted fast.',
    img: SAHULAT_IMAGES.plumb,
    route: 'plumbing' as PublicRoute,
  },
  {
    num: '03',
    title: 'Clinical Nursing & GP',
    desc: 'Licensed RNs & physicians for vitals, wound dressing, IV care, and home labs.',
    img: SAHULAT_IMAGES.doc,
    route: 'clinical' as PublicRoute,
  },
  {
    num: '04',
    title: 'Electrician & HVAC',
    desc: 'Wiring, UPS load balancing, and inverter AC tune-ups fixed safely.',
    img: SAHULAT_IMAGES.elec,
    route: 'services' as PublicRoute,
  },
  {
    num: '05',
    title: 'Carpentry & Smart Locks',
    desc: 'Smart door locks, cabinetry, appliance repair, and elder physiotherapy.',
    img: SAHULAT_IMAGES.carpenter,
    route: 'services' as PublicRoute,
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
    Icon: Radio,
    badge: 'Live HTTP Polling',
    title: 'Track Booking by Reference',
    desc: 'Follow Requested → En Route → In Progress → Warranty Issued without WebSockets.',
    cta: 'Track Order',
    route: 'track' as PublicRoute,
  },
  {
    Icon: Stethoscope,
    badge: 'Diagnostic Labs',
    title: 'Plumbing & Clinical Triage',
    desc: 'Run pipe symptom checks or clinical visit prep before dispatching a verified specialist.',
    cta: 'Try Diagnostics',
    route: 'plumbing' as PublicRoute,
  },
];

const TRUST_ROWS = [
  ['Verified providers', 'CNIC and licence checked by admins before anyone accepts a single job.'],
  ['Wallet & Vouchers', 'Top up with JazzCash or Easypaisa, apply SAHULAT10, and get auto-refunds on cancel.'],
  ['Booking tracking', 'Requested, confirmed, en route, in progress, and done — trackable via SHL codes.'],
  ['Health visits', 'Schedule licensed clinical nurses and physiotherapists as easily as a plumber.'],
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
  'Plumber',
  'AC Repair',
  'Sanitization',
  'Clinical Nurse',
  'Physiotherapy',
  'Carpenter',
  'Lab Phlebotomy',
];

export function LandingPage({ setPub }: { setPub: (route: PublicRoute) => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeTrade, setActiveTrade] = useState<TradeTheme>('cleaning');
  const [replayCount, setReplayCount] = useState(0);
  const [brushStrokeKey, setBrushStrokeKey] = useState(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const go = (route: PublicRoute) => {
    setPub(route);
    window.scrollTo(0, 0);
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
      {/* Split Architectural Hero + Interactive Trade Physics Stage Above the Fold */}
      <section className="max-w-7xl mx-auto px-5 pt-6 pb-14 lg:pt-10 lg:pb-16">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 text-left">
            <div className="hs inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-pill-light mb-5">
              <img
                src={SAHULAT_CREST_PATH}
                alt="Sahulat Crest"
                className="h-6 w-auto object-contain mix-blend-multiply"
              />
              <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-wine">
                Verified Home &amp; Health · Pakistan
              </span>
            </div>

            <h1 className="font-display font-extrabold hs text-[clamp(2.7rem,5.4vw,4.6rem)] leading-[1.02] tracking-tight text-ink">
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

            <p className="hs mt-5 text-base md:text-lg text-ink/70 max-w-xl leading-relaxed">
              Dispatch CNIC-verified electricians, acoustic plumbers, 160°C dry-steam cleaning crews, and licensed clinicians across Karachi, Lahore, and Islamabad.
            </p>

            <div className="hs mt-7 flex flex-wrap items-center gap-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => go('cleaning')}
                className="inline-flex items-center gap-2 bg-wine text-cream font-bold text-sm rounded-full px-6 py-3.5 shadow-lg hover:bg-wined transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>Cleaning Brush Studio</span>
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => go('services')}
                className="inline-flex items-center gap-2 bg-ink text-cream font-bold text-sm rounded-full px-6 py-3.5 shadow-lg hover:opacity-90 transition"
              >
                <span>Browse All Services</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => go('clinical')}
                className="inline-flex items-center gap-2 glass-pill-light text-ink font-bold text-sm rounded-full px-5 py-3.5 hover:border-wine transition"
              >
                <HeartPulse className="w-4 h-4 text-wine" />
                <span>Clinical Care</span>
              </motion.button>
            </div>

            <div className="hs mt-8 pt-6 border-t border-ink/10 grid grid-cols-3 gap-4 max-w-md">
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
          <div className="grid md:grid-cols-3 gap-3.5">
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

      {/* Architectural Parallax Photo Reveal */}
      <section className="px-5 pb-14 pt-2">
        <div className="hero-img relative mx-auto max-w-7xl h-[44vh] overflow-hidden rounded-[2.5rem] shadow-2xl border border-ink/10">
          <img
            src={SAHULAT_IMAGES.room}
            alt="Verified Sahulat home and clinical visit"
            className="w-full h-[125%] object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-center justify-between gap-3 text-cream">
            <span className="glass-pill inline-flex items-center gap-2 text-xs font-bold px-4 py-1.5 rounded-full">
              <ShieldCheck className="w-4 h-4 text-gold" />
              <span>CNIC &amp; Licence Verified Professionals · Wallet Auto-Refunds</span>
            </span>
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
