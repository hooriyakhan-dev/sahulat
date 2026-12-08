import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Droplets,
  Hammer,
  HeartPulse,
  MapPin,
  Sparkles,
  Star,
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
  ReviewRecord,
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
  SAHULAT_GALLERY_CATALOG,
  SAHULAT_IMAGES,
  TradeIcon,
} from './SahulatDefs';
import { InteractiveCleanWidget, resolveTradeTheme, type TradeTheme } from './TradeAnimations';

export const ADDON_OPTIONS = [
  { id: 'deep_inspection', label: 'Deep Diagnostic Inspection', price: 450 },
  { id: 'eco_consumables', label: 'Eco-Safe Consumables Kit', price: 600 },
  { id: 'warranty_plus', label: 'Extended 60-Day Warranty', price: 500 },
  { id: 'same_day_kit', label: 'Same-Day Priority Prep Kit', price: 350 },
] as const;

export const ADDON_PRICE_MAP: Record<string, number> = {
  deep_inspection: 450,
  eco_consumables: 600,
  warranty_plus: 500,
  same_day_kit: 350,
};

export interface InitialBookingCalculator {
  urgency?: UrgencyLevel;
  scopeUnits?: number;
  addons?: string[];
  promoCode?: string;
}

export function calculatePriceBreakdown(
  basePrice: number,
  scopeUnits: number,
  addons: string[],
  urgency: UrgencyLevel,
  discountAmount = 0
) {
  const units = Math.min(5, Math.max(1, Math.round(scopeUnits || 1)));
  const scopeCost = units === 1 ? basePrice : Math.round(basePrice * (1 + (units - 1) * 0.65));
  const addonsCost = addons.reduce((sum, key) => sum + (ADDON_PRICE_MAP[key] || 0), 0);
  const urgencyRate = urgency === 'emergency' ? 0.5 : urgency === 'priority' ? 0.25 : 0;
  const urgencySurcharge = Math.round(scopeCost * urgencyRate);
  const subtotal = scopeCost + urgencySurcharge + addonsCost;
  const totalPrice = Math.max(200, subtotal - discountAmount);
  return { units, scopeCost, addonsCost, urgencySurcharge, subtotal, totalPrice };
}

interface ServiceDetailModalProps {
  service: ServiceItem;
  token: string | null;
  onClose: () => void;
  onProceedToBook: (service: ServiceItem, calc: InitialBookingCalculator) => void;
}

export function ServiceDetailModal({
  service,
  token,
  onClose,
  onProceedToBook,
}: ServiceDetailModalProps) {
  const [scopeUnits, setScopeUnits] = useState(1);
  const [addons, setAddons] = useState<string[]>([]);
  const [urgency, setUrgency] = useState<UrgencyLevel>('standard');
  const [promoCode, setPromoCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [promoMsg, setPromoMsg] = useState('');
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  useEffect(() => {
    let active = true;
    setLoadingReviews(true);
    api
      .listServiceReviews(service.id)
      .then((res) => {
        if (active) setReviews(res.reviews);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoadingReviews(false);
      });
    return () => {
      active = false;
    };
  }, [service.id]);

  const breakdown = calculatePriceBreakdown(
    service.basePrice,
    scopeUnits,
    addons,
    urgency,
    discountAmount
  );

  const toggleAddon = (id: string) => {
    setAddons((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
    setDiscountAmount(0);
    setPromoMsg('');
  };

  const applyPromoEstimate = async () => {
    const clean = promoCode.trim().toUpperCase();
    if (!clean) {
      setDiscountAmount(0);
      setPromoMsg('');
      return;
    }
    if (token) {
      try {
        const res = await api.validateVoucher(token, {
          serviceId: service.id,
          urgency,
          scopeUnits,
          addons,
          code: clean,
        });
        setDiscountAmount(res.discountAmount || 0);
        setPromoCode(res.code || clean);
        setPromoMsg(`${res.code || clean} saves ${formatPKR(res.discountAmount)}`);
        return;
      } catch (err) {
        setDiscountAmount(0);
        setPromoMsg((err as Error).message || 'Invalid voucher code');
        return;
      }
    }
    // Guest preview calculation matching server rules
    if (clean === 'SAHULAT10') {
      const d = Math.round(breakdown.subtotal * 0.1);
      setDiscountAmount(d);
      setPromoMsg(`SAHULAT10 saves ${formatPKR(d)}`);
    } else if (clean === 'CLEAN20' && service.category === 'Sanitization') {
      const d = Math.round(breakdown.subtotal * 0.2);
      setDiscountAmount(d);
      setPromoMsg(`CLEAN20 saves ${formatPKR(d)}`);
    } else if (clean === 'FIRSTCARE' && service.category === 'Clinical Health') {
      const d = Math.min(300, Math.round(breakdown.subtotal * 0.35));
      setDiscountAmount(d);
      setPromoMsg(`FIRSTCARE saves ${formatPKR(d)}`);
    } else {
      setDiscountAmount(0);
      setPromoMsg('Try SAHULAT10, CLEAN20 (Sanitization), or FIRSTCARE (Clinical)');
    }
  };

  return (
    <div
      className="fixed inset-0 bg-ink/65 backdrop-blur-md z-50 grid place-items-center p-4"
      onClick={onClose}
    >
      <div
        className="glass-surface-strong text-ink rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-48 bg-ink">
          <img
            src={getServiceImage(service.title, service.category, service.imageUrl)}
            alt={service.title}
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-paper/90 text-ink grid place-items-center shadow"
            aria-label="Close service calculator"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-4 left-6 right-6 text-cream">
            <span className="glass-pill text-[11px] font-bold px-3 py-1 rounded-full">
              {service.category} · ~{service.durationMins} mins · ★ {service.rating.toFixed(1)} ({service.reviewCount})
            </span>
            <h3 className="font-display font-extrabold text-2xl mt-2">{service.title}</h3>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <p className="text-sm text-ink/75 leading-relaxed">{service.summary}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {service.includedSteps.map((step) => (
                <span
                  key={step}
                  className="text-xs glass-pill-light text-ink/85 px-3 py-1 rounded-full font-medium"
                >
                  ✓ {step}
                </span>
              ))}
            </div>
          </div>

          {/* Interactive Price Calculator */}
          <div className="rounded-2xl bg-cream/85 border border-ink/12 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-wine">
                <Calculator className="w-4 h-4" />
                <span>Interactive Price Calculator</span>
              </div>
              <span className="font-mono text-xs text-ink/60">
                Base rate: {formatPKR(service.basePrice)}
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span>Service Scope / Units or Rooms</span>
                <span className="font-mono text-wine">
                  {scopeUnits} {scopeUnits === 1 ? 'unit (Base)' : 'units (+65% per extra)'}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={scopeUnits}
                onChange={(e) => {
                  setScopeUnits(Number(e.target.value));
                  setDiscountAmount(0);
                }}
                className="w-full accent-wine"
                aria-label="Scope units"
              />
            </div>

            <div>
              <div className="text-xs font-bold mb-2">Dispatch Speed</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['standard', 'Standard', 'Base rate'],
                    ['priority', 'Priority', '+25% fast slot'],
                    ['emergency', 'Emergency 60m', '+50% urgent dispatch'],
                  ] as Array<[UrgencyLevel, string, string]>
                ).map(([val, label, sub]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setUrgency(val);
                      setDiscountAmount(0);
                    }}
                    className={`rounded-xl border px-2.5 py-2 text-left transition ${
                      urgency === val
                        ? val === 'emergency'
                          ? 'bg-red-700 text-white border-red-700'
                          : 'bg-wine text-cream border-wine'
                        : 'bg-white/80 border-ink/15 text-ink hover:border-wine'
                    }`}
                  >
                    <div className="text-xs font-bold flex items-center gap-1">
                      {val === 'emergency' && <AlertTriangle className="w-3 h-3 shrink-0" />}
                      <span>{label}</span>
                    </div>
                    <div className="text-[10px] opacity-80 mt-0.5">{sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold mb-2">Optional Add-ons</div>
              <div className="grid sm:grid-cols-2 gap-2">
                {ADDON_OPTIONS.map((addon) => {
                  const checked = addons.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer transition ${
                        checked
                          ? 'bg-wine/10 border-wine text-ink font-bold'
                          : 'bg-white/75 border-ink/12 text-ink/80'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddon(addon.id)}
                          className="accent-wine"
                        />
                        <span>{addon.label}</span>
                      </span>
                      <span className="font-mono font-bold text-wine">+{formatPKR(addon.price)}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2">
              <input
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="Promo code (SAHULAT10 / CLEAN20 / FIRSTCARE)"
                className="flex-1 border border-ink/15 bg-white rounded-xl px-3 py-2 text-xs font-mono uppercase"
              />
              <button
                type="button"
                onClick={applyPromoEstimate}
                className="bg-ink text-cream text-xs font-bold rounded-xl px-4 py-2"
              >
                Check
              </button>
            </div>
            {promoMsg && <div className="text-xs font-semibold text-wine">{promoMsg}</div>}

            {/* Clear Itemized Breakdown */}
            <div className="rounded-xl bg-white/85 border border-ink/10 p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-ink/65">
                  Scope cost ({breakdown.units} {breakdown.units === 1 ? 'unit' : 'units'})
                </span>
                <span className="font-mono font-semibold">{formatPKR(breakdown.scopeCost)}</span>
              </div>
              {breakdown.addonsCost > 0 && (
                <div className="flex justify-between">
                  <span className="text-ink/65">Selected add-ons ({addons.length})</span>
                  <span className="font-mono font-semibold">+{formatPKR(breakdown.addonsCost)}</span>
                </div>
              )}
              {breakdown.urgencySurcharge > 0 && (
                <div className="flex justify-between text-wine font-semibold">
                  <span>
                    {urgency === 'emergency' ? 'Emergency 60m Dispatch (+50%)' : 'Priority Slot (+25%)'}
                  </span>
                  <span className="font-mono">+{formatPKR(breakdown.urgencySurcharge)}</span>
                </div>
              )}
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Voucher Savings ({promoCode})</span>
                  <span className="font-mono">-{formatPKR(discountAmount)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-ink/10 flex justify-between items-center text-sm">
                <span className="font-bold text-ink">Estimated Total</span>
                <span className="font-mono font-extrabold text-lg text-wine">
                  {formatPKR(breakdown.totalPrice)}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onProceedToBook(service, {
                    urgency,
                    scopeUnits,
                    addons,
                    promoCode: discountAmount > 0 ? promoCode : undefined,
                  })
                }
                className="flex-1 bg-wine text-cream font-bold text-sm rounded-xl py-3 shadow hover:bg-wined transition"
              >
                Proceed to Book ({formatPKR(breakdown.totalPrice)}) →
              </button>
              <button
                type="button"
                onClick={() =>
                  onProceedToBook(service, {
                    urgency: 'emergency',
                    scopeUnits,
                    addons,
                    promoCode: discountAmount > 0 ? promoCode : undefined,
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 bg-red-700 text-white font-bold text-xs rounded-xl px-4 py-3 hover:bg-red-800 transition"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Emergency 60m</span>
              </button>
            </div>
          </div>

          {/* Verified Customer Reviews from MongoDB */}
          <div>
            <h4 className="font-display font-bold text-base mb-2.5">
              Verified Customer Reviews ({reviews.length})
            </h4>
            {loadingReviews ? (
              <p className="text-xs text-ink/55">Loading verified customer reviews...</p>
            ) : reviews.length === 0 ? (
              <p className="text-xs text-ink/60 bg-cream/60 rounded-xl p-3">
                No completed visit reviews yet for this service. Book and complete a visit to leave the first 5-star review!
              </p>
            ) : (
              <div className="space-y-2.5">
                {reviews.slice(0, 6).map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl bg-white/75 border border-ink/10 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-ink">{rev.customerName}</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-amber-500" />
                        ))}
                      </span>
                    </div>
                    <p className="text-ink/75 leading-relaxed">{rev.comment}</p>
                    <div className="text-[10px] text-ink/45">
                      {rev.providerName ? `Specialist: ${rev.providerName} · ` : ''}
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface BookModalProps {
  service: ServiceItem;
  city: string;
  walletBalance: number;
  savedAddresses?: SavedAddress[];
  token: string;
  initialCalculator?: InitialBookingCalculator;
  onClose: () => void;
  onBooked: (booking: BookingRecord, updatedWalletBalance?: number) => void;
  onToast: (msg: string) => void;
}

export function BookModal({
  service,
  city,
  walletBalance,
  savedAddresses = [],
  token,
  initialCalculator,
  onClose,
  onBooked,
  onToast,
}: BookModalProps) {
  const today = new Date();
  const isEmergencyInit = initialCalculator?.urgency === 'emergency';
  const defaultDate = isEmergencyInit
    ? today.toISOString().split('T')[0]
    : new Date(today.getTime() + 86400000).toISOString().split('T')[0];

  const [scheduledDate, setScheduledDate] = useState(defaultDate);
  const [scheduledSlot, setScheduledSlot] = useState(isEmergencyInit ? '09:00' : '11:00');
  const [urgency, setUrgency] = useState<UrgencyLevel>(initialCalculator?.urgency || 'standard');
  const [scopeUnits, setScopeUnits] = useState<number>(initialCalculator?.scopeUnits || 1);
  const [addons, setAddons] = useState<string[]>(initialCalculator?.addons || []);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('wallet');
  const [selectedCity, setSelectedCity] = useState(
    city === 'All' ? savedAddresses[0]?.city || 'Karachi' : city
  );
  const [address, setAddress] = useState(savedAddresses[0]?.address || '');
  const [notes, setNotes] = useState('');
  const [promoInput, setPromoInput] = useState(initialCalculator?.promoCode || '');
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discountAmount: number } | null>(null);
  const [promoError, setPromoError] = useState('');
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const breakdown = calculatePriceBreakdown(
    service.basePrice,
    scopeUnits,
    addons,
    urgency,
    appliedVoucher?.discountAmount || 0
  );

  const insufficientWallet = payMethod === 'wallet' && walletBalance < breakdown.totalPrice;
  const canConfirm = address.trim().length > 4 && !insufficientWallet && !submitting;

  const validatePromoCode = async (
    codeRaw: string,
    nextUrgency: UrgencyLevel = urgency,
    nextUnits: number = scopeUnits,
    nextAddons: string[] = addons
  ) => {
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
        scopeUnits: nextUnits,
        addons: nextAddons,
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

  useEffect(() => {
    if (initialCalculator?.promoCode) {
      void validatePromoCode(
        initialCalculator.promoCode,
        initialCalculator.urgency || 'standard',
        initialCalculator.scopeUnits || 1,
        initialCalculator.addons || []
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleAddon = (id: string) => {
    const next = addons.includes(id) ? addons.filter((x) => x !== id) : [...addons, id];
    setAddons(next);
    if (appliedVoucher) {
      void validatePromoCode(appliedVoucher.code, urgency, scopeUnits, next);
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
        isEmergency: urgency === 'emergency',
        scopeUnits,
        addons,
        payMethod,
        scheduledDate,
        scheduledSlot,
        address: address.trim(),
        city: selectedCity,
        notes: notes.trim(),
        voucherCode: appliedVoucher?.code,
      });
      onToast(
        urgency === 'emergency'
          ? `EMERGENCY dispatch ${res.booking.referenceCode} created!`
          : `Booking ${res.booking.referenceCode} confirmed!`
      );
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
        className="glass-surface-strong text-ink rounded-3xl p-6 w-full max-w-lg max-h-[92vh] overflow-auto"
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

        {urgency === 'emergency' && (
          <div className="mb-3 rounded-xl bg-red-700 text-white px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              EMERGENCY 60-MIN DISPATCH ACTIVE — Saved as priority emergency request in MongoDB dispatch queue.
            </span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-1.5 mb-3">
          {(
            [
              ['standard', 'Standard', 'Base'],
              ['priority', 'Priority', '+25%'],
              ['emergency', 'Emergency 60m', '+50%'],
            ] as Array<[UrgencyLevel, string, string]>
          ).map(([val, label, tag]) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                setUrgency(val);
                if (val === 'emergency') {
                  setScheduledDate(today.toISOString().split('T')[0]);
                }
                if (appliedVoucher) {
                  void validatePromoCode(appliedVoucher.code, val, scopeUnits, addons);
                }
              }}
              className={`rounded-xl border py-2 px-2 text-center transition ${
                urgency === val
                  ? val === 'emergency'
                    ? 'bg-red-700 text-white border-red-700'
                    : 'bg-wine text-cream border-wine'
                  : 'bg-cream/60 border-ink/15 text-ink hover:border-wine'
              }`}
            >
              <div className="text-xs font-bold">{label}</div>
              <div className="text-[10px] opacity-75">{tag}</div>
            </button>
          ))}
        </div>

        {/* Scope & Add-ons Price Calculator controls inside booking */}
        <div className="rounded-2xl bg-cream/75 border border-ink/10 p-3 mb-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Scope Units / Rooms</span>
            <div className="inline-flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => {
                    setScopeUnits(u);
                    if (appliedVoucher) {
                      void validatePromoCode(appliedVoucher.code, urgency, u, addons);
                    }
                  }}
                  className={`w-7 h-7 rounded-lg font-mono text-xs font-bold border ${
                    scopeUnits === u
                      ? 'bg-wine text-cream border-wine'
                      : 'bg-white border-ink/15 text-ink'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ADDON_OPTIONS.map((a) => {
              const active = addons.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => toggleAddon(a.id)}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition ${
                    active
                      ? 'bg-wine text-cream border-wine'
                      : 'bg-white/80 border-ink/15 text-ink/75 hover:border-wine'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {a.label} (+{formatPKR(a.price)})
                </button>
              );
            })}
          </div>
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
            Wallet balance ({formatPKR(walletBalance)}) is below {formatPKR(breakdown.totalPrice)}. Top up your Wallet or select JazzCash/Easypaisa/Cash.
          </div>
        )}

        {error && (
          <div className="mb-3 rounded-xl bg-red-100 text-red-800 text-xs font-semibold px-3 py-2">
            {error}
          </div>
        )}

        {/* Itemized Price Breakdown */}
        <div className="bg-cream rounded-xl p-3.5 mb-4 text-xs space-y-1.5">
          <div className="flex justify-between text-ink/70">
            <span>Scope ({breakdown.units} {breakdown.units === 1 ? 'unit' : 'units'})</span>
            <span className="font-mono font-semibold">{formatPKR(breakdown.scopeCost)}</span>
          </div>
          {breakdown.addonsCost > 0 && (
            <div className="flex justify-between text-ink/70">
              <span>Add-ons ({addons.length})</span>
              <span className="font-mono font-semibold">+{formatPKR(breakdown.addonsCost)}</span>
            </div>
          )}
          {breakdown.urgencySurcharge > 0 && (
            <div className="flex justify-between text-wine font-semibold">
              <span>{urgency === 'emergency' ? 'Emergency 60m (+50%)' : 'Priority (+25%)'}</span>
              <span className="font-mono">+{formatPKR(breakdown.urgencySurcharge)}</span>
            </div>
          )}
          {appliedVoucher && (
            <div className="flex justify-between text-emerald-700 font-bold">
              <span>Voucher savings ({appliedVoucher.code})</span>
              <span className="font-mono">-{formatPKR(appliedVoucher.discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between items-center pt-1.5 border-t border-ink/10 text-sm">
            <span className="font-bold text-ink">Server-verified total</span>
            <b className="font-mono text-base text-wine">{formatPKR(breakdown.totalPrice)}</b>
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
            className={`flex-1 disabled:opacity-40 text-white rounded-xl py-2.5 text-sm font-bold ${
              urgency === 'emergency' ? 'bg-red-700' : 'bg-wine'
            }`}
          >
            {submitting
              ? 'Confirming...'
              : urgency === 'emergency'
                ? 'Dispatch Emergency'
                : 'Confirm booking'}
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
  { id: 'all', theme: 'default' as TradeTheme, Icon: Wrench, label: 'All Divisions', keywords: [] as string[] },
  {
    id: 'doctors',
    theme: 'doctor' as TradeTheme,
    Icon: HeartPulse,
    label: 'Doctors & Clinical',
    keywords: ['nurs', 'gp', 'doctor', 'lab', 'phlebot', 'vitals', 'physio', 'elder'],
  },
  {
    id: 'beauty',
    theme: 'beauty' as TradeTheme,
    Icon: Sparkles,
    label: 'Beautician & Facial',
    keywords: ['beaut', 'facial', 'aesthetic', 'salon', 'skin'],
  },
  {
    id: 'cleaning',
    theme: 'cleaning' as TradeTheme,
    Icon: Sparkles,
    label: 'Cleaning Brush',
    keywords: ['clean', 'sanitiz', 'pest'],
  },
  {
    id: 'plumbing',
    theme: 'plumbing' as TradeTheme,
    Icon: Droplets,
    label: 'Plumbing & RO',
    keywords: ['plumb', 'geyser', 'ro', 'water'],
  },
  {
    id: 'electrical',
    theme: 'electrical' as TradeTheme,
    Icon: Zap,
    label: 'Electrical & HVAC',
    keywords: ['electr', 'hvac', 'ac', 'appliance'],
  },
  {
    id: 'carpentry',
    theme: 'carpentry' as TradeTheme,
    Icon: Hammer,
    label: 'Carpentry & Painting',
    keywords: ['carpent', 'lock', 'paint'],
  },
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
  const [activeFilterId, setActiveFilterId] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [detailService, setDetailService] = useState<ServiceItem | null>(null);
  const [bookingState, setBookingState] = useState<{
    service: ServiceItem;
    calc?: InitialBookingCalculator;
  } | null>(null);

  const activeFilterObj = TRADE_FILTERS.find((t) => t.id === activeFilterId) || TRADE_FILTERS[0];
  const tradeKeywords = activeFilterObj.keywords;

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
    setActiveFilterId('all');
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

  const handlePickTrade = (filterItem: (typeof TRADE_FILTERS)[number]) => {
    setActiveFilterId(filterItem.id);
    setSelectedCategory('All');
    onSelectTradeTheme?.(filterItem.theme);
  };

  const matchingProviders = providers.filter((p) => city === 'All' || p.city === city);

  const openBookModal = (service: ServiceItem, calc?: InitialBookingCalculator) => {
    if (!user || !token) {
      onRequireAuth();
      return;
    }
    if (user.role !== 'customer') {
      onToast('Switch to or register a Customer account to place service bookings.');
      return;
    }
    setDetailService(null);
    setBookingState({ service, calc });
  };

  const emergencyCandidate =
    filteredServices[0] || services[0];

  return (
    <div>
      {/* Wine Hero Banner inside Services / Customer Workspace */}
      <div className="rounded-3xl bg-gradient-to-r from-wine/95 via-wined/95 to-ink/95 backdrop-blur-xl border border-white/15 text-cream p-6 md:p-8 mb-5 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-extrabold text-2xl md:text-3xl">
              {user ? `Salaam, ${user.name.split(' ')[0]}` : 'Find trusted home & health help'}
            </h2>
            <p className="text-cream/75 text-sm mt-1">
              Interactive Price Calculator, 60-min Emergency Dispatch, ID-verified trades &amp; PIN protection.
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
            placeholder="Search plumber, clinical nurse, AC inverter, painting, facial..."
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

      {/* Prominent Emergency Service Banner */}
      {emergencyCandidate && (
        <div className="rounded-2xl glass-dark border border-gold/40 p-4 mb-6 flex flex-wrap items-center justify-between gap-3 text-cream">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-wine border border-gold/40 text-cream grid place-items-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-gold" />
            </span>
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-gold">
                <span className="w-2 h-2 rounded-full bg-[#FF4D6D] emergency-beacon" />
                <span>Urgent Breakdown? Emergency 60-Min Dispatch</span>
              </div>
              <p className="text-xs text-cream/75 mt-0.5">
                Prioritizes burst pipes, short circuits, gas leaks, and urgent medical visits directly in the dispatch queue (+50% emergency fee).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openBookModal(emergencyCandidate, { urgency: 'emergency' })}
            className="inline-flex items-center gap-1.5 bg-wine hover:bg-wined border border-gold/40 text-cream text-xs font-bold rounded-full px-5 py-2.5 shadow-lg shrink-0 transition"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-gold" />
            <span>Request Emergency Service</span>
          </button>
        </div>
      )}

      {/* Category Pills & Live Trade Header Animation Switcher */}
      <div className="space-y-3 mb-6">
        <div className="flex flex-wrap gap-2">
          {(['All', 'Home Care', 'Clinical Health', 'Sanitization'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handlePickCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-bold transition ${
                selectedCategory === cat && activeFilterId === 'all'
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
            Specialties &amp; Live Header Physics:
          </span>
          {TRADE_FILTERS.map((tr) => {
            const Icon = tr.Icon;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => handlePickTrade(tr)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                  activeFilterId === tr.id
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
      {(activeFilterId === 'cleaning' ||
        selectedCategory === 'Sanitization' ||
        (selectedCategory === 'All' && activeFilterId === 'all')) && <InteractiveCleanWidget />}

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
            <div
              className="relative h-44 bg-ink cursor-pointer group"
              onClick={() => setDetailService(svc)}
            >
              <img
                src={getServiceImage(svc.title, svc.category, svc.imageUrl)}
                alt={svc.title}
                className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition duration-500"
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

              <div className="pt-4 mt-4 border-t border-ink/10 space-y-2.5">
                <div className="flex items-center justify-between">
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
                    onClick={() => openBookModal(svc)}
                    className="bg-wine text-cream text-xs font-bold px-4 py-2 rounded-full hover:bg-wined transition"
                  >
                    {svc.category === 'Clinical Health' ? 'Book visit' : 'Book now'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailService(svc)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 glass-pill-light text-ink text-xs font-bold py-1.5 rounded-full hover:border-wine transition"
                  >
                    <Calculator className="w-3.5 h-3.5 text-wine" />
                    <span>Price Calculator &amp; Reviews</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openBookModal(svc, { urgency: 'emergency' })}
                    className="inline-flex items-center gap-1 bg-gradient-to-r from-[#2A0710] to-[#5E0B1E] text-cream border border-gold/40 text-[11px] font-bold px-2.5 py-1.5 rounded-full hover:brightness-110 transition"
                    title="Emergency 60m Dispatch"
                  >
                    <AlertTriangle className="w-3 h-3 text-gold" />
                    <span>60m</span>
                  </button>
                </div>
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

      {detailService && (
        <ServiceDetailModal
          service={detailService}
          token={token}
          onClose={() => setDetailService(null)}
          onProceedToBook={(svc, calc) => openBookModal(svc, calc)}
        />
      )}

      {bookingState && token && (
        <BookModal
          service={bookingState.service}
          city={city}
          walletBalance={walletBalance}
          savedAddresses={user?.savedAddresses}
          token={token}
          initialCalculator={bookingState.calc}
          onClose={() => setBookingState(null)}
          onBooked={(booking, newBal) => {
            setBookingState(null);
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
  const [specFilter, setSpecFilter] = useState<'all' | 'doctors' | 'beauty' | 'physio' | 'plumb' | 'elec' | 'clean' | 'carp'>('all');

  const fieldTabs = [
    { id: 'all', label: 'All Specialists', match: () => true },
    {
      id: 'doctors',
      label: 'Doctors & Nurses',
      match: (t: string) => /doctor|gp|physician|nurs|rn|lab|phlebot|vitals|medical/.test(t),
    },
    {
      id: 'beauty',
      label: 'Beauticians & Aesthetics',
      match: (t: string) => /beaut|facial|aesthetic|salon|skin/.test(t),
    },
    {
      id: 'physio',
      label: 'Physio & Elder Care',
      match: (t: string) => /physio|elder|rehab/.test(t),
    },
    {
      id: 'plumb',
      label: 'Plumbers & RO',
      match: (t: string) => /plumb|geyser|ro|water/.test(t),
    },
    {
      id: 'elec',
      label: 'Electricians & HVAC',
      match: (t: string) => /electr|hvac|ac|appliance/.test(t),
    },
    {
      id: 'carp',
      label: 'Carpenters & Painters',
      match: (t: string) => /carpent|paint|lock|wood/.test(t),
    },
    {
      id: 'clean',
      label: 'Sanitization & Pest',
      match: (t: string) => /clean|sanitiz|pest|steam/.test(t),
    },
  ] as const;

  const activeField = fieldTabs.find((f) => f.id === specFilter) || fieldTabs[0];
  const filtered = providers.filter(
    (p) => (city === 'All' || p.city === city) && activeField.match(p.specialty.toLowerCase())
  );
  const filteredServices = services.filter((s) =>
    activeField.match((s.title + ' ' + s.summary + ' ' + s.category).toLowerCase())
  );

  return (
    <div>
      <PageHero
        title="Providers"
        sub="Every doctor, nurse, lab technician, beautician, electrician, plumber, and sanitization specialist is CNIC-checked & approved by admins before dispatch."
        img={SAHULAT_IMAGES.specialistBanner}
        theme="carpentry"
        gallery={[
          { src: SAHULAT_IMAGES.doctorVitals, label: 'PMDC Doctors', role: 'Clinic & Vitals' },
          { src: SAHULAT_IMAGES.beautyBridal, label: 'Beauticians', role: 'Bridal & Facial' },
          { src: SAHULAT_IMAGES.plumbingGeyser, label: 'Plumbers & RO', role: 'Geyser & Pipe' },
          { src: SAHULAT_IMAGES.electricalSolar, label: 'Solar & HVAC', role: 'UPS & Wiring' },
        ]}
      />

      <main className="max-w-6xl mx-auto px-5 py-12">
        <div className="flex gap-2 mb-4 flex-wrap items-center justify-between">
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

        <div className="flex flex-wrap gap-1.5 mb-8">
          {fieldTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSpecFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                specFilter === tab.id
                  ? 'bg-ink text-cream shadow'
                  : 'glass-pill-light text-ink/75 hover:border-wine'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filtered.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((p) => (
              <article key={p.id} className="tilt rv rounded-3xl glass-surface overflow-hidden">
                <div className="relative h-52 bg-ink">
                  <img
                    alt={p.name}
                    src={getServiceImage(p.specialty, 'Home Care')}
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
                {specFilter === 'all'
                  ? 'Approved specialists appear here automatically'
                  : `No verified ${activeField.label} currently listed in ${city === 'All' ? 'selected cities' : city}`}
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
              <h3 className="font-display font-bold text-xl mb-4">
                {specFilter === 'all' ? 'All Verified Divisions Ready to Book' : `${activeField.label} Services`}
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {(filteredServices.length ? filteredServices : services).map((svc) => (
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
        'Interactive Price Calculator before booking',
        'Sahulat Wallet, JazzCash, Easypaisa or Cash',
        'Reschedule or cancel free before travel',
        'Permanent Service Passport & 30-day warranty',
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
        'Emergency & open dispatch priority queue',
        'Net earnings & payout breakdown',
      ],
    ],
  ];

  return (
    <div>
      <PageHero
        title="Pricing"
        sub="Simple, honest fees. You always see the exact PKR breakdown before confirming."
        img={SAHULAT_IMAGES.glassBanner}
        theme="default"
        gallery={[
          { src: SAHULAT_IMAGES.plumb, label: 'Home Care' },
          { src: SAHULAT_IMAGES.clean, label: 'Sanitization' },
          { src: SAHULAT_IMAGES.doc, label: 'Clinical' },
          { src: SAHULAT_IMAGES.facial, label: 'Beautician' },
        ]}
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
    ['Trust first', 'No technician, beautician, or clinician accesses dispatch queues without admin CNIC verification.'],
    ['Fair for providers', 'Clear 10% platform fee, instant payout ledgers, and direct customer ratings.'],
    ['Health & Aesthetics', 'Licensed doctors, nurses, physiotherapists, and certified beauticians booked as easily as a plumber.'],
    ['Built for Pakistan', 'PKR pricing, Sahulat Wallet, JazzCash, Easypaisa, cash, and zero-WebSocket Vercel reliability.'],
  ];

  return (
    <div>
      <PageHero
        title="About"
        sub="We are building the everyday home, beauty, and healthcare platform Pakistan deserves."
        img={SAHULAT_IMAGES.careHero}
        theme="default"
        gallery={[
          { src: SAHULAT_IMAGES.teamHero, label: 'Dispatch Crew', role: '24/7 Fleet' },
          { src: SAHULAT_IMAGES.family, label: 'Families Served', role: 'Home Safe' },
          { src: SAHULAT_IMAGES.doctorVitals, label: 'Doctors & RN', role: 'Clinical Care' },
          { src: SAHULAT_IMAGES.beautyBridal, label: 'Beauticians', role: 'Home Salon' },
        ]}
      />
      <main className="max-w-6xl mx-auto px-5 py-16 space-y-14">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div className="rv">
            <h2 className="font-display font-extrabold text-4xl md:text-5xl leading-tight">
              One app. Every everyday need.
            </h2>
            <p className="mt-4 text-ink/70 leading-relaxed">
              Finding a reliable electrician, hospital-grade steam sanitizer, certified female beautician, or a licensed clinical doctor still means endless unverified phone calls. Sahulat unifies verified professionals, Wallet auto-refunds, 4-digit completion PINs, Service Passports, and live polling in one cohesive workspace.
            </p>
          </div>
          <div className="relative h-80 rv">
            <img
              alt="Electrical specialist"
              src={SAHULAT_IMAGES.elec}
              className="absolute left-0 top-0 w-3/5 h-56 object-cover rounded-3xl shadow-lg"
            />
            <img
              alt="Beautician & Aesthetic Care"
              src={SAHULAT_IMAGES.facial}
              className="absolute right-0 bottom-0 w-3/5 h-56 object-cover rounded-3xl border-4 border-cream shadow-xl"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          {values.map(([t, d]) => (
            <div key={t} className="tilt rv glass-surface rounded-3xl p-7">
              <h3 className="font-display font-bold text-2xl text-wine">{t}</h3>
              <p className="text-ink/65 mt-1 text-sm leading-relaxed">{d}</p>
            </div>
          ))}
        </div>

        <div>
          <h3 className="font-display font-extrabold text-2xl md:text-3xl mb-4">
            Complete 27-Photo Sahulat Uniformed Fleet
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {SAHULAT_GALLERY_CATALOG.map((item) => (
              <div
                key={item.id}
                className="tilt relative h-36 rounded-2xl overflow-hidden bg-ink border border-ink/10 shadow"
              >
                <img
                  src={item.src}
                  alt={item.label}
                  className="w-full h-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent" />
                <div className="absolute bottom-2 left-2.5 right-2">
                  <div className="text-xs font-bold text-cream truncate">{item.label}</div>
                  <div className="text-[10px] text-gold truncate">{item.role}</div>
                </div>
              </div>
            ))}
          </div>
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
    ['How do I calculate prices before booking?', 'Click "Price Calculator & Reviews" on any service card to adjust scope units, dispatch speed, add-ons, and vouchers before checkout.'],
    ['How do I reschedule or cancel a booking?', 'Go to My Bookings while your request is Pending or Confirmed to choose a new date/slot or cancel with automatic Wallet refund.'],
    ['What is Sahulat Service Passport?', 'After a completed booking, Sahulat automatically logs your visit summary, provider, final price, optional photos, and relevant maintenance reminders.'],
  ];

  const inp = 'w-full border border-ink/15 rounded-xl px-4 py-3 mb-3 bg-white/75 backdrop-blur-md text-sm focus:outline-none focus:border-wine';

  return (
    <div>
      <PageHero
        title="Help"
        sub="Questions, feedback, or a question about a live booking? Reach our support desk or ask Sahulat AI."
        img={SAHULAT_IMAGES.family}
        theme="default"
        gallery={[
          { src: SAHULAT_IMAGES.family, label: 'Family Support' },
          { src: SAHULAT_IMAGES.teamHero, label: 'Dispatch Team' },
          { src: SAHULAT_IMAGES.doc, label: 'Medical Desk' },
        ]}
      />
      <main className="max-w-6xl mx-auto px-5 py-14 grid md:grid-cols-2 gap-10">
        <div className="rv glass-surface rounded-3xl p-6 md:p-8">
          <h2 className="font-display font-extrabold text-3xl mb-4">Contact support</h2>
          {submitted ? (
            <div className="glass-surface-strong rounded-2xl p-6 font-bold text-wine">
              Thank you, {name || 'friend'}! Our Karachi &amp; Lahore dispatch desk will respond within 24 hours.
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
