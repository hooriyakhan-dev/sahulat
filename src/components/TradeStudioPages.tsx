import { useState } from 'react';
import { Droplets, HeartPulse, MapPin } from 'lucide-react';
import { api } from '../lib/api';
import type { BookingStatus, BookingRecord, PublicUser, ServiceItem } from '../types/sahulat';
import { BookModal } from './PublicPages';
import { formatPKR, getServiceImage, PageHero, SAHULAT_IMAGES } from './SahulatDefs';
import { InteractiveCleanWidget } from './TradeAnimations';

interface StudioCommonProps {
  services: ServiceItem[];
  user: PublicUser | null;
  token: string | null;
  city: string;
  walletBalance: number;
  onRequireAuth: () => void;
  onBookingCreated: (booking: BookingRecord, updatedWalletBalance?: number) => void;
  onToast: (msg: string) => void;
}

function useStudioBooking(props: StudioCommonProps) {
  const [bookingService, setBookingService] = useState<ServiceItem | null>(null);

  const openBook = (svc: ServiceItem) => {
    if (!props.user || !props.token) {
      props.onRequireAuth();
      return;
    }
    if (props.user.role !== 'customer') {
      props.onToast('Switch to a Customer account to book services.');
      return;
    }
    setBookingService(svc);
  };

  const modal =
    bookingService && props.token ? (
      <BookModal
        service={bookingService}
        city={props.city}
        walletBalance={props.walletBalance}
        savedAddresses={props.user?.savedAddresses}
        token={props.token}
        onClose={() => setBookingService(null)}
        onBooked={(b, bal) => {
          setBookingService(null);
          props.onBookingCreated(b, bal);
        }}
        onToast={props.onToast}
      />
    ) : null;

  return { openBook, modal };
}

function ServiceGrid({
  items,
  onBook,
}: {
  items: ServiceItem[];
  onBook: (svc: ServiceItem) => void;
}) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
      {items.map((svc) => (
        <article
          key={svc.id}
          className="tilt rounded-3xl glass-surface overflow-hidden flex flex-col"
        >
          <div className="relative h-44 bg-ink">
            <img
              src={getServiceImage(svc.title, svc.category, svc.imageUrl)}
              alt={svc.title}
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
            <span className="absolute top-3 left-3 glass-pill text-cream text-[11px] font-bold px-3 py-1 rounded-full">
              {svc.category}
            </span>
            <span className="absolute top-3 right-3 glass-surface-strong text-ink text-xs font-bold rounded-full px-2.5 py-1">
              ★ {svc.rating.toFixed(1)}
            </span>
            <div className="absolute bottom-3 left-4 right-4 text-cream">
              <h4 className="font-display font-bold text-lg leading-snug">{svc.title}</h4>
            </div>
          </div>

          <div className="p-4 flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs text-ink/70 leading-relaxed line-clamp-2">{svc.summary}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {svc.includedSteps.slice(0, 2).map((step) => (
                  <span
                    key={step}
                    className="text-[11px] glass-pill-light text-ink/80 px-2.5 py-1 rounded-full"
                  >
                    ✦ {step}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 mt-4 border-t border-ink/10">
              <div>
                <div className="font-mono font-bold text-base text-wine">{formatPKR(svc.basePrice)}</div>
                <div className="text-[11px] text-ink/50">~{svc.durationMins} mins</div>
              </div>
              <button
                type="button"
                onClick={() => onBook(svc)}
                className="bg-wine text-cream text-sm font-bold px-4 py-2 rounded-full"
              >
                Book now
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

  const { openBook, modal } = useStudioBooking(props);

  const cleanServices = props.services.filter(
    (s) =>
      s.category === 'Sanitization' ||
      s.title.toLowerCase().includes('clean') ||
      s.title.toLowerCase().includes('pest')
  );

  const estimate =
    rooms * 1100 + (kitchenSteam ? 1400 : 0) + (sofaClean ? 1600 : 0) + (mattressSanitize ? 900 : 0);
  const withVoucher = Math.round(estimate * 0.8);

  return (
    <div>
      <PageHero
        title="Cleaning Studio"
        sub="Scrub your cursor right across this header to wipe away dust — backed by 160°C dry-vapor sanitization teams."
        img={SAHULAT_IMAGES.clean}
        theme="cleaning"
        replayKey={replayKey}
        onReplay={() => setReplayKey((k) => k + 1)}
      />

      <main className="max-w-6xl mx-auto px-4 py-10 space-y-10">
        <InteractiveCleanWidget />

        {/* Room-by-Room Sanitization Quote Calculator */}
        <section className="rounded-3xl glass-surface p-6 md:p-8 grid md:grid-cols-5 gap-6 items-center">
          <div className="md:col-span-3 space-y-4">
            <span className="text-[11px] font-bold uppercase tracking-widest text-wine">
              INSTANT SANITIZATION ESTIMATOR
            </span>
            <h2 className="font-display font-extrabold text-2xl md:text-3xl">
              Custom Room & Deep-Brush Quote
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
                onClick={() => openBook(cleanServices[0])}
                className="w-full bg-cream text-ink font-bold text-sm rounded-full py-2.5"
              >
                Book Cleaning Crew →
              </button>
            )}
          </div>
        </section>

        <div>
          <h3 className="font-display font-extrabold text-2xl">Verified Cleaning & Sanitization Trades</h3>
          <ServiceGrid items={cleanServices.length ? cleanServices : props.services} onBook={openBook} />
        </div>
      </main>
      {modal}
    </div>
  );
}

/* =====================================================================
 * 2. PLUMBING & WATER LAB PAGE
 * ===================================================================== */
const PLUMBING_ISSUES = [
  {
    id: 'leak',
    title: 'Concealed Pipe Leak / Damp Wall',
    cause: 'Pressurized joint weeping or corroded tee-valve behind tile work.',
    mins: '60 – 90 mins',
    rate: 'Rs 2,200 base diagnostic',
  },
  {
    id: 'geyser',
    title: 'Instant / Storage Geyser No Heat',
    cause: 'Scaled thermostat sensor, pilot ignition fault, or pressure relief valve.',
    mins: '45 – 75 mins',
    rate: 'Rs 1,900 base service',
  },
  {
    id: 'ro',
    title: 'RO Water Purifier Slow Flow',
    cause: 'Clogged sediment cartridge or exhausted RO booster pump membrane.',
    mins: '45 mins',
    rate: 'Rs 2,000 TDS & filter swap',
  },
  {
    id: 'motor',
    title: 'Water Motor / Float Switch',
    cause: 'Dry-run airlock, capacitor fatigue, or overhead tank float jam.',
    mins: '60 mins',
    rate: 'Rs 2,100 pump overhaul',
  },
];

export function PlumbingStudioPage(props: StudioCommonProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [selectedIssue, setSelectedIssue] = useState(PLUMBING_ISSUES[0]);
  const { openBook, modal } = useStudioBooking(props);

  const plumbServices = props.services.filter((s) =>
    (s.title + ' ' + s.summary).toLowerCase().match(/plumb|geyser|ro|water|pipe|home/)
  );
  const primaryPlumb =
    props.services.find((s) => s.title.toLowerCase().includes('plumb')) || plumbServices[0] || props.services[0];

  return (
    <div>
      <PageHero
        title="Plumbing Lab"
        sub="Acoustic leak detection, pressurized water waves, geyser tune-ups, and clean RO filtration."
        img={SAHULAT_IMAGES.plumb}
        theme="plumbing"
        replayKey={replayKey}
        onReplay={() => setReplayKey((k) => k + 1)}
      />

      <main className="max-w-6xl mx-auto px-4 py-10 space-y-10">
        <section className="rounded-3xl glass-surface p-6 md:p-8 grid md:grid-cols-2 gap-6 items-center">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-wine">
              INTERACTIVE WATER & PIPE DIAGNOSTIC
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

          <div className="rounded-2xl glass-dark text-cream p-6 space-y-3">
            <div className="text-xs font-mono uppercase tracking-widest text-gold">
              DIAGNOSTIC BRIEF · {selectedIssue.mins}
            </div>
            <h3 className="font-display font-bold text-xl">{selectedIssue.title}</h3>
            <p className="text-sm text-cream/75 leading-relaxed">{selectedIssue.cause}</p>
            <div className="pt-2 border-t border-white/15 flex items-center justify-between">
              <span className="font-mono font-bold text-base text-gold">{selectedIssue.rate}</span>
              {primaryPlumb && (
                <button
                  type="button"
                  onClick={() => openBook(primaryPlumb)}
                  className="bg-cream text-ink font-bold text-xs rounded-full px-5 py-2.5"
                >
                  Dispatch Master Plumber →
                </button>
              )}
            </div>
          </div>
        </section>

        <div>
          <h3 className="font-display font-extrabold text-2xl">Plumbing & Home Infrastructure Services</h3>
          <ServiceGrid items={plumbServices.slice(0, 6)} onBook={openBook} />
        </div>
      </main>
      {modal}
    </div>
  );
}

/* =====================================================================
 * 3. DOCTOR & CLINICAL HEALTH STUDIO PAGE
 * ===================================================================== */
const CLINICAL_TRIAGE = [
  {
    id: 'rn',
    label: 'Post-Op Wound Dressing & IV',
    prep: 'Licensed RN arrives with sterile tray, vitals cuff, and digital care log.',
    voucher: 'FIRSTCARE (-Rs 300)',
  },
  {
    id: 'gp',
    label: 'Doctor Home Consultation',
    prep: 'PMDC-registered physician performs full vitals, chest exam, and prescription.',
    voucher: 'FIRSTCARE (-Rs 300)',
  },
  {
    id: 'physio',
    label: 'Elder Mobility & Physiotherapy',
    prep: 'DPT specialist runs guided joint therapy, gait recovery, and pain relief.',
    voucher: 'SAHULAT10 (-10%)',
  },
  {
    id: 'lab',
    label: 'Home Blood & Lab Phlebotomy',
    prep: 'Fasting sample draw at home in cold-chain vials with digital lab dispatch.',
    voucher: 'FIRSTCARE (-Rs 300)',
  },
];

export function ClinicalStudioPage(props: StudioCommonProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [selectedCare, setSelectedCare] = useState(CLINICAL_TRIAGE[0]);
  const { openBook, modal } = useStudioBooking(props);

  const clinicalServices = props.services.filter((s) => s.category === 'Clinical Health');

  return (
    <div>
      <PageHero
        title="Doctor & Clinical"
        sub="Live vitals monitoring, licensed RN home nursing, elder physiotherapy, and home phlebotomy."
        img={SAHULAT_IMAGES.doc}
        theme="doctor"
        replayKey={replayKey}
        onReplay={() => setReplayKey((k) => k + 1)}
      />

      <main className="max-w-6xl mx-auto px-4 py-10 space-y-10">
        <section className="rounded-3xl glass-surface p-6 md:p-8 grid md:grid-cols-2 gap-6 items-center">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-wine">
              CLINICAL TRIAGE & HOME CARE SELECTOR
            </span>
            <h2 className="font-display font-extrabold text-2xl md:text-3xl mt-1">
              Choose the medical visit you need
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
              {CLINICAL_TRIAGE.map((item) => (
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
                  <span className="inline-flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl glass-dark text-cream p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-gold font-bold">{selectedCare.voucher}</span>
              <span className="text-[11px] bg-wine text-cream px-2.5 py-0.5 rounded-full font-bold">
                PMDC / PNC Verified
              </span>
            </div>
            <h3 className="font-display font-bold text-xl">{selectedCare.label}</h3>
            <p className="text-sm text-cream/80">{selectedCare.prep}</p>
            {clinicalServices[0] && (
              <button
                type="button"
                onClick={() => openBook(clinicalServices[0])}
                className="w-full bg-cream text-ink font-bold text-sm rounded-full py-2.5 mt-2"
              >
                Schedule Clinical Visit →
              </button>
            )}
          </div>
        </section>

        <div>
          <h3 className="font-display font-extrabold text-2xl">In-Home Clinical Care Services</h3>
          <ServiceGrid items={clinicalServices.length ? clinicalServices : props.services} onBook={openBook} />
        </div>
      </main>
      {modal}
    </div>
  );
}

/* =====================================================================
 * 4. SMART MULTI-TRADE BUNDLE BUILDER PAGE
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

  const chosen = props.services.filter((s) => selectedIds.includes(s.id));
  const rawTotal = chosen.reduce((sum, s) => sum + s.basePrice, 0);
  const discountRate = chosen.length >= 3 ? 0.15 : chosen.length >= 2 ? 0.1 : 0;
  const finalTotal = Math.round(rawTotal * (1 - discountRate));

  return (
    <div>
      <PageHero
        title="Smart Bundles"
        sub="Combine home maintenance, deep cleaning, and clinical visits into one coordinated day & unlock up to 15% savings."
        img={SAHULAT_IMAGES.elec}
        theme="electrical"
      />

      <main className="max-w-6xl mx-auto px-4 py-10 grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4">
          {props.services.map((svc) => {
            const active = selectedIds.includes(svc.id);
            return (
              <button
                key={svc.id}
                type="button"
                onClick={() => toggleId(svc.id)}
                className={`text-left rounded-3xl p-5 border transition ${
                  active
                    ? 'bg-wine text-cream border-wine shadow-xl'
                    : 'glass-surface text-ink hover:border-wine'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-75">
                    {svc.category}
                  </span>
                  <span className="font-mono font-bold text-sm">{formatPKR(svc.basePrice)}</span>
                </div>
                <div className="font-display font-bold text-lg mt-1.5">{svc.title}</div>
                <p className="text-xs opacity-75 mt-1 line-clamp-2">{svc.summary}</p>
                <div className="mt-3 text-xs font-bold">
                  {active ? '✓ Added to Bundle' : '+ Add to Bundle'}
                </div>
              </button>
            );
          })}
        </div>

        <aside className="rounded-3xl glass-dark text-cream p-6 h-fit sticky top-24 space-y-4 shadow-2xl">
          <div className="text-xs font-bold uppercase tracking-widest text-gold">
            YOUR CUSTOM PACKAGE ({chosen.length} SELECTED)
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
            onClick={() => chosen[0] && openBook(chosen[0])}
            className="w-full bg-cream text-ink font-bold text-sm rounded-full py-3 disabled:opacity-40"
          >
            Book Priority Slot →
          </button>
        </aside>
      </main>
      {modal}
    </div>
  );
}

/* =====================================================================
 * 5. LIVE PUBLIC BOOKING DISPATCH TRACKER PAGE
 * ===================================================================== */
const TRACK_STEPS: Array<{ status: BookingStatus; label: string }> = [
  { status: 'pending', label: 'Requested' },
  { status: 'confirmed', label: 'Pro Accepted' },
  { status: 'en_route', label: 'En Route' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'completed', label: 'Warranty Issued' },
];

export function TrackOrderPage({ onRequireAuth }: { onRequireAuth: () => void }) {
  const [refInput, setRefInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    referenceCode: string;
    serviceTitle: string;
    serviceCategory: string;
    city: string;
    urgency: string;
    status: BookingStatus;
    scheduledDate: string;
    scheduledSlot: string;
    updatedAt: string;
    providerAssigned: boolean;
    providerFirstName?: string;
  } | null>(null);

  const lookup = async () => {
    const code = refInput.trim().toUpperCase();
    if (!code) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.trackBooking(code);
      setResult(res.tracking);
    } catch (err) {
      setResult(null);
      setError((err as Error).message || 'Booking reference not found.');
    } finally {
      setLoading(false);
    }
  };

  const currentIdx = result ? TRACK_STEPS.findIndex((s) => s.status === result.status) : -1;

  return (
    <div>
      <PageHero
        title="Track Order"
        sub="Enter any Sahulat Reference Code (SHL-XXXX) to monitor real-time HTTP polling dispatch status securely."
        img={SAHULAT_IMAGES.carpenter}
        theme="carpentry"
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
                if (e.key === 'Enter') void lookup();
              }}
              placeholder="e.g. SHL-4821"
              className="flex-1 border border-ink/15 bg-white/80 rounded-xl px-4 py-3 font-mono text-sm uppercase focus:outline-none focus:border-wine"
            />
            <button
              type="button"
              disabled={loading || !refInput.trim()}
              onClick={lookup}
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
                <span className="font-mono text-xs font-bold text-wine bg-wine/10 px-3 py-1 rounded-full">
                  {result.referenceCode}
                </span>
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
                  <span>·</span>
                  <span className="uppercase font-semibold">{result.urgency}</span>
                </p>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold uppercase tracking-wider text-wine">
                  {result.providerAssigned
                    ? `Specialist: ${result.providerFirstName} ✔`
                    : 'Matching Verified Pro'}
                </div>
                <div className="text-[11px] text-ink/50 mt-1">
                  Updated {new Date(result.updatedAt).toLocaleTimeString()}
                </div>
              </div>
            </div>

            {result.status === 'cancelled' ? (
              <div className="rounded-2xl bg-cream border border-ink/15 p-4 text-sm font-bold text-ink/70">
                This booking was cancelled. Wallet payments are automatically refunded.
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
          <div>
            <h3 className="font-display font-bold text-lg">Want to manage full invoices & 4-digit PINs?</h3>
            <p className="text-xs text-cream/70 mt-0.5">
              Sign in to view your live bookings, Wallet ledger, and printable 30-day warranty certificates.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequireAuth}
            className="bg-cream text-ink font-bold text-xs rounded-full px-5 py-2.5"
          >
            Customer Portal →
          </button>
        </div>
      </main>
    </div>
  );
}
