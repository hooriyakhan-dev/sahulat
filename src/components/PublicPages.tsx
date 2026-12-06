import { useState } from 'react';
import {
  Droplets,
  Hammer,
  HeartPulse,
  MapPin,
  Sparkles,
  Wallet,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  BookingRecord,
  PaymentMethod,
  PublicProvider,
  PublicUser,
  SavedAddress,
  ServiceCategory,
  ServiceItem,
  UrgencyLevel,
} from '../types/sahulat';
import type { PublicRoute } from './Header';
import {
  formatPKR,
  getServiceImage,
  PageHero,
  SAHULAT_IMAGES,
  TradeIcon,
} from './SahulatDefs';
import { InteractiveCleanWidget, resolveTradeTheme, type TradeTheme } from './TradeAnimations';

interface BookModalProps {
  service: ServiceItem;
  city: string;
  walletBalance: number;
  savedAddresses?: SavedAddress[];
  token: string;
  onClose: () => void;
  onBooked: (booking: BookingRecord, updatedWalletBalance?: number) => void;
  onToast: (msg: string) => void;
}

const URGENCY_MULT: Record<UrgencyLevel, number> = {
  standard: 1,
  priority: 1.25,
  emergency: 1.5,
};

export function BookModal({
  service,
  city,
  walletBalance,
  savedAddresses = [],
  token,
  onClose,
  onBooked,
  onToast,
}: BookModalProps) {
  const today = new Date();
  const defaultDate = new Date(today.getTime() + 86400000).toISOString().split('T')[0];

  const [scheduledDate, setScheduledDate] = useState(defaultDate);
  const [scheduledSlot, setScheduledSlot] = useState('11:00');
  const [urgency, setUrgency] = useState<UrgencyLevel>('standard');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('wallet');
  const [selectedCity, setSelectedCity] = useState(
    city === 'All' ? savedAddresses[0]?.city || 'Karachi' : city
  );
  const [address, setAddress] = useState(savedAddresses[0]?.address || '');
  const [notes, setNotes] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discountAmount: number } | null>(null);
  const [promoError, setPromoError] = useState('');
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const subtotal = Math.round(service.basePrice * URGENCY_MULT[urgency]);
  const computedTotal = Math.max(200, subtotal - (appliedVoucher?.discountAmount || 0));
  const insufficientWallet = payMethod === 'wallet' && walletBalance < computedTotal;
  const canConfirm = address.trim().length > 4 && !insufficientWallet && !submitting;

  const validatePromoCode = async (codeRaw: string, nextUrgency: UrgencyLevel = urgency) => {
    const trimmed = codeRaw.trim().toUpperCase();
    if (!trimmed) {
      setAppliedVoucher(null);
      setPromoError('');
      return;
    }
    setCheckingPromo(true);
    setPromoError('');
    try {
      const res = await api.validateVoucher(token, {
        serviceId: service.id,
        urgency: nextUrgency,
        code: trimmed,
      });
      if (res.code && res.discountAmount > 0) {
        setAppliedVoucher({ code: res.code, discountAmount: res.discountAmount });
        setPromoInput(res.code);
      } else {
        setAppliedVoucher(null);
      }
    } catch (err) {
      setAppliedVoucher(null);
      setPromoError((err as Error).message || 'Invalid promo code.');
    } finally {
      setCheckingPromo(false);
    }
  };

  const handleConfirm = async () => {
    if (!canConfirm) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.createBooking(token, {
        serviceId: service.id,
        urgency,
        payMethod,
        scheduledDate,
        scheduledSlot,
        address: address.trim(),
        city: selectedCity,
        notes: notes.trim(),
        voucherCode: appliedVoucher?.code,
      });
      onToast(`Booking ${res.booking.referenceCode} confirmed!`);
      onBooked(res.booking, res.walletBalance);
    } catch (err) {
      setError((err as Error).message || 'Unable to place booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-ink/60 backdrop-blur-md z-50 grid place-items-center p-4"
      onClick={onClose}
    >
      <div
        className="glass-surface-strong text-ink rounded-3xl p-6 w-full max-w-md max-h-[90vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="text-[11px] font-bold tracking-widest text-wine uppercase">
              {service.category}
            </div>
            <h3 className="font-display font-extrabold text-xl mt-0.5">{service.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-ink/15 grid place-items-center text-sm"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 mb-3">
          {(
            [
              ['standard', 'Standard', 'Base'],
              ['priority', 'Priority', '+25%'],
              ['emergency', 'Urgent 60m', '+50%'],
            ] as Array<[UrgencyLevel, string, string]>
          ).map(([val, label, tag]) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                setUrgency(val);
                if (appliedVoucher) {
                  void validatePromoCode(appliedVoucher.code, val);
                }
              }}
              className={`rounded-xl border py-2 px-2 text-center transition ${
                urgency === val
                  ? 'bg-wine text-cream border-wine'
                  : 'bg-cream/60 border-ink/15 text-ink hover:border-wine'
              }`}
            >
              <div className="text-xs font-bold">{label}</div>
              <div className="text-[10px] opacity-75">{tag}</div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5 mb-2.5">
          <label className="text-xs font-bold block">
            Date
            <input
              type="date"
              value={scheduledDate}
              min={today.toISOString().split('T')[0]}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="text-xs font-bold block">
            Time slot
            <select
              value={scheduledSlot}
              onChange={(e) => setScheduledSlot(e.target.value)}
              className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2 text-sm font-normal"
            >
              {['09:00', '11:00', '13:00', '15:00', '17:00', '19:00'].map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mb-2.5">
          <label className="text-xs font-bold block">
            City
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2 text-sm font-normal"
            >
              {['Karachi', 'Lahore', 'Islamabad'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold block">
            Payment
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2 text-sm font-normal"
            >
              <option value="wallet">Wallet ({formatPKR(walletBalance)})</option>
              <option value="jazzcash">JazzCash</option>
              <option value="easypaisa">Easypaisa</option>
              <option value="cash">Cash on service</option>
            </select>
          </label>
        </div>

        {savedAddresses.length > 0 && (
          <div className="mb-2.5">
            <div className="text-[11px] font-bold text-ink/60 uppercase tracking-wider mb-1.5">
              Saved Address Vault
            </div>
            <div className="flex flex-wrap gap-1.5">
              {savedAddresses.map((saved) => (
                <button
                  key={saved.id}
                  type="button"
                  onClick={() => {
                    setSelectedCity(saved.city);
                    setAddress(saved.address);
                  }}
                  className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full border transition ${
                    address === saved.address
                      ? 'bg-wine text-cream border-wine'
                      : 'bg-cream border-ink/15 text-ink hover:border-wine'
                  }`}
                >
                  <MapPin className="w-3 h-3" />
                  <span>{saved.label} ({saved.city})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="text-xs font-bold block mb-2.5">
          {service.category === 'Clinical Health' ? 'Clinic / Home visit address' : 'Service address'}
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House #, street, sector/block, landmark"
            rows={2}
            className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2 text-sm font-normal"
          />
        </label>

        <label className="text-xs font-bold block mb-2.5">
          Notes (optional)
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Gate instructions, fault details, or allergies"
            className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2 text-sm font-normal"
          />
        </label>

        <div className="mb-3 glass-surface rounded-2xl p-3">
          <div className="flex items-center justify-between text-[11px] font-bold text-ink/70 uppercase tracking-wider mb-1.5">
            <span>Promo Voucher</span>
            <span className="text-wine">SAHULAT10 · CLEAN20 · FIRSTCARE</span>
          </div>
          <div className="flex gap-2">
            <input
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
              placeholder="Enter voucher code"
              className="flex-1 border border-ink/15 bg-white/80 rounded-xl px-3 py-1.5 text-xs font-mono uppercase"
              aria-label="Promo voucher code"
            />
            <button
              type="button"
              disabled={checkingPromo || !promoInput.trim()}
              onClick={() => validatePromoCode(promoInput)}
              className="bg-ink text-cream text-xs font-bold rounded-xl px-3.5 py-1.5 disabled:opacity-40"
            >
              {checkingPromo ? '...' : 'Apply'}
            </button>
          </div>
          {appliedVoucher && (
            <div className="mt-1.5 flex items-center justify-between text-xs text-emerald-700 font-bold">
              <span>✓ {appliedVoucher.code} applied (-{formatPKR(appliedVoucher.discountAmount)})</span>
              <button
                type="button"
                onClick={() => {
                  setAppliedVoucher(null);
                  setPromoInput('');
                }}
                className="underline text-[11px]"
              >
                Remove
              </button>
            </div>
          )}
          {promoError && <div className="mt-1.5 text-xs font-semibold text-red-700">{promoError}</div>}
        </div>

        {insufficientWallet && (
          <div className="mb-3 rounded-xl bg-wine/10 text-wine text-xs font-semibold px-3 py-2">
            Wallet balance ({formatPKR(walletBalance)}) is below {formatPKR(computedTotal)}. Top up your Wallet or select JazzCash/Easypaisa/Cash.
          </div>
        )}

        {error && (
          <div className="mb-3 rounded-xl bg-red-100 text-red-800 text-xs font-semibold px-3 py-2">
            {error}
          </div>
        )}

        <div className="bg-cream rounded-xl p-3 mb-4 text-sm space-y-1">
          {appliedVoucher && (
            <div className="flex justify-between text-xs text-ink/60">
              <span>Voucher savings ({appliedVoucher.code})</span>
              <span className="font-mono text-emerald-700 font-bold">
                -{formatPKR(appliedVoucher.discountAmount)}
              </span>
            </div>
          )}
          <div className="flex justify-between items-center">
            <span className="font-medium text-ink/70">Server-verified total</span>
            <b className="font-mono text-base text-wine">{formatPKR(computedTotal)}</b>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 border border-ink/20 rounded-xl py-2.5 text-sm font-bold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            className="flex-1 bg-wine disabled:opacity-40 text-cream rounded-xl py-2.5 text-sm font-bold"
          >
            {submitting ? 'Confirming...' : 'Confirm booking'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ServicesDirectoryProps {
  services: ServiceItem[];
  providers: PublicProvider[];
  user: PublicUser | null;
  token: string | null;
  city: string;
  setCity: (city: string) => void;
  walletBalance: number;
  onRequireAuth: () => void;
  onGoWallet?: () => void;
  onSelectTradeTheme?: (theme: TradeTheme) => void;
  onBookingCreated: (booking: BookingRecord, updatedWalletBalance?: number) => void;
  onToast: (msg: string) => void;
}

const TRADE_FILTERS = [
  { id: 'default' as TradeTheme, Icon: Wrench, label: 'All Trades', keywords: [] as string[] },
  { id: 'cleaning' as TradeTheme, Icon: Sparkles, label: 'Cleaning Brush', keywords: ['clean', 'sanitiz', 'pest'] },
  { id: 'plumbing' as TradeTheme, Icon: Droplets, label: 'Plumbing Flow', keywords: ['plumb', 'geyser', 'ro', 'water'] },
  { id: 'doctor' as TradeTheme, Icon: HeartPulse, label: 'Doctor & Health', keywords: ['clinical', 'health', 'nurs', 'physio', 'lab', 'elder'] },
  { id: 'electrical' as TradeTheme, Icon: Zap, label: 'Electrical & HVAC', keywords: ['electr', 'hvac', 'ac', 'appliance'] },
  { id: 'carpentry' as TradeTheme, Icon: Hammer, label: 'Carpentry & Locks', keywords: ['carpent', 'lock', 'paint'] },
];

export function ServicesDirectory({
  services,
  providers,
  user,
  token,
  city,
  setCity,
  walletBalance,
  onRequireAuth,
  onGoWallet,
  onSelectTradeTheme,
  onBookingCreated,
  onToast,
}: ServicesDirectoryProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ServiceCategory>('All');
  const [activeTrade, setActiveTrade] = useState<TradeTheme>('default');
  const [query, setQuery] = useState('');
  const [bookingService, setBookingService] = useState<ServiceItem | null>(null);

  const tradeKeywords = TRADE_FILTERS.find((t) => t.id === activeTrade)?.keywords || [];

  const filteredServices = services.filter((s) => {
    const matchCat = selectedCategory === 'All' || s.category === selectedCategory;
    const text = (s.title + ' ' + s.summary + ' ' + s.category).toLowerCase();
    const matchTrade =
      tradeKeywords.length === 0 || tradeKeywords.some((kw) => text.includes(kw));
    const matchQuery = text.includes(query.toLowerCase().trim());
    return matchCat && matchTrade && matchQuery;
  });

  const handlePickCategory = (cat: 'All' | ServiceCategory) => {
    setSelectedCategory(cat);
    setActiveTrade('default');
    const nextTheme: TradeTheme =
      cat === 'Sanitization'
        ? 'cleaning'
        : cat === 'Clinical Health'
          ? 'doctor'
          : cat === 'Home Care'
            ? 'electrical'
            : 'default';
    onSelectTradeTheme?.(nextTheme);
  };

  const handlePickTrade = (tradeId: TradeTheme) => {
    setActiveTrade(tradeId);
    setSelectedCategory('All');
    onSelectTradeTheme?.(tradeId);
  };

  const matchingProviders = providers.filter((p) => city === 'All' || p.city === city);

  const handleBookClick = (service: ServiceItem) => {
    if (!user || !token) {
      onRequireAuth();
      return;
    }
    if (user.role !== 'customer') {
      onToast('Switch to or register a Customer account to place service bookings.');
      return;
    }
    setBookingService(service);
  };

  return (
    <div>
      {/* Wine Hero Banner inside Services / Customer Workspace */}
      <div className="rounded-3xl bg-gradient-to-r from-wine/95 via-wined/95 to-ink/95 backdrop-blur-xl border border-white/15 text-cream p-6 md:p-8 mb-6 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-extrabold text-2xl md:text-3xl">
              {user ? `Salaam, ${user.name.split(' ')[0]}` : 'Find trusted home & health help'}
            </h2>
            <p className="text-cream/75 text-sm mt-1">
              Transparent upfront rates, ID-verified trades, and 4-digit completion PIN protection.
            </p>
          </div>
          {user?.role === 'customer' && onGoWallet && (
            <button
              type="button"
              onClick={onGoWallet}
              className="inline-flex items-center gap-1.5 text-sm font-bold glass-surface-strong text-ink rounded-full px-4 py-2 shadow"
            >
              <Wallet className="w-4 h-4 text-wine" />
              <span>Wallet: {formatPKR(walletBalance)}</span>
            </button>
          )}
        </div>

        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <input
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              const inferred = resolveTradeTheme(val);
              if (inferred !== 'default') {
                onSelectTradeTheme?.(inferred);
              }
            }}
            placeholder="Search plumber, clinical nurse, AC inverter, sanitization..."
            className="flex-1 rounded-xl px-4 py-3 text-sm bg-white/90 backdrop-blur-md text-ink focus:outline-none border border-white/40"
            aria-label="Search services"
          />
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="rounded-xl px-4 py-3 text-sm font-semibold bg-white/90 backdrop-blur-md text-ink focus:outline-none border border-white/40"
            aria-label="Filter by city"
          >
            {['All', 'Karachi', 'Lahore', 'Islamabad'].map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Cities' : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Pills & Live Trade Header Animation Switcher */}
      <div className="space-y-3 mb-6">
        <div className="flex flex-wrap gap-2">
          {(['All', 'Home Care', 'Clinical Health', 'Sanitization'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handlePickCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-bold transition ${
                selectedCategory === cat && activeTrade === 'default'
                  ? 'bg-wine text-cream shadow'
                  : 'glass-pill-light text-ink hover:border-wine'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-widest text-ink/55 mr-1">
            Live Header Physics:
          </span>
          {TRADE_FILTERS.map((tr) => {
            const Icon = tr.Icon;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => handlePickTrade(tr.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                  activeTrade === tr.id
                    ? 'bg-ink text-cream shadow'
                    : 'glass-pill-light text-ink/80 hover:border-wine'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tr.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Brush-Wipe Cleaning Demo when browsing Sanitization or All */}
      {(activeTrade === 'cleaning' ||
        selectedCategory === 'Sanitization' ||
        (selectedCategory === 'All' && activeTrade === 'default')) && <InteractiveCleanWidget />}

      {/* Live Services Grid */}
      <h3 className="font-display font-bold text-xl mb-3">
        {selectedCategory === 'All' ? 'Verified Service Divisions' : `${selectedCategory} Services`}{' '}
        <span className="text-ink/45 font-normal text-base">({filteredServices.length})</span>
      </h3>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredServices.map((svc) => (
          <article
            key={svc.id}
            className="tilt rv rounded-3xl glass-surface overflow-hidden flex flex-col"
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
                  <div className="font-mono font-bold text-base text-wine">
                    {formatPKR(svc.basePrice)}
                  </div>
                  <div className="text-[11px] text-ink/50">
                    ~{svc.durationMins} mins · {svc.reviewCount} reviews
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleBookClick(svc)}
                  className="bg-wine text-cream text-sm font-bold px-4 py-2 rounded-full"
                >
                  {svc.category === 'Clinical Health' ? 'Book visit' : 'Book now'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {filteredServices.length === 0 && (
        <p className="text-sm text-ink/60 py-8 text-center">No services match your search filter.</p>
      )}

      {/* Approved Live Specialists Bar */}
      {matchingProviders.length > 0 && (
        <div className="mt-10 pt-8 border-t border-ink/10">
          <h3 className="font-display font-bold text-xl mb-3">
            Active Verified Specialists {city !== 'All' ? `in ${city}` : ''}
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {matchingProviders.map((p) => (
              <div
                key={p.id}
                className="tilt rv glass-surface rounded-2xl p-4 flex items-center gap-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-wine/12 text-wine grid place-items-center shrink-0">
                  <TradeIcon categoryOrTitle={p.specialty} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-sm truncate">
                    {p.name} <span className="text-wine">✔</span>
                  </div>
                  <div className="text-xs text-ink/55 truncate">
                    {p.specialty} · {p.city}
                  </div>
                  <div className="text-xs font-mono text-ink/70 mt-1">
                    ★ {p.rating.toFixed(1)} · {p.jobsCompleted} jobs · {p.available ? 'Available' : 'Busy'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {bookingService && token && (
        <BookModal
          service={bookingService}
          city={city}
          walletBalance={walletBalance}
          savedAddresses={user?.savedAddresses}
          token={token}
          onClose={() => setBookingService(null)}
          onBooked={(booking, newBal) => {
            setBookingService(null);
            onBookingCreated(booking, newBal);
          }}
          onToast={onToast}
        />
      )}
    </div>
  );
}

export function ProvidersPage({
  providers,
  services,
  city,
  setCity,
  setPub,
}: {
  providers: PublicProvider[];
  services: ServiceItem[];
  city: string;
  setCity: (c: string) => void;
  setPub: (r: PublicRoute) => void;
}) {
  const filtered = providers.filter((p) => city === 'All' || p.city === city);

  return (
    <div>
      <PageHero
        title="Providers"
        sub="Every specialist is CNIC-checked, licence-verified, and approved by Sahulat admins before taking a single dispatch."
        img={SAHULAT_IMAGES.team}
        theme="carpentry"
      />

      <main className="max-w-6xl mx-auto px-5 py-12">
        <div className="flex gap-2 mb-8 flex-wrap items-center justify-between">
          <div className="flex gap-2 flex-wrap">
            {['All', 'Karachi', 'Lahore', 'Islamabad'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCity(c)}
                className={`px-5 py-2 rounded-full text-sm font-bold transition ${
                  city === c ? 'bg-wine text-cream shadow' : 'glass-pill-light text-ink hover:border-wine'
                }`}
              >
                {c === 'All' ? 'All Cities' : c}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPub('register')}
            className="text-sm font-bold text-wine underline underline-offset-4"
          >
            Apply as a specialist →
          </button>
        </div>

        {filtered.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((p) => (
              <article key={p.id} className="tilt rv rounded-3xl glass-surface overflow-hidden">
                <div className="relative h-52 bg-ink">
                  <img
                    alt={p.name}
                    src={getServiceImage(p.specialty, p.specialty.toLowerCase().includes('nurs') ? 'Clinical Health' : 'Home Care')}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/85 to-transparent" />
                  <span className="absolute top-3 right-3 glass-surface-strong text-ink text-xs font-bold rounded-full px-2.5 py-1">
                    ★ {p.rating.toFixed(1)}
                  </span>
                  <div className="absolute bottom-3 left-4 text-cream">
                    <h3 className="font-display font-bold text-xl">{p.name} ✔</h3>
                    <div className="text-xs text-cream/75">
                      {p.specialty} · {p.city}
                    </div>
                  </div>
                </div>
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <div className="font-mono font-bold text-wine">{formatPKR(p.basePrice)}</div>
                    <div className="text-xs text-ink/55">
                      {p.jobsCompleted} jobs · {p.available ? 'Online' : 'Offline'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPub('services')}
                    className="bg-wine text-cream text-sm font-bold rounded-full px-5 py-2.5"
                  >
                    Book trade
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="space-y-8">
            <div className="rounded-3xl glass-surface p-8 text-center">
              <div className="text-xs font-bold tracking-widest text-wine mb-2">ADMIN-GOVERNED ONBOARDING</div>
              <h2 className="font-display font-extrabold text-2xl md:text-3xl">
                Approved specialists appear here automatically
              </h2>
              <p className="text-sm text-ink/65 max-w-xl mx-auto mt-2">
                When a provider registers with their 13-digit CNIC and an administrator approves their credentials, their live verified profile unlocks here and in customer dispatch.
              </p>
              <button
                type="button"
                onClick={() => setPub('register')}
                className="mt-5 bg-wine text-cream text-sm font-bold rounded-full px-6 py-3"
              >
                Register as verified specialist
              </button>
            </div>

            <div>
              <h3 className="font-display font-bold text-xl mb-4">Active Trade Divisions Available to Book</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {services.slice(0, 6).map((svc) => (
                  <article key={svc.id} className="tilt rv rounded-3xl glass-surface overflow-hidden">
                    <div className="relative h-48 bg-ink">
                      <img
                        alt={svc.title}
                        src={getServiceImage(svc.title, svc.category, svc.imageUrl)}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink/85 to-transparent" />
                      <span className="absolute top-3 right-3 glass-surface-strong text-ink text-xs font-bold rounded-full px-2.5 py-1">
                        ★ {svc.rating.toFixed(1)}
                      </span>
                      <div className="absolute bottom-3 left-4 right-4 text-cream">
                        <h4 className="font-display font-bold text-lg leading-tight">{svc.title}</h4>
                        <div className="text-xs text-cream/75 mt-0.5">{svc.category}</div>
                      </div>
                    </div>
                    <div className="p-4 flex items-center justify-between">
                      <div>
                        <div className="font-mono font-bold text-wine">{formatPKR(svc.basePrice)}</div>
                        <div className="text-xs text-ink/55">{svc.reviewCount} verified reviews</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPub('services')}
                        className="bg-wine text-cream text-sm font-bold rounded-full px-5 py-2"
                      >
                        Explore
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export function PricingPage({ setPub }: { setPub: (r: PublicRoute) => void }) {
  const tiers: Array<[string, string, string, string[]]> = [
    [
      'Customers',
      'Free',
      'Pay only for the service you book.',
      [
        'Admin-verified providers only',
        'Sahulat Wallet, JazzCash, Easypaisa or Cash',
        'Cancel free before specialist travels',
        'Private 4-digit PIN handover receipt',
      ],
    ],
    [
      'Wallet',
      '0% fees',
      'One-tap bookings and instant auto-refunds.',
      [
        'Top up via JazzCash or Easypaisa',
        'Cancelled wallet bookings refund automatically',
        'Full server-ledger transaction history',
        'Strict ownership & role protection',
      ],
    ],
    [
      'Providers',
      '10%',
      'Commission on completed jobs only.',
      [
        'Zero monthly subscription fees',
        'Admin-verified CNIC profile badge',
        'Open dispatch queue & status tracking',
        'Net earnings & payout breakdown',
      ],
    ],
  ];

  return (
    <div>
      <PageHero
        title="Pricing"
        sub="Simple, honest fees. You always see the exact PKR total before confirming."
        img={SAHULAT_IMAGES.clean}
        theme="cleaning"
      />
      <main className="max-w-6xl mx-auto px-5 py-14 grid md:grid-cols-3 gap-6">
        {tiers.map(([name, headline, desc, bullets], idx) => (
          <div
            key={name}
            className={`tilt rv rounded-3xl p-7 ${
              idx === 1 ? 'bg-wine/95 backdrop-blur-xl border border-white/20 text-cream shadow-2xl' : 'glass-surface'
            }`}
          >
            <div className="text-xs tracking-widest font-bold opacity-75">{name.toUpperCase()}</div>
            <div className="font-display font-extrabold text-5xl md:text-6xl mt-3">{headline}</div>
            <p className="mt-2 opacity-80 text-sm">{desc}</p>
            <ul className="mt-6 grid gap-2.5 text-sm">
              {bullets.map((b) => (
                <li key={b}>✦ {b}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setPub('register')}
              className={`mt-8 w-full font-bold rounded-full py-3 ${
                idx === 1 ? 'bg-cream text-ink' : 'bg-wine text-cream'
              }`}
            >
              Get started
            </button>
          </div>
        ))}
      </main>
    </div>
  );
}

export function AboutPage() {
  const values = [
    ['Trust first', 'No technician or clinician accesses dispatch queues without admin CNIC verification.'],
    ['Fair for providers', 'Clear 10% platform fee, instant payout ledgers, and direct customer ratings.'],
    ['Health is care too', 'Licensed nurses and physiotherapists booked with the same simplicity as a plumber.'],
    ['Built for Pakistan', 'PKR pricing, Sahulat Wallet, JazzCash, Easypaisa, cash, and zero-WebSocket Vercel reliability.'],
  ];

  return (
    <div>
      <PageHero
        title="About"
        sub="We are building the everyday home and healthcare app Pakistan deserves."
        img={SAHULAT_IMAGES.doc}
        theme="doctor"
      />
      <main className="max-w-6xl mx-auto px-5 py-16">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div className="rv">
            <h2 className="font-display font-extrabold text-4xl md:text-5xl leading-tight">
              One app. Every everyday need.
            </h2>
            <p className="mt-4 text-ink/70 leading-relaxed">
              Finding a reliable electrician, hospital-grade steam sanitizer, or a licensed clinical nurse still means endless unverified phone calls. Sahulat unifies verified professionals, Wallet auto-refunds, 4-digit completion PINs, and live polling in one cohesive workspace.
            </p>
          </div>
          <div className="relative h-80 rv">
            <img
              alt="Electrical specialist"
              src={SAHULAT_IMAGES.elec}
              className="absolute left-0 top-0 w-3/5 h-56 object-cover rounded-3xl shadow-lg"
            />
            <img
              alt="Deep sanitization crew"
              src={SAHULAT_IMAGES.clean}
              className="absolute right-0 bottom-0 w-3/5 h-56 object-cover rounded-3xl border-4 border-cream shadow-xl"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-5 mt-16">
          {values.map(([t, d]) => (
            <div key={t} className="tilt rv glass-surface rounded-3xl p-7">
              <h3 className="font-display font-bold text-2xl text-wine">{t}</h3>
              <p className="text-ink/65 mt-1 text-sm leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export function HelpPage() {
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');

  const quickFaq = [
    ['How do I book?', 'Pick a service on the Services page, choose dispatch urgency, date, time slot, address and payment method.'],
    ['How do Wallet refunds work?', 'Cancel any Wallet-paid booking before the specialist starts work and the full amount returns automatically to your Sahulat Wallet.'],
    ['How do I become a provider?', 'Create a Provider account with your 13-digit CNIC and trade specialty, then wait for an Administrator to approve your profile.'],
  ];

  const inp = 'w-full border border-ink/15 rounded-xl px-4 py-3 mb-3 bg-white/75 backdrop-blur-md text-sm focus:outline-none focus:border-wine';

  return (
    <div>
      <PageHero
        title="Help"
        sub="Questions, feedback, or a question about a live booking? Reach our support desk or ask Sahulat AI."
        img={SAHULAT_IMAGES.room}
        theme="plumbing"
      />
      <main className="max-w-6xl mx-auto px-5 py-14 grid md:grid-cols-2 gap-10">
        <div className="rv glass-surface rounded-3xl p-6 md:p-8">
          <h2 className="font-display font-extrabold text-3xl mb-4">Contact support</h2>
          {submitted ? (
            <div className="glass-surface-strong rounded-2xl p-6 font-bold text-wine">
              Thank you, {name || 'friend'}! Our Karachi & Lahore dispatch desk will respond within 24 hours.
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim() && contact.trim() && message.trim()) {
                  setSubmitted(true);
                }
              }}
            >
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inp}
                placeholder="Your name"
                required
                aria-label="Your name"
              />
              <input
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className={inp}
                placeholder="Email or phone"
                required
                aria-label="Email or phone"
              />
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className={inp}
                rows={4}
                placeholder="How can we help?"
                required
                aria-label="Message"
              />
              <button type="submit" className="bg-wine text-cream font-bold rounded-full px-7 py-3">
                Send message
              </button>
            </form>
          )}
          <p className="mt-5 text-sm text-ink/60">support@sahulat.pk · Mon–Sat, 9am–9pm PKT</p>
        </div>

        <div className="rv glass-surface rounded-3xl p-6 md:p-8">
          <h2 className="font-display font-extrabold text-3xl mb-4">Quick answers</h2>
          {quickFaq.map(([q, a]) => (
            <details key={q} className="border-b border-ink/15 py-3">
              <summary className="font-bold cursor-pointer text-base">{q}</summary>
              <p className="text-ink/65 mt-1.5 text-sm leading-relaxed">{a}</p>
            </details>
          ))}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('sahulat-bot'))}
            className="mt-6 bg-ink text-cream font-bold rounded-full px-7 py-3"
          >
            ✦ Ask Sahulat AI
          </button>
        </div>
      </main>
    </div>
  );
}
