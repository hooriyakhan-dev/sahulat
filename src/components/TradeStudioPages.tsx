import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Droplets,
  GraduationCap,
  HeartPulse,
  Laptop,
  MapPin,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  BookingStatus,
  BookingRecord,
  EducationClassMode,
  PublicProvider,
  PublicUser,
  ServiceItem,
} from '../types/sahulat';
import { BookModal, ServiceDetailModal, type InitialBookingCalculator } from './PublicPages';
import { buildWhatsAppUrl } from './FloatingWhatsApp';
import { formatPKR, getServiceImage, PageHero, SAHULAT_IMAGES } from './SahulatDefs';
import { InteractiveCleanWidget } from './TradeAnimations';

interface StudioCommonProps {
  services: ServiceItem[];
  providers?: PublicProvider[];
  user: PublicUser | null;
  token: string | null;
  city: string;
  walletBalance: number;
  onRequireAuth: () => void;
  onBookingCreated: (booking: BookingRecord, updatedWalletBalance?: number) => void;
  onToast: (msg: string) => void;
}

function useStudioBooking(props: StudioCommonProps) {
  const [detailService, setDetailService] = useState<ServiceItem | null>(null);
  const [bookingState, setBookingState] = useState<{
    service: ServiceItem;
    calc?: InitialBookingCalculator;
  } | null>(null);

  const openBook = (svc: ServiceItem, calc?: InitialBookingCalculator) => {
    if (!props.user || !props.token) {
      props.onRequireAuth();
      return;
    }
    if (props.user.role !== 'customer') {
      props.onToast('Switch to a Customer account to book services.');
      return;
    }
    setDetailService(null);
    setBookingState({ service: svc, calc });
  };

  const modal = (
    <>
      {detailService && (
        <ServiceDetailModal
          service={detailService}
          token={props.token}
          onClose={() => setDetailService(null)}
          onProceedToBook={(svc, calc) => openBook(svc, calc)}
        />
      )}
      {bookingState && props.token && (
        <BookModal
          service={bookingState.service}
          city={props.city}
          walletBalance={props.walletBalance}
          savedAddresses={props.user?.savedAddresses}
          token={props.token}
          initialCalculator={bookingState.calc}
          onClose={() => setBookingState(null)}
          onBooked={(b, bal) => {
            setBookingState(null);
            props.onBookingCreated(b, bal);
          }}
          onToast={props.onToast}
        />
      )}
    </>
  );

  return { openBook, openDetail: (svc: ServiceItem) => setDetailService(svc), modal };
}

function DivisionSpecialistRoster({
  title,
  subtitle,
  specialists,
  services,
  fallbackService,
  onBook,
}: {
  title: string;
  subtitle: string;
  specialists: PublicProvider[];
  services: ServiceItem[];
  fallbackService?: ServiceItem;
  onBook: (svc: ServiceItem) => void;
}) {
  if (!specialists.length) return null;

  const findMatchedService = (spec: string): ServiceItem | undefined => {
    const words = spec
      .toLowerCase()
      .split(/[\s,&/()-]+/)
      .filter((w) => w.length >= 3);
    return (
      services.find((s) => {
        const hay = `${s.title} ${s.summary}`.toLowerCase();
        return words.some((w) => hay.includes(w));
      }) || fallbackService || services[0]
    );
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-wine">
            VERIFIED SPECIALIST ROSTER
          </span>
          <h3 className="font-display font-extrabold text-2xl mt-0.5">{title}</h3>
          <p className="text-xs text-ink/60 mt-0.5">{subtitle}</p>
        </div>
        <span className="text-xs font-mono font-semibold text-wine">
          {specialists.length} CNIC-Verified Pros Active
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {specialists.map((pro, idx) => {
          const matchedSvc = findMatchedService(pro.specialty);
          const photo = getServiceImage(pro.specialty, matchedSvc?.category || 'Home Care');
          return (
            <motion.article
              key={pro.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              className="tilt rounded-3xl glass-surface overflow-hidden flex flex-col"
            >
              <div className="relative h-44 bg-ink">
                <img
                  src={photo}
                  alt={pro.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-92"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0708]/92 via-[#0B0708]/25 to-transparent" />
                <span className="absolute top-3 right-3 glass-surface-strong text-ink text-xs font-bold rounded-full px-2.5 py-1">
                  ★ {pro.rating.toFixed(1)}
                </span>
                <div className="absolute bottom-3 left-4 right-4 text-cream">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-gold">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{pro.city} · {pro.experienceYears} yrs exp</span>
                  </div>
                  <h4 className="font-display font-bold text-lg leading-tight mt-0.5">
                    {pro.name}
                  </h4>
                  <div className="text-xs text-cream/80 truncate">{pro.specialty}</div>
                </div>
              </div>

              <div className="p-4 flex items-center justify-between gap-2">
                <div>
                  <div className="font-mono font-bold text-sm text-wine">
                    {formatPKR(matchedSvc?.basePrice || pro.basePrice)}
                  </div>
                  <div className="text-[11px] text-ink/55 tabular-nums">
                    {pro.jobsCompleted} completed visits · {pro.available ? 'Available' : 'Busy'}
                  </div>
                </div>
                {matchedSvc && (
                  <button
                    type="button"
                    onClick={() => onBook(matchedSvc)}
                    className="bg-wine text-cream text-xs font-bold px-4 py-2 rounded-full hover:bg-wined transition shrink-0"
                  >
                    Book Specialist
                  </button>
                )}
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}

function ServiceGrid({
  items,
  onBook,
  onInspect,
}: {
  items: ServiceItem[];
  onBook: (svc: ServiceItem) => void;
  onInspect: (svc: ServiceItem) => void;
}) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-5">
      {items.map((svc) => (
        <article
          key={svc.id}
          className="tilt rounded-3xl glass-surface overflow-hidden flex flex-col"
        >
          <div className="relative h-44 bg-ink cursor-pointer" onClick={() => onInspect(svc)}>
            <img
              src={getServiceImage(svc.title, svc.category, svc.imageUrl)}
              alt={svc.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
            <span className="absolute top-3 right-3 glass-surface-strong text-ink text-xs font-bold rounded-full px-2.5 py-1">
              ★ {svc.rating.toFixed(1)}
            </span>
            <div className="absolute bottom-3 left-4 right-4 text-cream">
              <div className="text-[11px] text-cream/75 font-medium mb-0.5">{svc.category}</div>
              <h4 className="font-display font-bold text-lg leading-snug">{svc.title}</h4>
            </div>
          </div>

          <div className="p-4 flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs text-ink/70 leading-relaxed line-clamp-2">{svc.summary}</p>
              <div className="mt-3 space-y-1 text-[11px] text-ink/75">
                {svc.includedSteps.slice(0, 2).map((step) => (
                  <div key={step} className="truncate">
                    ✦ {step}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-ink/10 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono font-bold text-base text-wine">{formatPKR(svc.basePrice)}</div>
                  <div className="text-[11px] text-ink/50">~{svc.durationMins} mins</div>
                </div>
                <button
                  type="button"
                  onClick={() => onBook(svc)}
                  className="bg-wine text-cream text-xs font-bold px-4 py-2 rounded-full"
                >
                  Book now
                </button>
              </div>
              <button
                type="button"
                onClick={() => onInspect(svc)}
                className="w-full inline-flex items-center justify-center gap-1.5 glass-pill-light text-ink text-xs font-bold py-1.5 rounded-full hover:border-wine transition"
              >
                <Calculator className="w-3.5 h-3.5 text-wine" />
                <span>Price Calculator &amp; Reviews</span>
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

/* =====================================================================
 * 1. CLEANING & BRUSH STUDIO PAGE
 * ===================================================================== */
export function CleaningStudioPage(props: StudioCommonProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [rooms, setRooms] = useState(3);
  const [kitchenSteam, setKitchenSteam] = useState(true);
  const [sofaClean, setSofaClean] = useState(false);
  const [mattressSanitize, setMattressSanitize] = useState(false);

  const { openBook, openDetail, modal } = useStudioBooking(props);

  const cleanServices = props.services.filter(
    (s) =>
      s.category === 'Sanitization' ||
      s.title.toLowerCase().includes('clean') ||
      s.title.toLowerCase().includes('sofa') ||
      s.title.toLowerCase().includes('pest')
  );

  const cleanSpecialists = (props.providers || []).filter((p) =>
    /clean|sanitiz|sofa|steam|pest/i.test(p.specialty)
  );

  const estimate =
    rooms * 1100 + (kitchenSteam ? 1400 : 0) + (sofaClean ? 1600 : 0) + (mattressSanitize ? 900 : 0);
  const withVoucher = Math.round(estimate * 0.8);

  return (
    <div>
      <PageHero
        title="Cleaning Studio"
        sub="Interactive brush-scrubbing header powered by 160°C dry-vapor sanitization, sofa extraction & odorless pest shield crews."
        img={SAHULAT_IMAGES.clean}
        theme="cleaning"
        replayKey={replayKey}
        onReplay={() => setReplayKey((k) => k + 1)}
        gallery={[
          { src: SAHULAT_IMAGES.clean, label: '160°C Kitchen Steam', role: 'Grease & Marble' },
          { src: SAHULAT_IMAGES.cleaningSofa, label: 'Sofa & Carpet Steam', role: 'Dry-Vapor Extract' },
          { src: SAHULAT_IMAGES.deepSanitization, label: 'Pest & Tank Shield', role: 'Child-Safe Formula' },
          { src: SAHULAT_IMAGES.teamHero, label: 'Verified Clean Crew', role: '30-Day Seal' },
        ]}
      />

      <main className="max-w-6xl mx-auto px-4 py-10 space-y-12">
        <InteractiveCleanWidget />

        {/* Room-by-Room Sanitization Quote Calculator */}
        <section className="rounded-3xl glass-surface p-6 md:p-8 grid md:grid-cols-5 gap-6 items-center">
          <div className="md:col-span-3 space-y-4">
            <span className="text-[11px] font-bold uppercase tracking-widest text-wine">
              INSTANT SANITIZATION ESTIMATOR
            </span>
            <h2 className="font-display font-extrabold text-2xl md:text-3xl">
              Custom Room, Sofa &amp; Deep-Brush Quote
            </h2>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span>Rooms / Living Zones</span>
                <span className="font-mono text-wine">{rooms} rooms</span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                value={rooms}
                onChange={(e) => setRooms(Number(e.target.value))}
                className="w-full accent-wine"
                aria-label="Number of rooms"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-2.5 pt-1">
              {[
                ['Kitchen 160°C Grease', kitchenSteam, () => setKitchenSteam(!kitchenSteam)],
                ['Sofa Shampooing', sofaClean, () => setSofaClean(!sofaClean)],
                ['Mattress UV-Steam', mattressSanitize, () => setMattressSanitize(!mattressSanitize)],
              ].map(([label, active, toggle]) => (
                <button
                  key={String(label)}
                  type="button"
                  onClick={toggle as () => void}
                  className={`rounded-2xl border px-3 py-2.5 text-xs font-bold transition text-left ${
                    active ? 'bg-wine text-cream border-wine' : 'glass-pill-light text-ink'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {String(label)}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 rounded-2xl glass-dark text-cream p-5 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-widest text-gold">
              WITH PROMO CLEAN20 (-20%)
            </div>
            <div className="flex items-baseline gap-3">
              <span className="font-mono font-bold text-3xl text-cream">{formatPKR(withVoucher)}</span>
              <span className="font-mono text-sm line-through text-cream/45">{formatPKR(estimate)}</span>
            </div>
            <p className="text-xs text-cream/70">
              Includes hospital-grade steam machines, eco-safe brush agents, and 30-day warranty seal.
            </p>
            {cleanServices[0] && (
              <button
                type="button"
                onClick={() =>
                  openBook(cleanServices[0], {
                    scopeUnits: Math.min(5, rooms),
                    promoCode: 'CLEAN20',
                    addons: kitchenSteam ? ['eco_consumables'] : [],
                  })
                }
                className="w-full bg-cream text-ink font-bold text-sm rounded-full py-2.5"
              >
                Book Cleaning Crew →
              </button>
            )}
          </div>
        </section>

        <DivisionSpecialistRoster
          title="Sanitization, Upholstery & Pest Specialists"
          subtitle="Hospital-trained dry-steam teams ready for apartments, villas, water tanks, and sofas."
          specialists={cleanSpecialists}
          services={cleanServices}
          fallbackService={cleanServices[0]}
          onBook={openBook}
        />

        <div>
          <h3 className="font-display font-extrabold text-2xl">Multi-Service Cleaning &amp; Pest Menu</h3>
          <ServiceGrid
            items={cleanServices.length ? cleanServices : props.services}
            onBook={openBook}
            onInspect={openDetail}
          />
        </div>
      </main>
      {modal}
    </div>
  );
}

/* =====================================================================
 * 2. PLUMBING, GEYSER & WATER LAB PAGE
 * ===================================================================== */
const PLUMBING_ISSUES = [
  {
    id: 'leak',
    title: 'Concealed Pipe Leak / Damp Wall',
    cause: 'Pressurized joint weeping or corroded tee-valve behind tile work.',
    mins: '60 – 90 mins',
    rate: 'Rs 2,100 base diagnostic',
    img: SAHULAT_IMAGES.plumbingRepair,
  },
  {
    id: 'geyser',
    title: 'Instant / Storage Geyser No Heat',
    cause: 'Scaled thermostat sensor, pilot ignition fault, or pressure relief valve.',
    mins: '45 – 75 mins',
    rate: 'Rs 1,950 base overhaul',
    img: SAHULAT_IMAGES.plumbingGeyser,
  },
  {
    id: 'ro',
    title: 'RO Water Purifier Slow Flow',
    cause: 'Clogged sediment cartridge or exhausted RO booster pump membrane.',
    mins: '45 mins',
    rate: 'Rs 1,950 TDS & filter swap',
    img: SAHULAT_IMAGES.plumb,
  },
  {
    id: 'motor',
    title: 'Water Motor / Float Switch',
    cause: 'Dry-run airlock, capacitor fatigue, or overhead tank float jam.',
    mins: '60 mins',
    rate: 'Rs 2,100 pump overhaul',
    img: SAHULAT_IMAGES.plumbingRepair,
  },
];

export function PlumbingStudioPage(props: StudioCommonProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [selectedIssue, setSelectedIssue] = useState(PLUMBING_ISSUES[0]);
  const { openBook, openDetail, modal } = useStudioBooking(props);

  const plumbServices = props.services.filter((s) =>
    (s.title + ' ' + s.summary).toLowerCase().match(/plumb|geyser|ro|water|pipe/)
  );
  const plumbSpecialists = (props.providers || []).filter((p) =>
    /plumb|geyser|ro|water|pipe|leak/i.test(p.specialty)
  );
  const primaryPlumb =
    props.services.find((s) => s.title.toLowerCase().includes('plumb')) || plumbServices[0] || props.services[0];

  return (
    <div>
      <PageHero
        title="Plumbing Lab"
        sub="Acoustic leak detection, tankless & storage geyser tune-ups, 5-stage RO water filtration, and pressure motor overhauls."
        img={SAHULAT_IMAGES.plumb}
        theme="plumbing"
        replayKey={replayKey}
        onReplay={() => setReplayKey((k) => k + 1)}
        gallery={[
          { src: SAHULAT_IMAGES.plumb, label: 'Under-Sink Mixer', role: 'Master Plumber' },
          { src: SAHULAT_IMAGES.plumbingGeyser, label: 'Geyser & RO Lab', role: '62 PSI Check' },
          { src: SAHULAT_IMAGES.plumbingRepair, label: 'Acoustic Leak Fix', role: 'Zero Tile Damage' },
          { src: SAHULAT_IMAGES.teamHero, label: '60m Emergency Crew', role: 'CNIC Verified' },
        ]}
      />

      <main className="max-w-6xl mx-auto px-4 py-10 space-y-12">
        <section className="rounded-3xl glass-surface p-6 md:p-8 grid md:grid-cols-2 gap-6 items-center">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-wine">
              INTERACTIVE WATER &amp; PIPE DIAGNOSTIC
            </span>
            <h2 className="font-display font-extrabold text-2xl md:text-3xl mt-1">
              Identify your plumbing symptom
            </h2>
            <div className="grid gap-2 mt-4">
              {PLUMBING_ISSUES.map((iss) => (
                <button
                  key={iss.id}
                  type="button"
                  onClick={() => setSelectedIssue(iss)}
                  className={`text-left px-4 py-3 rounded-2xl border text-sm font-bold transition ${
                    selectedIssue.id === iss.id
                      ? 'bg-wine text-cream border-wine shadow'
                      : 'glass-pill-light text-ink hover:border-wine'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Droplets className="w-4 h-4 shrink-0" />
                    <span>{iss.title}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl glass-dark text-cream overflow-hidden shadow-xl">
            <div className="relative h-44 bg-ink">
              <img
                src={selectedIssue.img}
                alt={selectedIssue.title}
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
              <div className="absolute top-3 left-3 text-xs font-mono uppercase tracking-widest text-gold font-bold">
                DIAGNOSTIC BRIEF · {selectedIssue.mins}
              </div>
            </div>
            <div className="p-5 space-y-3">
              <h3 className="font-display font-bold text-xl">{selectedIssue.title}</h3>
              <p className="text-sm text-cream/75 leading-relaxed">{selectedIssue.cause}</p>
              <div className="pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-bold text-base text-gold">{selectedIssue.rate}</span>
                {primaryPlumb && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openBook(primaryPlumb)}
                      className="bg-cream text-ink font-bold text-xs rounded-full px-4 py-2.5"
                    >
                      Standard Dispatch
                    </button>
                    <button
                      type="button"
                      onClick={() => openBook(primaryPlumb, { urgency: 'emergency' })}
                      className="inline-flex items-center gap-1 bg-wine hover:bg-wined border border-gold/40 text-cream font-bold text-xs rounded-full px-4 py-2.5 transition"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-gold" />
                      <span>Emergency 60m</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <DivisionSpecialistRoster
          title="Master Plumbers, Geyser & RO Specialists"
          subtitle="Equipped with acoustic leak probes, digital TDS meters, and replacement brass valves."
          specialists={plumbSpecialists}
          services={plumbServices}
          fallbackService={primaryPlumb}
          onBook={openBook}
        />

        <div>
          <h3 className="font-display font-extrabold text-2xl">
            Plumbing, Geyser &amp; RO Water Services Menu
          </h3>
          <ServiceGrid
            items={plumbServices.length ? plumbServices : props.services}
            onBook={openBook}
            onInspect={openDetail}
          />
        </div>
      </main>
      {modal}
    </div>
  );
}

/* =====================================================================
 * 3. DOCTOR, CLINICAL & BEAUTICIAN CARE STUDIO PAGE
 * ===================================================================== */
const CLINICAL_TRIAGE = [
  {
    id: 'gp',
    field: 'doctors' as const,
    label: 'Doctor Home Consultation (GP)',
    badge: 'PMDC Physician',
    prep: 'PMDC-registered physician performs full vitals, chest exam, and digital prescription at home.',
    voucher: 'FIRSTCARE (-Rs 300)',
    img: SAHULAT_IMAGES.doctorVitals,
  },
  {
    id: 'rn',
    field: 'doctors' as const,
    label: 'Post-Op RN Nursing & IV Care',
    badge: 'PNC Licensed RN',
    prep: 'Licensed RN arrives with sterile tray, BP/SpO2 cuff, wound dressing & digital care log.',
    voucher: 'FIRSTCARE (-Rs 300)',
    img: SAHULAT_IMAGES.healthVisit,
  },
  {
    id: 'lab',
    field: 'doctors' as const,
    label: 'Home Blood & Lab Phlebotomy',
    badge: 'Cold-Chain Lab',
    prep: 'Fasting sample draw at home in sterile vials with cold-chain transport and same-evening report.',
    voucher: 'FIRSTCARE (-Rs 300)',
    img: SAHULAT_IMAGES.clinicLab,
  },
  {
    id: 'physio',
    field: 'physio' as const,
    label: 'Orthopedic Physio & Elder Rehab',
    badge: 'DPT Physiotherapist',
    prep: 'Doctor of Physical Therapy runs guided joint recovery, stroke mobility & senior care routines.',
    voucher: 'SAHULAT10 (-10%)',
    img: SAHULAT_IMAGES.physio,
  },
  {
    id: 'beauty',
    field: 'beauty' as const,
    label: 'Beautician & Clinical Glow Facial',
    badge: 'Female Aesthetician',
    prep: 'Certified female beautician arrives with single-use sterile serums, hydra-cleanse & glow ritual.',
    voucher: 'FIRSTCARE (-Rs 300)',
    img: SAHULAT_IMAGES.facial,
  },
  {
    id: 'bridal',
    field: 'beauty' as const,
    label: 'Bridal, Party Makeup & Hair Studio',
    badge: 'Home Salon Suite',
    prep: 'Sanitized pro makeup brush set, keratin blowout & luxury skin-barrier prep in your bedroom.',
    voucher: 'SAHULAT10 (-10%)',
    img: SAHULAT_IMAGES.beautyBridal,
  },
];

export function ClinicalStudioPage(props: StudioCommonProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [fieldFilter, setFieldFilter] = useState<'all' | 'doctors' | 'physio' | 'beauty'>('all');
  const [selectedCare, setSelectedCare] = useState(CLINICAL_TRIAGE[0]);
  const { openBook, openDetail, modal } = useStudioBooking(props);

  const clinicalServices = props.services.filter((s) => s.category === 'Clinical Health');

  const isBeautyService = (s: ServiceItem) =>
    (s.title + ' ' + s.summary).toLowerCase().match(/beaut|facial|aesthetic|salon|skin|bridal|makeup/);
  const isPhysioOrElder = (s: ServiceItem) =>
    (s.title + ' ' + s.summary).toLowerCase().match(/physio|elder|rehab/);

  const medicalServices = clinicalServices.filter((s) => !isBeautyService(s) && !isPhysioOrElder(s));
  const physioServices = clinicalServices.filter((s) => isPhysioOrElder(s));
  const beauticianServices = clinicalServices.filter((s) => isBeautyService(s));

  const visibleTriage =
    fieldFilter === 'all'
      ? CLINICAL_TRIAGE
      : CLINICAL_TRIAGE.filter((t) => t.field === fieldFilter);

  const clinicSpecialists = (props.providers || []).filter((p) => {
    const spec = p.specialty.toLowerCase();
    if (fieldFilter === 'beauty') return /beaut|facial|aesthetic|bridal|hair/.test(spec);
    if (fieldFilter === 'physio') return /physio|elder|rehab/.test(spec);
    if (fieldFilter === 'doctors') return /doctor|gp|nurs|rn|lab|phlebot/.test(spec);
    return /doctor|gp|nurs|rn|lab|phlebot|physio|elder|beaut|facial|aesthetic|bridal|hair/.test(spec);
  });

  const pickFieldTab = (next: 'all' | 'doctors' | 'physio' | 'beauty') => {
    setFieldFilter(next);
    const match =
      next === 'all' ? CLINICAL_TRIAGE[0] : CLINICAL_TRIAGE.find((t) => t.field === next);
    if (match) setSelectedCare(match);
    setReplayKey((k) => k + 1);
  };

  const heroIsBeauty = fieldFilter === 'beauty' || selectedCare.field === 'beauty';

  return (
    <div>
      <PageHero
        title={heroIsBeauty ? 'Beautician Studio' : 'Clinic & Aesthetics'}
        sub={
          heroIsBeauty
            ? 'Certified female beauticians, bridal makeup artists & aesthetic specialists for sterile home facials, hair keratin & glow rituals.'
            : 'PMDC family doctors, licensed RN home nurses, fasting lab phlebotomy, DPT physiotherapy, elder attendants & certified beauticians.'
        }
        img={
          heroIsBeauty
            ? SAHULAT_IMAGES.beautyBridal
            : fieldFilter === 'physio'
              ? SAHULAT_IMAGES.physio
              : SAHULAT_IMAGES.doctorVitals
        }
        theme={heroIsBeauty ? 'beauty' : 'doctor'}
        replayKey={replayKey}
        onReplay={() => setReplayKey((k) => k + 1)}
        gallery={
          heroIsBeauty
            ? [
                { src: SAHULAT_IMAGES.beautyBridal, label: 'Bridal & Makeup', role: 'Home Salon Suite' },
                { src: SAHULAT_IMAGES.facial, label: 'Clinical Glow Facial', role: 'Sterile Serums' },
                { src: SAHULAT_IMAGES.doc, label: 'Skin Dermatologist', role: 'Clinical Care' },
                { src: SAHULAT_IMAGES.family, label: 'Family Lounge', role: 'In-Home Comfort' },
              ]
            : [
                { src: SAHULAT_IMAGES.doctorVitals, label: 'PMDC Doctor Visit', role: 'Vitals & Rx' },
                { src: SAHULAT_IMAGES.clinicLab, label: 'Lab Phlebotomy', role: 'Cold-Chain Test' },
                { src: SAHULAT_IMAGES.healthVisit, label: 'RN Wound & IV Care', role: 'PNC Licensed' },
                { src: SAHULAT_IMAGES.beautyBridal, label: 'Beautician Studio', role: 'Bridal & Facial' },
              ]
        }
      />

      <main className="max-w-6xl mx-auto px-4 py-10 space-y-12">
        {/* Field Selector: Doctors vs Physio vs Beauticians */}
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'All Clinic, Physio & Beauticians'],
                ['doctors', 'Doctors, Nursing & Lab (PMDC/PNC)'],
                ['physio', 'Physiotherapy & Elder Care (DPT)'],
                ['beauty', 'Beauticians & Bridal Salon'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => pickFieldTab(id)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition ${
                  fieldFilter === id
                    ? 'bg-wine text-cream shadow-md'
                    : 'glass-pill-light text-ink hover:border-wine'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <section className="rounded-3xl glass-surface p-6 md:p-8 grid md:grid-cols-2 gap-6 items-center">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-wine">
              SPECIALIST FIELD TRIAGE · CLINIC &amp; BEAUTICIANS
            </span>
            <h2 className="font-display font-extrabold text-2xl md:text-3xl mt-1">
              Select the verified care field you need
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
              {visibleTriage.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedCare(item)}
                  className={`text-left px-4 py-3 rounded-2xl border text-xs font-bold transition ${
                    selectedCare.id === item.id
                      ? 'bg-wine text-cream border-wine shadow'
                      : 'glass-pill-light text-ink hover:border-wine'
                  }`}
                >
                  <div className="text-[10px] uppercase tracking-wider opacity-75 mb-0.5">
                    {item.badge}
                  </div>
                  <span className="inline-flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl glass-dark text-cream overflow-hidden shadow-xl">
            <div className="relative h-48 bg-ink">
              <img
                src={selectedCare.img}
                alt={selectedCare.label}
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
              <div className="absolute top-3 left-3 glass-pill text-cream text-[11px] font-bold px-3 py-1 rounded-full">
                {selectedCare.badge}
              </div>
              <div className="absolute top-3 right-3 text-xs font-mono text-gold font-bold glass-pill px-3 py-1 rounded-full">
                {selectedCare.voucher}
              </div>
            </div>
            <div className="p-5 space-y-3">
              <h3 className="font-display font-bold text-xl">{selectedCare.label}</h3>
              <p className="text-sm text-cream/80">{selectedCare.prep}</p>
              {clinicalServices[0] && (
                <button
                  type="button"
                  onClick={() => {
                    const matchedSvc =
                      selectedCare.field === 'beauty'
                        ? (selectedCare.id === 'bridal'
                            ? beauticianServices.find((s) => s.title.toLowerCase().includes('bridal'))
                            : beauticianServices[0]) || clinicalServices[0]
                        : selectedCare.field === 'physio'
                          ? physioServices[0] || clinicalServices[0]
                          : (selectedCare.id === 'lab'
                              ? medicalServices.find((s) => s.title.toLowerCase().includes('lab'))
                              : selectedCare.id === 'gp'
                                ? medicalServices.find((s) => s.title.toLowerCase().includes('doctor'))
                                : medicalServices[0]) || clinicalServices[0];
                    openBook(matchedSvc, {
                      promoCode: selectedCare.voucher.includes('FIRSTCARE') ? 'FIRSTCARE' : 'SAHULAT10',
                    });
                  }}
                  className="w-full bg-cream text-ink font-bold text-sm rounded-full py-2.5 mt-1 hover:bg-white transition"
                >
                  Book {selectedCare.badge} →
                </button>
              )}
            </div>
          </div>
        </section>

        <DivisionSpecialistRoster
          title={
            fieldFilter === 'beauty'
              ? 'Certified Beauticians & Bridal Specialists'
              : fieldFilter === 'physio'
                ? 'Physiotherapists & Senior Care Specialists'
                : 'On-Call Clinic Doctors, Nurses, Labs & Beauticians'
          }
          subtitle="Every clinician, phlebotomist, physiotherapist, and beautician holds verified credentials."
          specialists={clinicSpecialists}
          services={clinicalServices}
          fallbackService={clinicalServices[0]}
          onBook={openBook}
        />

        {(fieldFilter === 'all' || fieldFilter === 'doctors') && medicalServices.length > 0 && (
          <div>
            <h3 className="font-display font-extrabold text-2xl">
              Doctors, Clinical Nursing &amp; Home Diagnostics Menu
            </h3>
            <p className="text-xs text-ink/60 mt-1">
              PMDC physicians, PNC-licensed nurses, wound care &amp; fasting lab phlebotomy at home.
            </p>
            <ServiceGrid items={medicalServices} onBook={openBook} onInspect={openDetail} />
          </div>
        )}

        {(fieldFilter === 'all' || fieldFilter === 'physio') && physioServices.length > 0 && (
          <div>
            <h3 className="font-display font-extrabold text-2xl">
              Physiotherapy &amp; Elder Care Specialists Menu
            </h3>
            <p className="text-xs text-ink/60 mt-1">
              DPT rehabilitation physiotherapists and 12-hour background-checked elder care attendants.
            </p>
            <ServiceGrid items={physioServices} onBook={openBook} onInspect={openDetail} />
          </div>
        )}

        {(fieldFilter === 'all' || fieldFilter === 'beauty') && beauticianServices.length > 0 && (
          <div>
            <h3 className="font-display font-extrabold text-2xl">
              Beauticians &amp; Bridal Aesthetic Studio Menu
            </h3>
            <p className="text-xs text-ink/60 mt-1">
              Certified female beauticians &amp; makeup artists bringing sterilized facial &amp; salon care home.
            </p>
            <ServiceGrid items={beauticianServices} onBook={openBook} onInspect={openDetail} />
          </div>
        )}
      </main>
      {modal}
    </div>
  );
}

/* =====================================================================
 * 4. SMART MULTI-TRADE BUNDLES & ELECTRICAL / SOLAR DIVISION
 * ===================================================================== */
export function SmartBundlePage(props: StudioCommonProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    props.services.slice(0, 2).map((s) => s.id)
  );
  const { openBook, modal } = useStudioBooking(props);

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const elecAndCraftPros = (props.providers || []).filter((p) =>
    /electr|solar|hvac|ups|carpent|paint|lock/i.test(p.specialty)
  );

  const chosen = props.services.filter((s) => selectedIds.includes(s.id));
  const rawTotal = chosen.reduce((sum, s) => sum + s.basePrice, 0);
  const discountRate = chosen.length >= 3 ? 0.15 : chosen.length >= 2 ? 0.1 : 0;
  const finalTotal = Math.round(rawTotal * (1 - discountRate));

  return (
    <div>
      <PageHero
        title="Smart Bundles"
        sub="Combine electrical & solar engineering, deep cleaning, beauticians, plumbing, and clinical visits into one coordinated day with up to 15% savings."
        img={SAHULAT_IMAGES.electricalSolar}
        theme="electrical"
        gallery={[
          { src: SAHULAT_IMAGES.electricalSolar, label: 'Solar & UPS Tech', role: 'Hybrid Inverters' },
          { src: SAHULAT_IMAGES.electricalHvac, label: 'Inverter AC Tune', role: 'Cooling & Load' },
          { src: SAHULAT_IMAGES.appliance, label: 'Washer & Fridge', role: 'PCB Diagnostics' },
          { src: SAHULAT_IMAGES.carpentryCraft, label: 'Smart Locks & Paint', role: 'Home Finish' },
        ]}
      />

      <main className="max-w-6xl mx-auto px-4 py-10 space-y-12">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4">
            {props.services.map((svc) => {
              const active = selectedIds.includes(svc.id);
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => toggleId(svc.id)}
                  className={`text-left rounded-3xl p-4 border transition flex gap-3.5 items-center ${
                    active
                      ? 'bg-wine text-cream border-wine shadow-xl'
                      : 'glass-surface text-ink hover:border-wine'
                  }`}
                >
                  <img
                    src={getServiceImage(svc.title, svc.category, svc.imageUrl)}
                    alt={svc.title}
                    className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-white/20"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest opacity-75">
                        {svc.category}
                      </span>
                      <span className="font-mono font-bold text-xs">{formatPKR(svc.basePrice)}</span>
                    </div>
                    <div className="font-display font-bold text-base mt-0.5 leading-snug">{svc.title}</div>
                    <div className="mt-1.5 text-[11px] font-bold">
                      {active ? '✓ Added to Bundle' : '+ Add to Bundle'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <aside className="rounded-3xl glass-dark text-cream p-6 h-fit sticky top-24 space-y-4 shadow-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold">
              <Zap className="w-3.5 h-3.5" />
              <span>CUSTOM PACKAGE ({chosen.length} SELECTED)</span>
            </div>
            <h3 className="font-display font-extrabold text-2xl">
              {discountRate === 0.15
                ? '15% Multi-Trade VIP Unlocked!'
                : discountRate === 0.1
                  ? '10% Pair Bundle Unlocked!'
                  : 'Select 2+ services to unlock savings'}
            </h3>
            <div className="divide-y divide-white/10 text-xs max-h-48 overflow-auto">
              {chosen.map((s) => (
                <div key={s.id} className="flex justify-between py-2">
                  <span className="truncate pr-2">{s.title}</span>
                  <span className="font-mono font-bold">{formatPKR(s.basePrice)}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-white/15 space-y-1">
              {discountRate > 0 && (
                <div className="flex justify-between text-xs text-gold font-bold">
                  <span>Bundle Savings ({Math.round(discountRate * 100)}%)</span>
                  <span>-{formatPKR(rawTotal - finalTotal)}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-lg font-display font-bold">
                <span>Bundle Estimate</span>
                <span className="font-mono text-cream">{formatPKR(finalTotal)}</span>
              </div>
            </div>
            <button
              type="button"
              disabled={chosen.length === 0}
              onClick={() => chosen[0] && openBook(chosen[0], { urgency: 'priority' })}
              className="w-full bg-cream text-ink font-bold text-sm rounded-full py-3 disabled:opacity-40"
            >
              Book Priority Slot →
            </button>
          </aside>
        </div>

        <DivisionSpecialistRoster
          title="Electrical, Solar Hybrid, HVAC & Craft Engineers"
          subtitle="Certified engineers ready for breaker audits, hybrid solar UPS setups, carpentry & smart door locks."
          specialists={elecAndCraftPros}
          services={props.services}
          fallbackService={props.services[0]}
          onBook={openBook}
        />
      </main>
      {modal}
    </div>
  );
}

/* =====================================================================
 * 5. LIVE PUBLIC BOOKING DISPATCH TRACKER PAGE (5s HTTP Polling + Manual Refresh)
 * ===================================================================== */
const TRACK_STEPS: Array<{ status: BookingStatus; label: string }> = [
  { status: 'pending', label: 'Pending' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'en_route', label: 'On the Way' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'completed', label: 'Completed' },
];

export function TrackOrderPage({
  onRequireAuth,
  whatsappNumber = '923001234567',
}: {
  onRequireAuth: () => void;
  whatsappNumber?: string;
}) {
  const [refInput, setRefInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    referenceCode: string;
    serviceTitle: string;
    serviceCategory: string;
    city: string;
    urgency: string;
    isEmergency?: boolean;
    status: BookingStatus;
    scheduledDate: string;
    scheduledSlot: string;
    rescheduledAt?: string;
    updatedAt: string;
    providerAssigned: boolean;
    providerFirstName?: string;
  } | null>(null);

  const lookup = useCallback(
    async (silent = false, targetRef?: string) => {
      const code = (targetRef ?? refInput).trim().toUpperCase();
      if (!code) return;
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const res = await api.trackBooking(code);
        setResult(res.tracking);
      } catch (err) {
        if (!silent) {
          setResult(null);
          setError((err as Error).message || 'Booking reference not found.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [refInput]
  );

  // Automatic 5-second HTTP polling while viewing an active booking
  useEffect(() => {
    if (!result) return;
    if (result.status === 'completed' || result.status === 'cancelled') return;
    const timer = window.setInterval(() => {
      void lookup(true, result.referenceCode);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [result, lookup]);

  const currentIdx = result ? TRACK_STEPS.findIndex((s) => s.status === result.status) : -1;

  return (
    <div>
      <PageHero
        title="Track Order"
        sub="Enter any Sahulat Reference Code (SHL-XXXX) to monitor Pending, Confirmed, On the Way, Completed & Cancelled statuses via 5-second polling."
        img={SAHULAT_IMAGES.carpentryCraft}
        theme="carpentry"
        gallery={[
          { src: SAHULAT_IMAGES.carpentryCraft, label: 'Smart Locks & Craft', role: 'Dispatch Ready' },
          { src: SAHULAT_IMAGES.plumbingGeyser, label: 'Plumbing & RO', role: 'Live Status' },
          { src: SAHULAT_IMAGES.doctorVitals, label: 'Clinic Visits', role: 'PMDC Verified' },
          { src: SAHULAT_IMAGES.beautyBridal, label: 'Beautician', role: 'On-Time Slot' },
        ]}
      />

      <main className="max-w-3xl mx-auto px-4 py-12 space-y-6">
        <div className="rounded-3xl glass-surface p-6">
          <label className="text-xs font-bold uppercase tracking-widest text-wine block mb-2">
            Booking Reference Code
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              value={refInput}
              onChange={(e) => setRefInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void lookup(false);
              }}
              placeholder="e.g. SHL-4821"
              className="flex-1 border border-ink/15 bg-white/80 rounded-xl px-4 py-3 font-mono text-sm uppercase focus:outline-none focus:border-wine"
            />
            <button
              type="button"
              disabled={loading || !refInput.trim()}
              onClick={() => lookup(false)}
              className="bg-wine text-cream font-bold text-sm rounded-xl px-6 py-3 disabled:opacity-40"
            >
              {loading ? 'Checking...' : 'Track live'}
            </button>
          </div>
          {error && <p className="mt-3 text-xs font-semibold text-red-700">{error}</p>}
        </div>

        {result && (
          <div className="rounded-3xl glass-surface-strong p-6 space-y-5">
            <div className="flex justify-between items-start flex-wrap gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-wine bg-wine/10 px-3 py-1 rounded-full">
                    {result.referenceCode}
                  </span>
                  {(result.isEmergency || result.urgency === 'emergency') && (
                    <span className="inline-flex items-center gap-1 bg-red-700 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                      <AlertTriangle className="w-3 h-3" />
                      <span>EMERGENCY DISPATCH</span>
                    </span>
                  )}
                </div>
                <h2 className="font-display font-extrabold text-2xl mt-2">{result.serviceTitle}</h2>
                <p className="text-xs text-ink/60 mt-1 flex items-center flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-wine" />
                    <span>{result.city}</span>
                  </span>
                  <span>·</span>
                  <span>
                    {result.scheduledDate} at {result.scheduledSlot}
                  </span>
                  {result.rescheduledAt && (
                    <span className="text-wine font-semibold">(Rescheduled)</span>
                  )}
                  <span>·</span>
                  <span className="uppercase font-semibold">{result.urgency}</span>
                </p>
              </div>
              <div className="text-right space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-wine">
                  {result.providerAssigned
                    ? `Specialist: ${result.providerFirstName} ✔`
                    : 'Matching Verified Pro'}
                </div>
                <div className="text-[11px] text-ink/50">
                  Updated {new Date(result.updatedAt).toLocaleTimeString()}
                </div>
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => lookup(false, result.referenceCode)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold border border-ink/15 bg-white px-2.5 py-1 rounded-full hover:border-wine"
                  >
                    <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                  <a
                    href={buildWhatsAppUrl(whatsappNumber, {
                      id: result.referenceCode,
                      referenceCode: result.referenceCode,
                      serviceId: '',
                      serviceTitle: result.serviceTitle,
                      serviceCategory: result.serviceCategory as BookingRecord['serviceCategory'],
                      customerId: '',
                      customerName: '',
                      status: result.status,
                      urgency: result.urgency as BookingRecord['urgency'],
                      isEmergency: result.isEmergency,
                      payMethod: 'cash',
                      scheduledDate: result.scheduledDate,
                      scheduledSlot: result.scheduledSlot,
                      address: '',
                      city: result.city,
                      notes: '',
                      totalPrice: 0,
                      createdAt: result.updatedAt,
                      updatedAt: result.updatedAt,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#128C7E] text-white px-2.5 py-1 rounded-full"
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>

            {result.status === 'cancelled' ? (
              <div className="rounded-2xl bg-cream border border-ink/15 p-4 text-sm font-bold text-ink/70">
                Status: Cancelled. Any Wallet payments have been automatically refunded.
              </div>
            ) : (
              <div className="flex items-center overflow-x-auto pb-1">
                {TRACK_STEPS.map((st, idx) => (
                  <div
                    key={st.status}
                    className={`flex items-center ${idx < TRACK_STEPS.length - 1 ? 'flex-1' : ''}`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full text-xs font-bold grid place-items-center shrink-0 ${
                        idx <= currentIdx
                          ? 'bg-wine text-cream'
                          : 'bg-cream text-ink/40 border border-ink/15'
                      }`}
                    >
                      {idx < currentIdx ? '✓' : idx + 1}
                    </div>
                    <span className="text-xs mx-2 whitespace-nowrap font-semibold text-ink/75">
                      {st.label}
                    </span>
                    {idx < TRACK_STEPS.length - 1 && (
                      <div className={`h-0.5 flex-1 min-w-4 ${idx < currentIdx ? 'bg-wine' : 'bg-ink/15'}`} />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="rounded-3xl glass-dark text-cream p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Award className="w-5 h-5 text-gold shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display font-bold text-lg">Want to manage bookings, Service Passport &amp; 4-digit PINs?</h3>
              <p className="text-xs text-cream/70 mt-0.5">
                Sign in to reschedule, cancel, view your Service Passport history, and download 30-day warranty receipts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRequireAuth}
            className="bg-cream text-ink font-bold text-xs rounded-full px-5 py-2.5 inline-flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-wine" />
            <span>Customer Portal →</span>
          </button>
        </div>
      </main>
    </div>
  );
}

/* =====================================================================
 * 6. EDUCATION, HOME TUTORS, ONLINE TUITION & QURAN / MADRASA STUDIO
 * ===================================================================== */
const ACADEMIC_PILLARS = [
  {
    title: 'Home Tutors (1-on-1)',
    mode: 'physical' as EducationClassMode,
    detail: 'CNIC-verified male & female tutors visiting your home in Karachi, Lahore & Islamabad.',
  },
  {
    title: 'Online Live Tuition',
    mode: 'online' as EducationClassMode,
    detail: 'Interactive Zoom/Meet whiteboard classes with weekly quizzes & flexible evening timings.',
  },
  {
    title: 'Mathematics, Science & English',
    mode: 'physical' as EducationClassMode,
    detail: 'Matric, FSc, O-Level & A-Level past papers, lab prep, spoken English & essay mastery.',
  },
  {
    title: 'Primary & School Subjects',
    mode: 'physical' as EducationClassMode,
    detail: 'Daily homework supervision, Urdu/English reading, and monthly parent progress logs.',
  },
];

const ISLAMIC_PILLARS = [
  {
    title: 'Quran Teaching (Nazra & Tajweed)',
    mode: 'online' as EducationClassMode,
    detail: 'Makharij, Noorani Qaida, and fluent Tajweed taught by certified Qari & Qariya scholars.',
  },
  {
    title: 'Madrasa Education & Hifz Track',
    mode: 'physical' as EducationClassMode,
    detail: 'Structured Sabaq, Sabqi, Manzil memorization & Masnoon Duas at home or online.',
  },
  {
    title: 'Islamic Studies & Arabic',
    mode: 'online' as EducationClassMode,
    detail: 'Seerah, Fiqh essentials, Arabic grammar, and O-Level Islamiyat exam coaching.',
  },
  {
    title: 'Female Alima & Kids Scholars',
    mode: 'physical' as EducationClassMode,
    detail: 'Background-checked female scholars available for home sisters & children tuition.',
  },
];

export function EducationStudioPage(props: StudioCommonProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [modeFilter, setModeFilter] = useState<'all' | 'online' | 'physical' | 'quran' | 'academic'>('all');
  const { openBook, openDetail, modal } = useStudioBooking(props);

  const eduServices = props.services.filter((s) => s.category === 'Education & Tuition');
  const eduProviders = (props.providers || []).filter((p) => {
    const cityMatch = props.city === 'All' || p.city === props.city;
    const isEdu = /tutor|tuition|quran|madrasa|islamic|math|science|english|qari|alima|school/i.test(
      `${p.specialty} ${(p.subjects || []).join(' ')}`
    );
    if (!cityMatch || !isEdu) return false;
    if (modeFilter === 'online') return (p.classModes || []).includes('online') || /online/i.test(p.specialty);
    if (modeFilter === 'physical') return (p.classModes || []).includes('physical') || !/online only/i.test(p.specialty);
    if (modeFilter === 'quran') return /quran|madrasa|islamic|qari|alima|hifz/i.test(p.specialty);
    if (modeFilter === 'academic') return /math|science|english|school|tutor|stem/i.test(p.specialty);
    return true;
  });

  const visibleServices = eduServices.filter((s) => {
    const hay = `${s.title} ${s.summary}`.toLowerCase();
    if (modeFilter === 'quran') return /quran|madrasa|islamic|hifz/.test(hay);
    if (modeFilter === 'academic') return /tutor|school|math|science|english/.test(hay);
    if (modeFilter === 'online') return /online|quran|islamic/.test(hay);
    if (modeFilter === 'physical') return /home|madrasa|school|quran|islamic/.test(hay);
    return true;
  });

  const findServiceForPillar = (title: string) => {
    const lower = title.toLowerCase();
    return (
      eduServices.find((s) => {
        if (lower.includes('quran')) return s.title.toLowerCase().includes('quran');
        if (lower.includes('madrasa')) return s.title.toLowerCase().includes('madrasa');
        if (lower.includes('islamic')) return s.title.toLowerCase().includes('islamic');
        if (lower.includes('online')) return s.title.toLowerCase().includes('online');
        if (lower.includes('primary') || lower.includes('school')) return s.title.toLowerCase().includes('school');
        return s.title.toLowerCase().includes('home tutor');
      }) || eduServices[0] || props.services[0]
    );
  };

  return (
    <div>
      <PageHero
        title="Education & Tuition"
        sub="Verified Home Tutors, Live Online Tuition, Madrasa Hifz, Quran Teaching (Tajweed), Islamic Studies, and Mathematics, Science & English."
        img={SAHULAT_IMAGES.eduQuranMadrasa}
        theme="education"
        replayKey={replayKey}
        onReplay={() => setReplayKey((k) => k + 1)}
        gallery={[
          { src: SAHULAT_IMAGES.eduQuranMadrasa, label: 'Quran & Madrasa Hifz', role: 'Qari & Alima' },
          { src: SAHULAT_IMAGES.eduHomeTutor, label: 'Home Tutors (1-on-1)', role: 'Math & Physics' },
          { src: SAHULAT_IMAGES.eduOnlineTuition, label: 'Live Online Tuition', role: 'Interactive Board' },
          { src: SAHULAT_IMAGES.eduIslamicStudies, label: 'Islamic & School Studies', role: 'Arabic & English' },
        ]}
      />

      <main className="max-w-6xl mx-auto px-4 py-10 space-y-12">
        {/* Filter Bar + EDU20 Banner */}
        <section className="rounded-3xl glass-surface-strong p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'All Education & Quran'],
                ['online', 'Online Tuition'],
                ['physical', 'Physical / Home Tuition'],
                ['quran', 'Quran & Madrasa'],
                ['academic', 'Math, Science & English'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setModeFilter(id);
                  setReplayKey((k) => k + 1);
                }}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition ${
                  modeFilter === id
                    ? 'bg-wine text-cream shadow-md'
                    : 'glass-pill-light text-ink hover:border-wine'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-wine/10 border border-wine/20 px-4 py-2 text-xs font-bold text-wine">
            <GraduationCap className="w-4 h-4" />
            <span>Promo EDU20: 20% OFF Tuition &amp; Quran</span>
          </div>
        </section>

        {/* Distinct Dual Curriculum Architecture (Not Repeated Simple Cards) */}
        <section className="grid lg:grid-cols-2 gap-6 items-stretch">
          {/* Academic & School Tuition Split Panel */}
          <div className="rounded-[2rem] glass-surface overflow-hidden flex flex-col border border-ink/10">
            <div className="relative h-52 bg-ink">
              <img
                src={SAHULAT_IMAGES.eduHomeTutor}
                alt="Home and Online Academic Tutors"
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 text-cream">
                <span className="glass-pill text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                  Academic Track · Online &amp; Physical
                </span>
                <h2 className="font-display font-extrabold text-2xl mt-2">
                  Home Tutors, School Subjects &amp; Online Tuition
                </h2>
              </div>
            </div>
            <div className="p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2.5">
                {ACADEMIC_PILLARS.map((item) => {
                  const matchedSvc = findServiceForPillar(item.title);
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl bg-cream/70 border border-ink/10 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display font-bold text-sm text-ink">{item.title}</span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-wine/10 text-wine">
                            {item.mode === 'online' ? 'Online' : 'Physical / Online'}
                          </span>
                        </div>
                        <p className="text-xs text-ink/65 mt-0.5 leading-snug">{item.detail}</p>
                      </div>
                      {matchedSvc && (
                        <button
                          type="button"
                          onClick={() =>
                            openBook(matchedSvc, {
                              classMode: item.mode,
                              promoCode: 'EDU20',
                            })
                          }
                          className="shrink-0 bg-wine text-cream text-xs font-bold px-3.5 py-2 rounded-full hover:bg-wined transition"
                        >
                          Book
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quran, Madrasa & Islamic Studies Split Panel */}
          <div className="rounded-[2rem] bg-ink text-cream overflow-hidden flex flex-col border border-white/15 shadow-2xl">
            <div className="relative h-52 bg-ink">
              <img
                src={SAHULAT_IMAGES.eduQuranMadrasa}
                alt="Quran Teaching and Madrasa Hifz Education"
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 text-cream">
                <span className="glass-pill text-[10px] font-bold uppercase tracking-widest text-gold px-3 py-1 rounded-full">
                  Dini &amp; Madrasa Track · Certified Qari &amp; Alima
                </span>
                <h2 className="font-display font-extrabold text-2xl mt-2">
                  Quran Teaching, Madrasa &amp; Islamic Studies
                </h2>
              </div>
            </div>
            <div className="p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2.5">
                {ISLAMIC_PILLARS.map((item) => {
                  const matchedSvc = findServiceForPillar(item.title);
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl bg-white/10 border border-white/10 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display font-bold text-sm text-cream">{item.title}</span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-gold/20 text-gold">
                            {item.mode === 'online' ? 'Online / Home' : 'Home / Madrasa'}
                          </span>
                        </div>
                        <p className="text-xs text-cream/70 mt-0.5 leading-snug">{item.detail}</p>
                      </div>
                      {matchedSvc && (
                        <button
                          type="button"
                          onClick={() =>
                            openBook(matchedSvc, {
                              classMode: item.mode,
                              promoCode: 'EDU20',
                            })
                          }
                          className="shrink-0 bg-cream text-ink text-xs font-bold px-3.5 py-2 rounded-full hover:bg-gold transition"
                        >
                          Book
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Verified Tutors & Scholars Roster */}
        {eduProviders.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-wine">
                  VERIFIED EDUCATORS &amp; QARI / ALIMA ROSTER
                </span>
                <h3 className="font-display font-extrabold text-2xl mt-0.5">
                  Tutors &amp; Islamic Scholars ({eduProviders.length})
                </h3>
                <p className="text-xs text-ink/60 mt-0.5">
                  Book either Live Online Sessions or Physical Home Visits with verified credentials.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {eduProviders.map((tutor, idx) => {
                const matchedSvc = findServiceForPillar(tutor.specialty);
                const img = getServiceImage(tutor.specialty, 'Education & Tuition');
                const modes = tutor.classModes?.length ? tutor.classModes : (['online', 'physical'] as EducationClassMode[]);
                return (
                  <motion.article
                    key={tutor.id}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: idx * 0.05 }}
                    className="tilt rounded-3xl glass-surface overflow-hidden flex flex-col"
                  >
                    <div className="relative h-44 bg-ink">
                      <img src={img} alt={tutor.name} className="w-full h-full object-cover opacity-90" />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent" />
                      <span className="absolute top-3 right-3 glass-surface-strong text-ink text-xs font-bold rounded-full px-2.5 py-1">
                        ★ {tutor.rating.toFixed(1)}
                      </span>
                      <div className="absolute top-3 left-3 flex gap-1">
                        {modes.map((m) => (
                          <span
                            key={m}
                            className="inline-flex items-center gap-1 glass-pill text-cream text-[10px] font-bold px-2.5 py-0.5 rounded-full"
                          >
                            {m === 'online' ? <Laptop className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                            <span>{m === 'online' ? 'Online' : 'Home Visit'}</span>
                          </span>
                        ))}
                      </div>
                      <div className="absolute bottom-3 left-4 right-4 text-cream">
                        <div className="text-[11px] font-semibold text-gold">
                          {tutor.city} · {tutor.experienceYears} yrs teaching exp
                        </div>
                        <h4 className="font-display font-bold text-lg leading-tight">{tutor.name}</h4>
                        <div className="text-xs text-cream/80 truncate">{tutor.specialty}</div>
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      {tutor.subjects && tutor.subjects.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {tutor.subjects.slice(0, 4).map((subj) => (
                            <span
                              key={subj}
                              className="text-[11px] bg-wine/10 text-wine font-semibold px-2.5 py-0.5 rounded-full"
                            >
                              {subj}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="pt-3 border-t border-ink/10 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-mono font-bold text-sm text-wine">
                            {formatPKR(matchedSvc?.basePrice || tutor.basePrice)}
                          </div>
                          <div className="text-[11px] text-ink/55 tabular-nums">
                            {tutor.jobsCompleted} classes · {tutor.available ? 'Accepting Students' : 'Waitlist'}
                          </div>
                        </div>
                        {matchedSvc && (
                          <div className="flex gap-1.5">
                            {modes.includes('online') && (
                              <button
                                type="button"
                                onClick={() =>
                                  openBook(matchedSvc, {
                                    classMode: 'online',
                                    promoCode: 'EDU20',
                                  })
                                }
                                className="border border-wine/30 text-wine hover:bg-wine hover:text-cream text-[11px] font-bold px-3 py-1.5 rounded-full transition"
                              >
                                Online
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                openBook(matchedSvc, {
                                  classMode: modes.includes('physical') ? 'physical' : 'online',
                                  promoCode: 'EDU20',
                                })
                              }
                              className="bg-wine text-cream text-[11px] font-bold px-3.5 py-1.5 rounded-full hover:bg-wined transition"
                            >
                              Book Class
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </section>
        )}

        {/* Complete Education & Tuition Services Catalog */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-wine">
                <BookOpen className="w-3.5 h-3.5" />
                <span>TUITION &amp; MADRASA PROGRAMS</span>
              </span>
              <h3 className="font-display font-extrabold text-2xl mt-0.5">
                All Education &amp; Tuition Packages ({visibleServices.length})
              </h3>
            </div>
          </div>
          <ServiceGrid
            items={visibleServices.length ? visibleServices : eduServices}
            onBook={(svc) => openBook(svc, { promoCode: 'EDU20' })}
            onInspect={openDetail}
          />
        </div>
      </main>
      {modal}
    </div>
  );
}
