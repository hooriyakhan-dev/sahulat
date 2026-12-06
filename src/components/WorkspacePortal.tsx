import { useState, type ReactNode } from 'react';
import {
  Bell,
  CheckCircle2,
  DollarSign,
  FileText,
  Landmark,
  MapPin,
  Percent,
  Printer,
  ReceiptText,
  ShieldCheck,
  Tag,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  AdminOverviewData,
  BookingRecord,
  BookingStatus,
  NotificationItem,
  PublicProvider,
  PublicUser,
  ServiceItem,
  WalletTransaction,
} from '../types/sahulat';
import { AdminConsole } from './AdminConsole';
import { ServicesDirectory } from './PublicPages';
import { formatPKR, SAHULAT_LOGO_PATH } from './SahulatDefs';
import type { TradeTheme } from './TradeAnimations';

interface WorkspacePortalProps {
  user: PublicUser;
  token: string;
  pg: string;
  setPg: (pg: string) => void;
  city: string;
  setCity: (city: string) => void;
  services: ServiceItem[];
  providers: PublicProvider[];
  bookings: BookingRecord[];
  walletData: { balance: number; transactions: WalletTransaction[] };
  notifications: NotificationItem[];
  adminData: AdminOverviewData | null;
  pendingApproval: boolean;
  onRefreshAll: () => Promise<void>;
  onUpdateUser: (user: PublicUser) => void;
  onUpdateWallet: (balance: number, transactions?: WalletTransaction[]) => void;
  onSelectTradeTheme?: (theme: TradeTheme) => void;
  onToast: (msg: string) => void;
}

const STAGE_ORDER: BookingStatus[] = ['pending', 'confirmed', 'en_route', 'in_progress', 'completed'];

const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Requested',
  confirmed: 'Accepted',
  en_route: 'On the way',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const BADGE_CLASSES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-sky-100 text-sky-900',
  en_route: 'bg-indigo-100 text-indigo-900',
  in_progress: 'bg-wine/15 text-wine',
  completed: 'bg-emerald-100 text-emerald-900',
  cancelled: 'bg-ink/10 text-ink/70',
  approved: 'bg-emerald-100 text-emerald-900',
  suspended: 'bg-red-100 text-red-900',
};

function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`glass-surface rounded-3xl p-5 tilt ${className}`}>{children}</div>
  );
}

function Badge({ status, children }: { status: string; children: ReactNode }) {
  return (
    <span
      className={`inline-block text-xs px-2.5 py-0.5 rounded-full font-bold capitalize ${
        BADGE_CLASSES[status] || 'bg-cream text-ink'
      }`}
    >
      {children}
    </span>
  );
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string | number }) {
  return (
    <Card>
      <div className="w-10 h-10 rounded-xl bg-wine/10 text-wine grid place-items-center">
        {icon}
      </div>
      <div className="font-display font-extrabold text-2xl text-ink mt-2">{value}</div>
      <div className="text-xs font-semibold text-ink/55 mt-0.5">{label}</div>
    </Card>
  );
}

function BookingStages({ status }: { status: BookingStatus }) {
  if (status === 'cancelled') return null;
  const currentIdx = STAGE_ORDER.indexOf(status);

  return (
    <div className="flex items-center mt-4 overflow-x-auto pb-1">
      {STAGE_ORDER.map((step, idx) => (
        <div key={step} className={`flex items-center ${idx < STAGE_ORDER.length - 1 ? 'flex-1' : ''}`}>
          <div
            className={`w-6 h-6 rounded-full text-[11px] font-bold grid place-items-center shrink-0 ${
              idx <= currentIdx ? 'bg-wine text-cream' : 'bg-cream text-ink/45 border border-ink/15'
            }`}
          >
            {idx < currentIdx ? '✓' : idx + 1}
          </div>
          <span className="text-[11px] mx-1.5 whitespace-nowrap text-ink/70 font-medium">
            {STATUS_LABELS[step]}
          </span>
          {idx < STAGE_ORDER.length - 1 && (
            <div className={`h-0.5 flex-1 min-w-3 ${idx < currentIdx ? 'bg-wine' : 'bg-ink/15'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

const PROVIDER_CHECKLIST_ITEMS = [
  'Customer ID & 4-digit PIN verified',
  'Safety diagnostic & workmanship tested',
  'Work zone left clean & care notes shared',
];

export function WorkspacePortal({
  user,
  token,
  pg,
  setPg,
  city,
  setCity,
  services,
  providers,
  bookings,
  walletData,
  notifications,
  adminData,
  pendingApproval,
  onRefreshAll,
  onUpdateUser,
  onUpdateWallet,
  onSelectTradeTheme,
  onToast,
}: WorkspacePortalProps) {
  const [bookingFilter, setBookingFilter] = useState<'all' | 'active' | 'past'>('all');
  const [topupAmount, setTopupAmount] = useState(2000);
  const [topupMethod, setTopupMethod] = useState('JazzCash');
  const [busyId, setBusyId] = useState('');
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [checklists, setChecklists] = useState<Record<string, string[]>>({});
  const [receiptBooking, setReceiptBooking] = useState<BookingRecord | null>(null);

  // Profile, Address Vault & Password state
  const [profForm, setProfForm] = useState({
    name: user.name,
    phone: user.phone,
    city: user.city || 'Karachi',
    address: user.address || '',
    emergencyContact: user.emergencyContact || '',
  });
  const [newAddrLabel, setNewAddrLabel] = useState('Home');
  const [newAddrCity, setNewAddrCity] = useState(user.city || 'Karachi');
  const [newAddrText, setNewAddrText] = useState('');
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwError, setPwError] = useState('');

  // Provider CNIC edit
  const [cnicInput, setCnicInput] = useState(user.cnic || '');

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } catch (err) {
      onToast((err as Error).message || 'Action failed.');
    } finally {
      setBusyId('');
    }
  };

  // ---- Shared: Notifications ----
  if (pg === 'notifs') {
    return (
      <div className="max-w-2xl">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-display font-extrabold text-2xl">Notifications</h2>
          <button
            type="button"
            onClick={() =>
              runAction('read_notifs', async () => {
                await api.markNotificationsRead(token);
                await onRefreshAll();
                onToast('All notifications marked read');
              })
            }
            className="text-sm text-wine font-bold hover:underline"
          >
            Mark all read
          </button>
        </div>
        <div className="grid gap-2.5">
          {notifications.map((n) => (
            <Card key={n.id} className={!n.read ? 'border-wine/40 bg-white' : ''}>
              <div className="flex gap-2.5 text-sm">
                {!n.read && <span className="w-2 h-2 mt-1.5 rounded-full bg-wine shrink-0" />}
                <div>
                  <div className="font-medium text-ink">{n.message}</div>
                  <div className="text-xs text-ink/45 mt-1">
                    {new Date(n.createdAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              </div>
            </Card>
          ))}
          {notifications.length === 0 && <p className="text-sm text-ink/55">You are all caught up.</p>}
        </div>
      </div>
    );
  }

  // ---- Shared: Profile & Change Password ----
  if (pg === 'prof') {
    const inp = 'mt-1 w-full border border-ink/15 rounded-xl px-3.5 py-2.5 bg-white text-sm font-normal';
    return (
      <div className="max-w-xl space-y-5">
        <Card>
          <h2 className="font-display font-extrabold text-2xl mb-4">My profile</h2>
          <label className="block text-xs font-bold mb-3">
            Full name
            <input
              className={inp}
              value={profForm.name}
              onChange={(e) => setProfForm({ ...profForm, name: e.target.value })}
            />
          </label>
          <label className="block text-xs font-bold mb-3">
            Phone
            <input
              className={inp}
              value={profForm.phone}
              onChange={(e) => setProfForm({ ...profForm, phone: e.target.value })}
            />
          </label>
          <label className="block text-xs font-bold mb-3">
            City
            <select
              className={inp}
              value={profForm.city}
              onChange={(e) => setProfForm({ ...profForm, city: e.target.value })}
            >
              {['Karachi', 'Lahore', 'Islamabad'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-bold mb-3">
            Default street address
            <input
              className={inp}
              value={profForm.address}
              placeholder="House #, block/sector, landmark"
              onChange={(e) => setProfForm({ ...profForm, address: e.target.value })}
            />
          </label>
          <label className="block text-xs font-bold mb-4">
            Emergency contact (name & phone)
            <input
              className={inp}
              value={profForm.emergencyContact}
              placeholder="e.g. Ayesha Khan · +92 300 0000000"
              onChange={(e) => setProfForm({ ...profForm, emergencyContact: e.target.value })}
            />
          </label>
          <button
            type="button"
            disabled={busyId === 'save_prof'}
            onClick={() =>
              runAction('save_prof', async () => {
                const res = await api.updateProfile(token, profForm);
                onUpdateUser(res.user);
                onToast('Profile changes saved');
              })
            }
            className="bg-wine text-cream font-bold rounded-xl px-5 py-2.5 text-sm"
          >
            {busyId === 'save_prof' ? 'Saving...' : 'Save changes'}
          </button>
        </Card>

        {/* Saved Address Vault */}
        <Card>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-display font-bold text-lg">Saved Address Vault</h3>
              <p className="text-xs text-ink/60">1-click autofill during service checkout</p>
            </div>
            <span className="text-[11px] font-mono font-bold text-wine bg-wine/10 px-2.5 py-1 rounded-full">
              {(user.savedAddresses || []).length}/6 saved
            </span>
          </div>

          <div className="grid sm:grid-cols-3 gap-2 mb-2.5">
            <input
              value={newAddrLabel}
              onChange={(e) => setNewAddrLabel(e.target.value)}
              placeholder="Label (Home / Office)"
              className="border border-ink/15 rounded-xl px-3 py-2 bg-white text-sm"
              aria-label="Address label"
            />
            <select
              value={newAddrCity}
              onChange={(e) => setNewAddrCity(e.target.value)}
              className="border border-ink/15 rounded-xl px-3 py-2 bg-white text-sm"
              aria-label="Saved address city"
            >
              {['Karachi', 'Lahore', 'Islamabad'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={newAddrText.trim().length < 5 || busyId === 'add_addr'}
              onClick={() =>
                runAction('add_addr', async () => {
                  const res = await api.addSavedAddress(token, {
                    label: newAddrLabel.trim() || 'Home',
                    city: newAddrCity,
                    address: newAddrText.trim(),
                  });
                  if (res.user) onUpdateUser(res.user);
                  setNewAddrText('');
                  onToast('Address added to Vault');
                })
              }
              className="bg-wine disabled:opacity-40 text-cream font-bold rounded-xl px-4 py-2 text-xs"
            >
              + Save address
            </button>
          </div>
          <input
            value={newAddrText}
            onChange={(e) => setNewAddrText(e.target.value)}
            placeholder="Full street address, sector/phase & landmark"
            className="w-full border border-ink/15 rounded-xl px-3.5 py-2 bg-white text-sm mb-3"
            aria-label="Full saved street address"
          />

          <div className="divide-y divide-ink/10">
            {(user.savedAddresses || []).map((addr) => (
              <div key={addr.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-bold text-ink inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-wine" />
                    <span>{addr.label}</span>
                    <span className="text-xs font-normal text-ink/55">({addr.city})</span>
                  </div>
                  <div className="text-xs text-ink/65 truncate">{addr.address}</div>
                </div>
                <button
                  type="button"
                  disabled={busyId === addr.id}
                  onClick={() =>
                    runAction(addr.id, async () => {
                      const res = await api.removeSavedAddress(token, addr.id);
                      if (res.user) onUpdateUser(res.user);
                      onToast('Address removed');
                    })
                  }
                  className="text-xs font-bold text-red-700 hover:underline shrink-0"
                >
                  Remove
                </button>
              </div>
            ))}
            {(user.savedAddresses || []).length === 0 && (
              <p className="text-xs text-ink/50 py-2">No saved addresses yet. Add Home, Parents, or Office above.</p>
            )}
          </div>
        </Card>

        <Card>
          <h3 className="font-display font-bold text-lg mb-3">Change password</h3>
          <label className="block text-xs font-bold mb-2.5">
            Current password
            <input
              type="password"
              className={inp}
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            />
          </label>
          <label className="block text-xs font-bold mb-2.5">
            New password (8+ chars)
            <input
              type="password"
              className={inp}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            />
          </label>
          <label className="block text-xs font-bold mb-3">
            Confirm new password
            <input
              type="password"
              className={inp}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
            />
          </label>
          {pwError && <p className="text-xs font-semibold text-red-700 mb-2">{pwError}</p>}
          <button
            type="button"
            onClick={() => {
              if (!pwForm.currentPassword) {
                setPwError('Enter your current password');
                return;
              }
              if (pwForm.newPassword.length < 8) {
                setPwError('New password must be at least 8 characters');
                return;
              }
              if (pwForm.newPassword !== pwForm.confirmPassword) {
                setPwError('Passwords do not match');
                return;
              }
              setPwError('');
              runAction('change_pw', async () => {
                await api.changePassword(token, {
                  currentPassword: pwForm.currentPassword,
                  newPassword: pwForm.newPassword,
                });
                setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                onToast('Password updated securely');
              });
            }}
            className="bg-ink text-cream font-bold rounded-xl px-5 py-2.5 text-sm"
          >
            Update password
          </button>
        </Card>
      </div>
    );
  }

  // =====================================================
  // CUSTOMER PORTAL
  // =====================================================
  if (user.role === 'customer') {
    if (pg === 'home') {
      return (
        <ServicesDirectory
          services={services}
          providers={providers}
          user={user}
          token={token}
          city={city}
          setCity={setCity}
          walletBalance={walletData.balance}
          onRequireAuth={() => {}}
          onGoWallet={() => setPg('wallet')}
          onSelectTradeTheme={onSelectTradeTheme}
          onBookingCreated={async (_b, newBal) => {
            if (typeof newBal === 'number') {
              onUpdateWallet(newBal);
            }
            await onRefreshAll();
            setPg('bookings');
          }}
          onToast={onToast}
        />
      );
    }

    if (pg === 'wallet') {
      return (
        <div className="grid md:grid-cols-3 gap-5">
          <div className="md:col-span-1 space-y-4">
            <div className="rounded-3xl bg-gradient-to-br from-wine via-wined to-ink text-cream p-6 shadow-xl">
              <div className="text-xs uppercase tracking-widest text-cream/70 font-bold">
                Available balance
              </div>
              <div className="font-display font-extrabold text-4xl mt-2">
                {formatPKR(walletData.balance)}
              </div>
              <p className="text-xs text-cream/65 mt-2">
                Instant 1-tap booking payments · Auto-refunded on pre-visit cancellations.
              </p>
            </div>

            <Card>
              <h3 className="font-display font-bold text-lg mb-3">Add money</h3>
              <input
                type="number"
                min={100}
                max={500000}
                value={topupAmount}
                onChange={(e) => setTopupAmount(Number(e.target.value))}
                className="w-full border border-ink/15 bg-white rounded-xl px-3.5 py-2.5 text-sm font-mono mb-2"
                aria-label="Top-up amount"
              />
              <div className="flex gap-1.5 mb-3 flex-wrap">
                {[500, 1000, 2500, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTopupAmount(amt)}
                    className="text-xs font-bold border border-ink/15 rounded-full px-3 py-1 hover:border-wine"
                  >
                    +{formatPKR(amt)}
                  </button>
                ))}
              </div>
              <select
                value={topupMethod}
                onChange={(e) => setTopupMethod(e.target.value)}
                className="w-full border border-ink/15 bg-white rounded-xl px-3.5 py-2.5 text-sm mb-3"
                aria-label="Payment method"
              >
                {['JazzCash', 'Easypaisa', 'Debit Card', 'Bank Transfer'].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={topupAmount < 100 || busyId === 'topup'}
                onClick={() =>
                  runAction('topup', async () => {
                    const res = await api.topupWallet(token, {
                      amount: topupAmount,
                      method: topupMethod,
                    });
                    onUpdateWallet(res.balance, res.transactions);
                    await onRefreshAll();
                    onToast(`${formatPKR(topupAmount)} added to Sahulat Wallet`);
                  })
                }
                className="w-full bg-wine disabled:opacity-40 text-cream font-bold rounded-xl py-3 text-sm"
              >
                {busyId === 'topup' ? 'Processing...' : 'Top up Wallet'}
              </button>
            </Card>
          </div>

          <Card className="md:col-span-2">
            <h3 className="font-display font-bold text-xl mb-3">Transactions ledger</h3>
            {walletData.transactions.length === 0 ? (
              <p className="text-sm text-ink/55 py-6">No wallet transactions yet. Top up to get started.</p>
            ) : (
              <div className="divide-y divide-ink/10">
                {walletData.transactions.map((tx) => (
                  <div key={tx.id} className="flex justify-between items-center py-3 text-sm">
                    <div>
                      <div className="font-semibold text-ink">{tx.title}</div>
                      <div className="text-xs text-ink/45">
                        {tx.method} · {new Date(tx.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <b className={`font-mono ${tx.amount > 0 ? 'text-emerald-700' : 'text-wine'}`}>
                      {tx.amount > 0 ? '+' : ''}
                      {formatPKR(tx.amount)}
                    </b>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      );
    }

    // Customer: My Bookings
    const filteredBookings = bookings.filter((b) => {
      const isPast = b.status === 'completed' || b.status === 'cancelled';
      if (bookingFilter === 'active') return !isPast;
      if (bookingFilter === 'past') return isPast;
      return true;
    });

    return (
      <div>
        <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
          <div className="flex gap-2">
            {(['all', 'active', 'past'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setBookingFilter(k)}
                className={`px-4 py-1.5 rounded-full text-sm font-bold capitalize transition ${
                  bookingFilter === k
                    ? 'bg-ink text-cream'
                    : 'bg-paper border border-ink/15 text-ink hover:border-wine'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPg('home')}
            className="bg-wine text-cream text-sm font-bold rounded-full px-5 py-2"
          >
            + Book new service
          </button>
        </div>

        <div className="grid gap-4">
          {filteredBookings.map((b) => (
            <Card key={b.id}>
              <div className="flex justify-between gap-3 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-wine bg-wine/10 px-2.5 py-0.5 rounded-full">
                      {b.referenceCode}
                    </span>
                    <span className="font-display font-bold text-lg">{b.serviceTitle}</span>
                  </div>
                  <div className="text-xs text-ink/60 mt-1">
                    {b.providerName ? `Specialist: ${b.providerName}` : 'Awaiting specialist match'} ·{' '}
                    {b.scheduledDate} at {b.scheduledSlot}
                  </div>
                  <div className="text-xs text-ink/65 mt-1 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-wine shrink-0" />
                    <span>{b.address}, {b.city}</span>
                  </div>
                  {b.voucherCode && (b.discountAmount || 0) > 0 && (
                    <div className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      <Tag className="w-3 h-3" />
                      <span>{b.voucherCode} saved {formatPKR(b.discountAmount || 0)}</span>
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <Badge status={b.status}>{STATUS_LABELS[b.status]}</Badge>
                  <div className="font-mono font-bold text-lg text-ink mt-1">
                    {formatPKR(b.totalPrice)}
                  </div>
                  <div className="text-[11px] text-ink/50 uppercase font-semibold">{b.payMethod}</div>
                </div>
              </div>

              <BookingStages status={b.status} />

              <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-ink/10">
                <div className="flex items-center gap-3 flex-wrap">
                  {b.verificationPin && b.status !== 'completed' && b.status !== 'cancelled' && (
                    <div className="bg-cream border border-wine/20 rounded-xl px-3 py-1.5 text-xs">
                      <span className="text-ink/60 mr-1.5">Completion PIN:</span>
                      <b className="font-mono text-sm tracking-widest text-wine">{b.verificationPin}</b>
                    </div>
                  )}

                  {(b.status === 'pending' || b.status === 'confirmed') && (
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() =>
                        runAction(b.id, async () => {
                          const res = await api.updateBookingStatus(token, b.id, {
                            status: 'cancelled',
                          });
                          if (typeof res.walletBalance === 'number') {
                            onUpdateWallet(res.walletBalance);
                          }
                          await onRefreshAll();
                          onToast(
                            b.payMethod === 'wallet'
                              ? 'Booking cancelled and Wallet refunded'
                              : 'Booking cancelled'
                          );
                        })
                      }
                      className="text-xs font-bold border border-red-300 text-red-700 rounded-xl px-3 py-1.5 hover:bg-red-50"
                    >
                      Cancel booking
                    </button>
                  )}
                </div>

                {b.status === 'completed' && (
                  <div className="flex items-center gap-3 flex-wrap text-sm">
                    <button
                      type="button"
                      onClick={() => setReceiptBooking(b)}
                      className="inline-flex items-center gap-1.5 bg-cream border border-wine/30 text-wine text-xs font-bold px-3.5 py-1.5 rounded-full hover:bg-wine hover:text-cream transition"
                    >
                      <ReceiptText className="w-3.5 h-3.5" />
                      <span>30-Day Warranty Receipt</span>
                    </button>

                    {b.rating ? (
                      <span className="font-bold text-wine">Rated ★ {b.rating}/5</span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-semibold text-ink/70">
                        Rate visit:
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() =>
                              runAction(b.id, async () => {
                                await api.reviewBooking(token, b.id, {
                                  rating: star,
                                  comment: 'Verified Sahulat visit rating',
                                });
                                await onRefreshAll();
                                onToast('Thank you for rating your specialist!');
                              })
                            }
                            className="text-amber-500 text-lg hover:scale-125 transition"
                            aria-label={`Rate ${star} stars`}
                          >
                            ★
                          </button>
                        ))}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </Card>
          ))}

          {filteredBookings.length === 0 && (
            <Card>
              <p className="text-sm text-ink/60 py-6 text-center">
                No bookings here yet. Visit Find Services to schedule a visit.
              </p>
            </Card>
          )}
        </div>

        {/* Printable 30-Day Warranty & Clinical Service Receipt Modal */}
        {receiptBooking && (
          <div
            className="fixed inset-0 bg-ink/65 backdrop-blur-md z-50 grid place-items-center p-4"
            onClick={() => setReceiptBooking(null)}
          >
            <div
              className="ticket w-full max-w-md p-6 shadow-2xl text-ink"
              style={{ '--cut': '72%' } as Record<string, string>}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-dashed border-ink/20">
                <div className="flex items-center gap-2.5">
                  <img
                    src={SAHULAT_LOGO_PATH}
                    alt="Sahulat"
                    className="h-9 w-auto object-contain rounded-lg border border-ink/10 bg-white px-1.5 py-0.5"
                  />
                  <div>
                    <div className="text-[10px] font-bold tracking-widest uppercase text-wine">
                      30-Day Warranty Certificate
                    </div>
                    <div className="font-mono text-xs font-bold text-ink">
                      {receiptBooking.referenceCode}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptBooking(null)}
                  className="no-print w-8 h-8 rounded-full border border-ink/15 grid place-items-center text-xs"
                  aria-label="Close receipt"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="py-4 space-y-2 text-xs border-b border-dashed border-ink/20">
                <div className="flex justify-between">
                  <span className="text-ink/55">Service</span>
                  <b className="text-right">{receiptBooking.serviceTitle}</b>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/55">Division</span>
                  <span className="font-semibold">{receiptBooking.serviceCategory}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/55">Customer</span>
                  <span className="font-semibold">{receiptBooking.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/55">Verified Specialist</span>
                  <span className="font-semibold text-wine">
                    {receiptBooking.providerName || 'Sahulat Verified Pro'} ✔
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/55">Visit Date & Slot</span>
                  <span className="font-mono">
                    {receiptBooking.scheduledDate} · {receiptBooking.scheduledSlot}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-ink/55 shrink-0">Location</span>
                  <span className="text-right">
                    {receiptBooking.address}, {receiptBooking.city}
                  </span>
                </div>
              </div>

              <div className="py-3 space-y-1.5 text-xs border-b border-dashed border-ink/20">
                <div className="text-[10px] font-bold uppercase tracking-widest text-ink/55">
                  Safety & Quality Checklist
                </div>
                {(receiptBooking.checklistCompleted && receiptBooking.checklistCompleted.length > 0
                  ? receiptBooking.checklistCompleted
                  : PROVIDER_CHECKLIST_ITEMS
                ).map((item) => (
                  <div key={item} className="text-emerald-800 font-semibold">
                    ✓ {item}
                  </div>
                ))}
              </div>

              <div className="pt-4 space-y-2 text-sm">
                {receiptBooking.voucherCode && (receiptBooking.discountAmount || 0) > 0 && (
                  <div className="flex justify-between text-xs text-emerald-700 font-bold">
                    <span>Promo ({receiptBooking.voucherCode})</span>
                    <span className="font-mono">
                      -{formatPKR(receiptBooking.discountAmount || 0)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink/60">
                    Total Paid ({receiptBooking.payMethod})
                  </span>
                  <b className="font-mono text-lg text-wine">{formatPKR(receiptBooking.totalPrice)}</b>
                </div>
                <div className="rounded-xl bg-cream border border-wine/20 px-3 py-2 flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-bold text-wine">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Protected through{' '}
                      {new Date(
                        new Date(receiptBooking.updatedAt).getTime() + 30 * 86400000
                      ).toLocaleDateString()}
                    </span>
                  </span>
                  <span className="font-mono font-bold text-ink/70">
                    PIN #{receiptBooking.verificationPin || 'VERIFIED'}
                  </span>
                </div>
              </div>

              <div className="no-print flex gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-wine text-cream font-bold rounded-xl py-2.5 text-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptBooking(null)}
                  className="border border-ink/20 rounded-xl px-4 py-2.5 text-xs font-bold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =====================================================
  // PROVIDER PORTAL
  // =====================================================
  if (user.role === 'provider') {
    const myJobs = bookings.filter((b) => b.providerId === user.id);
    const openQueue = bookings.filter((b) => b.status === 'pending' && !b.providerId);
    const completedJobs = myJobs.filter((b) => b.status === 'completed');
    const grossTotal = completedJobs.reduce((sum, b) => sum + b.totalPrice, 0);

    if (pg === 'verify') {
      const docs = [
        'CNIC (front & back)',
        'Professional licence / trade certificate',
        'Recent photograph',
        'Proof of city address',
      ];
      return (
        <div className="max-w-xl">
          <Card>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-display font-bold text-xl">Verification status</h3>
              <Badge status={user.approvalStatus}>{user.approvalStatus}</Badge>
            </div>
            <div className="divide-y divide-ink/10 mb-4">
              {docs.map((doc) => (
                <div key={doc} className="flex justify-between items-center py-2.5 text-sm">
                  <span className="inline-flex items-center gap-2">
                    <FileText className="w-4 h-4 text-wine" />
                    <span>{doc}</span>
                  </span>
                  <span className="text-emerald-700 font-semibold">On file ✓</span>
                </div>
              ))}
            </div>
            <label className="block text-xs font-bold mb-3">
              CNIC Number (13 digits)
              <input
                value={cnicInput}
                onChange={(e) => setCnicInput(e.target.value.replace(/\D/g, '').slice(0, 13))}
                placeholder="4210112345678"
                className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3.5 py-2.5 text-sm font-mono"
              />
            </label>
            <button
              type="button"
              disabled={busyId === 'docs'}
              onClick={() =>
                runAction('docs', async () => {
                  const res = await api.resubmitProviderDocs(token, cnicInput || undefined);
                  if (res.user) onUpdateUser(res.user);
                  onToast('Verification documents submitted for admin review');
                })
              }
              className="bg-wine text-cream font-bold rounded-xl px-5 py-2.5 text-sm"
            >
              Re-submit documents for review
            </button>
          </Card>
        </div>
      );
    }

    if (pg === 'earn') {
      return (
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
            <Stat icon={<TrendingUp className="w-5 h-5" />} label="Gross completed volume" value={formatPKR(grossTotal)} />
            <Stat icon={<Percent className="w-5 h-5" />} label="Platform commission (10%)" value={formatPKR(grossTotal * 0.1)} />
            <Stat icon={<Landmark className="w-5 h-5" />} label="Net provider payout (90%)" value={formatPKR(grossTotal * 0.9)} />
          </div>
          <Card>
            <h3 className="font-display font-bold text-lg mb-3">Completed Payout Ledger</h3>
            <div className="ov">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-ink/55 border-b border-ink/10">
                    <th className="py-2">Booking</th>
                    <th>Service</th>
                    <th>Date</th>
                    <th>Method</th>
                    <th className="text-right">Net Payout</th>
                  </tr>
                </thead>
                <tbody>
                  {completedJobs.map((b) => (
                    <tr key={b.id} className="border-b border-ink/10 last:border-0">
                      <td className="py-2.5 font-mono font-bold text-wine">{b.referenceCode}</td>
                      <td>{b.serviceTitle}</td>
                      <td>{b.scheduledDate}</td>
                      <td className="capitalize">{b.payMethod}</td>
                      <td className="text-right font-mono font-bold">{formatPKR(b.totalPrice * 0.9)}</td>
                    </tr>
                  ))}
                  {completedJobs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-ink/55">
                        No completed payouts yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      );
    }

    if (pg === 'jobs') {
      const nextStepMap: Partial<Record<BookingStatus, [BookingStatus, string]>> = {
        confirmed: ['en_route', 'Start travel (En route)'],
        en_route: ['in_progress', 'Arrive & Start job'],
        in_progress: ['completed', 'Verify PIN & Complete'],
      };

      return (
        <div className="space-y-6">
          {pendingApproval && (
            <Card className="border-wine/30 bg-wine/5">
              <h3 className="font-display font-bold text-lg text-wine">Pending Administrator Verification</h3>
              <p className="text-sm text-ink/70 mt-1">
                Your provider account is currently <b>{user.approvalStatus}</b>. Open dispatch jobs become visible immediately once an administrator approves your credentials.
              </p>
            </Card>
          )}

          {openQueue.length > 0 && (
            <div>
              <h3 className="font-display font-bold text-xl mb-3">
                Open Dispatch Queue ({openQueue.length})
              </h3>
              <div className="grid gap-3">
                {openQueue.map((b) => (
                  <Card key={b.id}>
                    <div className="flex justify-between items-start gap-3 flex-wrap">
                      <div>
                        <span className="font-mono text-xs font-bold text-wine bg-wine/10 px-2.5 py-0.5 rounded-full">
                          {b.referenceCode}
                        </span>
                        <h4 className="font-display font-bold text-lg mt-1">{b.serviceTitle}</h4>
                        <p className="text-xs text-ink/60">
                          {b.scheduledDate} at {b.scheduledSlot} · {b.urgency.toUpperCase()} · {b.address}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-lg">{formatPKR(b.totalPrice)}</div>
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() =>
                            runAction(b.id, async () => {
                              await api.claimBooking(token, b.id);
                              await onRefreshAll();
                              onToast(`Claimed ${b.referenceCode}! Customer address unlocked.`);
                            })
                          }
                          className="mt-2 bg-wine text-cream text-xs font-bold rounded-full px-4 py-2"
                        >
                          Claim dispatch
                        </button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="font-display font-bold text-xl mb-3">My Assigned Jobs ({myJobs.length})</h3>
            <div className="grid gap-4">
              {myJobs.map((b) => {
                const nextAction = nextStepMap[b.status];
                return (
                  <Card key={b.id}>
                    <div className="flex justify-between flex-wrap gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-wine">{b.referenceCode}</span>
                          <span className="font-bold">{b.customerName}</span>
                        </div>
                        <div className="text-sm font-medium mt-0.5">{b.serviceTitle}</div>
                        <div className="text-xs text-ink/60 mt-0.5 inline-flex items-center flex-wrap gap-1">
                          <span>{b.scheduledDate} at {b.scheduledSlot} ·</span>
                          <MapPin className="w-3.5 h-3.5 text-wine inline" />
                          <span>{b.address}, {b.city}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge status={b.status}>{STATUS_LABELS[b.status]}</Badge>
                        <div className="font-mono font-bold mt-1">{formatPKR(b.totalPrice)}</div>
                      </div>
                    </div>

                    <BookingStages status={b.status} />

                    {nextAction && (
                      <div className="mt-4 pt-3 border-t border-ink/10 space-y-3">
                        {nextAction[0] === 'completed' && (
                          <div className="rounded-xl bg-cream/80 border border-ink/10 p-3">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-wine mb-2">
                              Pre-Completion Safety & Quality Checklist
                            </div>
                            <div className="grid sm:grid-cols-3 gap-2">
                              {PROVIDER_CHECKLIST_ITEMS.map((item) => {
                                const selected = checklists[b.id] ?? PROVIDER_CHECKLIST_ITEMS;
                                const checked = selected.includes(item);
                                return (
                                  <label
                                    key={item}
                                    className="flex items-start gap-2 text-xs text-ink/80 cursor-pointer"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => {
                                        const next = checked
                                          ? selected.filter((x) => x !== item)
                                          : [...selected, item];
                                        setChecklists({ ...checklists, [b.id]: next });
                                      }}
                                      className="mt-0.5 accent-wine"
                                    />
                                    <span>{item}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5">
                          {nextAction[0] === 'completed' && (
                            <input
                              value={pinInputs[b.id] || ''}
                              onChange={(e) =>
                                setPinInputs({
                                  ...pinInputs,
                                  [b.id]: e.target.value.replace(/\D/g, '').slice(0, 4),
                                })
                              }
                              placeholder="Customer 4-digit PIN"
                              className="border border-ink/20 bg-white rounded-xl px-3 py-2 text-sm font-mono w-48"
                              aria-label="Customer 4-digit verification PIN"
                            />
                          )}
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() =>
                              runAction(b.id, async () => {
                                await api.updateBookingStatus(token, b.id, {
                                  status: nextAction[0],
                                  verificationPin:
                                    nextAction[0] === 'completed' ? pinInputs[b.id] : undefined,
                                  checklistCompleted:
                                    nextAction[0] === 'completed'
                                      ? checklists[b.id] ?? PROVIDER_CHECKLIST_ITEMS
                                      : undefined,
                                });
                                await onRefreshAll();
                                onToast(`Booking moved to ${STATUS_LABELS[nextAction[0]]}`);
                              })
                            }
                            className="bg-ink text-cream text-xs font-bold rounded-xl px-4 py-2.5"
                          >
                            {nextAction[1]}
                          </button>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}

              {myJobs.length === 0 && (
                <Card>
                  <p className="text-sm text-ink/55 py-4 text-center">
                    No assigned jobs yet. Claim an open booking from the queue above when ready.
                  </p>
                </Card>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Provider Dashboard
    const activeMyJobs = myJobs.filter((b) => b.status !== 'completed' && b.status !== 'cancelled');
    return (
      <div>
        <div className="flex justify-between items-center mb-5 flex-wrap gap-3">
          <div>
            <h2 className="font-display font-extrabold text-2xl">{user.name}</h2>
            <div className="text-sm text-ink/65 flex items-center gap-2 mt-0.5">
              <span>{user.specialty || 'Specialist'} · {user.city}</span>
              <Badge status={user.approvalStatus}>{user.approvalStatus}</Badge>
            </div>
          </div>
          <button
            type="button"
            disabled={busyId === 'avail'}
            onClick={() =>
              runAction('avail', async () => {
                const nextAvail = user.available === false;
                const res = await api.setProviderAvailability(token, nextAvail);
                if (res.user) onUpdateUser(res.user);
                onToast(nextAvail ? 'You are now Available for dispatch' : 'Set to Offline');
              })
            }
            className={`px-4 py-2 rounded-full text-sm font-bold transition ${
              user.available !== false ? 'bg-wine text-cream' : 'bg-ink/15 text-ink/70'
            }`}
          >
            {user.available !== false ? '● Available' : '○ Offline'}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          <Stat icon={<DollarSign className="w-5 h-5" />} label="Net earnings (90%)" value={formatPKR(grossTotal * 0.9)} />
          <Stat icon={<CheckCircle2 className="w-5 h-5" />} label="Completed jobs" value={completedJobs.length} />
          <Stat icon={<Bell className="w-5 h-5" />} label="Open dispatch queue" value={openQueue.length} />
          <Stat icon={<Wrench className="w-5 h-5" />} label="Active assigned" value={activeMyJobs.length} />
        </div>

        <Card>
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-display font-bold text-lg">Upcoming assigned jobs</h3>
            <button
              type="button"
              onClick={() => setPg('jobs')}
              className="text-sm font-bold text-wine hover:underline"
            >
              Manage jobs →
            </button>
          </div>
          {activeMyJobs.length === 0 ? (
            <p className="text-sm text-ink/55 py-4">No active jobs currently assigned.</p>
          ) : (
            <div className="divide-y divide-ink/10">
              {activeMyJobs.map((b) => (
                <div key={b.id} className="flex justify-between items-center py-3 text-sm">
                  <div>
                    <div className="font-bold">
                      {b.referenceCode} · {b.serviceTitle}
                    </div>
                    <div className="text-xs text-ink/55">
                      {b.scheduledDate} {b.scheduledSlot} · {b.address}
                    </div>
                  </div>
                  <Badge status={b.status}>{STATUS_LABELS[b.status]}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    );
  }

  // =====================================================
  // ADMIN PORTAL
  // =====================================================
  if (!adminData) {
    return (
      <Card>
        <div className="py-10 text-center space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-wine border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-ink/60 font-medium">Loading Sahulat Admin Command Center...</p>
        </div>
      </Card>
    );
  }

  return (
    <AdminConsole
      user={user}
      token={token}
      pg={pg}
      setPg={setPg}
      adminData={adminData}
      bookings={bookings}
      onRefreshAll={onRefreshAll}
      onToast={onToast}
    />
  );
}
