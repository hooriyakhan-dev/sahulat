import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CalendarClock,
  Camera,
  CheckCircle2,
  DollarSign,
  FileCheck2,
  FileText,
  Landmark,
  Laptop,
  MapPin,
  MessageCircle,
  MessageSquareWarning,
  Percent,
  Printer,
  ReceiptText,
  RefreshCw,
  Send,
  ShieldCheck,
  Star,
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
  ComplaintCategory,
  ComplaintRecord,
  NotificationItem,
  PublicProvider,
  PublicUser,
  ReviewRecord,
  ServiceItem,
  ServicePassportRecord,
  WalletTransaction,
} from '../types/sahulat';
import { AdminConsole } from './AdminConsole';
import { buildWhatsAppUrl } from './FloatingWhatsApp';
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
  whatsappNumber?: string;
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
  pending: 'Pending',
  confirmed: 'Confirmed',
  en_route: 'On the Way',
  in_progress: 'In Progress',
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
  open: 'bg-amber-100 text-amber-900',
  investigating: 'bg-sky-100 text-sky-900',
  resolved: 'bg-emerald-100 text-emerald-900',
  dismissed: 'bg-ink/10 text-ink/70',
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

async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function WorkspacePortal({
  user,
  token,
  pg,
  setPg,
  city,
  setCity,
  whatsappNumber = '923001234567',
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
  const [refreshing, setRefreshing] = useState(false);

  // Provider completion inputs
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [checklists, setChecklists] = useState<Record<string, string[]>>({});
  const [providerBeforePhotos, setProviderBeforePhotos] = useState<Record<string, string>>({});
  const [providerAfterPhotos, setProviderAfterPhotos] = useState<Record<string, string>>({});

  // Customer Warranty Receipt, Reschedule, Cancel & Reviews state
  const [receiptBooking, setReceiptBooking] = useState<BookingRecord | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<BookingRecord | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState('11:00');
  const [rescheduleReason, setRescheduleReason] = useState('');

  const [reviewDrafts, setReviewDrafts] = useState<
    Record<string, { rating: number; comment: string }>
  >({});

  // Service Passport state
  const [passportRecords, setPassportRecords] = useState<ServicePassportRecord[]>([]);
  const [loadingPassport, setLoadingPassport] = useState(false);
  const [editingPassportId, setEditingPassportId] = useState<string | null>(null);
  const [passportBeforeUrl, setPassportBeforeUrl] = useState('');
  const [passportAfterUrl, setPassportAfterUrl] = useState('');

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

  // Provider CNIC edit & Reviews state
  const [cnicInput, setCnicInput] = useState(user.cnic || '');
  const [providerReviews, setProviderReviews] = useState<ReviewRecord[]>([]);
  const [loadingProviderReviews, setLoadingProviderReviews] = useState(false);

  // Customer Complaints state
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);
  const [compCategory, setCompCategory] = useState<ComplaintCategory>('service_quality');
  const [compSubject, setCompSubject] = useState('');
  const [compDescription, setCompDescription] = useState('');
  const [compBookingId, setCompBookingId] = useState('');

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

  const loadPassport = useCallback(async () => {
    if (user.role !== 'customer') return;
    setLoadingPassport(true);
    try {
      const res = await api.listPassportRecords(token);
      setPassportRecords(res.records);
    } catch (err) {
      onToast((err as Error).message || 'Unable to load Service Passport.');
    } finally {
      setLoadingPassport(false);
    }
  }, [token, user.role, onToast]);

  const loadComplaints = useCallback(async () => {
    if (user.role !== 'customer') return;
    setLoadingComplaints(true);
    try {
      const res = await api.listComplaints(token);
      setComplaints(res.complaints);
    } catch (err) {
      onToast((err as Error).message || 'Unable to load complaints.');
    } finally {
      setLoadingComplaints(false);
    }
  }, [token, user.role, onToast]);

  const loadProviderReviews = useCallback(async () => {
    if (user.role !== 'provider') return;
    setLoadingProviderReviews(true);
    try {
      const res = await api.listProviderReviews(token);
      setProviderReviews(res.reviews);
    } catch {
      // Non-blocking
    } finally {
      setLoadingProviderReviews(false);
    }
  }, [token, user.role]);

  useEffect(() => {
    if (user.role === 'customer' && pg === 'passport') {
      void loadPassport();
    }
    if (user.role === 'customer' && pg === 'complaints') {
      void loadComplaints();
    }
    if (user.role === 'provider' && (pg === 'dash' || pg === 'earn' || pg === 'reviews')) {
      void loadProviderReviews();
    }
  }, [pg, user.role, loadPassport, loadComplaints, loadProviderReviews]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshAll();
      if (user.role === 'customer' && pg === 'passport') {
        await loadPassport();
      }
      if (user.role === 'customer' && pg === 'complaints') {
        await loadComplaints();
      }
      if (user.role === 'provider') {
        await loadProviderReviews();
      }
      onToast('Live status updated');
    } finally {
      setRefreshing(false);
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
            Emergency contact (name &amp; phone)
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

    if (pg === 'passport') {
      const remindersList = passportRecords.filter((r) => Boolean(r.maintenanceReminder));
      return (
        <div className="space-y-6">
          <div className="rounded-3xl bg-gradient-to-r from-wine/95 via-wined/95 to-ink/95 text-cream p-6 md:p-8 shadow-xl flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gold">
                <FileCheck2 className="w-4 h-4" />
                <span>SAHULAT SERVICE PASSPORT</span>
              </div>
              <h2 className="font-display font-extrabold text-2xl md:text-3xl mt-1">
                Verified Home &amp; Clinical Care History
              </h2>
              <p className="text-xs text-cream/75 mt-1 max-w-xl">
                Every completed booking automatically generates a permanent Service Passport record with specialist details, final price, work summary, optional before/after photos, and relevant maintenance reminders.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing || loadingPassport}
                className="inline-flex items-center gap-1.5 glass-pill text-cream text-xs font-bold px-4 py-2.5 rounded-full"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing || loadingPassport ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => setPg('home')}
                className="bg-cream text-ink text-xs font-bold px-4 py-2.5 rounded-full"
              >
                + Book service
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Stat
              icon={<FileCheck2 className="w-5 h-5" />}
              label="Completed Passport Records"
              value={passportRecords.length}
            />
            <Stat
              icon={<CalendarClock className="w-5 h-5" />}
              label="Relevant Maintenance Reminders"
              value={remindersList.length}
            />
            <Stat
              icon={<Camera className="w-5 h-5" />}
              label="Photo-Documented Visits"
              value={passportRecords.filter((r) => r.beforePhotoUrl || r.afterPhotoUrl).length}
            />
          </div>

          {loadingPassport ? (
            <Card>
              <p className="text-sm text-ink/60 py-6 text-center">Loading your Service Passport records...</p>
            </Card>
          ) : passportRecords.length === 0 ? (
            <Card>
              <div className="py-8 text-center space-y-2">
                <FileCheck2 className="w-10 h-10 text-wine/50 mx-auto" />
                <h3 className="font-display font-bold text-lg">No Service Passport records yet</h3>
                <p className="text-xs text-ink/60 max-w-md mx-auto">
                  Once any booking reaches <b>Completed</b> status, your Service Passport automatically records the provider, final PKR price, work summary, photos, and maintenance reminders here.
                </p>
                <button
                  type="button"
                  onClick={() => setPg('home')}
                  className="mt-2 bg-wine text-cream text-xs font-bold rounded-full px-5 py-2.5"
                >
                  Browse Verified Services →
                </button>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4">
              {passportRecords.map((rec) => {
                const isEditingPhotos = editingPassportId === rec.id;
                return (
                  <Card key={rec.id} className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-wine bg-wine/10 px-2.5 py-0.5 rounded-full">
                            {rec.referenceCode}
                          </span>
                          <span className="text-xs font-bold text-ink/60">{rec.serviceCategory}</span>
                          {rec.isEmergency && (
                            <span className="inline-flex items-center gap-1 bg-red-700 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                              <AlertTriangle className="w-3 h-3" />
                              EMERGENCY
                            </span>
                          )}
                        </div>
                        <h3 className="font-display font-extrabold text-xl mt-1.5">{rec.serviceTitle}</h3>
                        <div className="text-xs text-ink/65 mt-0.5">
                          Provider: <b className="text-wine">{rec.providerName || 'Sahulat Verified Pro'} ✔</b> ·
                          Visit Date: <span className="font-mono">{rec.bookingDate}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-mono font-extrabold text-xl text-wine">
                          {formatPKR(rec.finalPrice)}
                        </div>
                        <div className="text-[11px] text-ink/50">
                          Completed {new Date(rec.completedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white/75 border border-ink/10 p-3.5 text-xs space-y-2">
                      <div className="font-bold uppercase tracking-wider text-[10px] text-wine">
                        Verified Work Summary
                      </div>
                      <p className="text-ink/80 leading-relaxed">{rec.workSummary}</p>
                      {rec.checklistCompleted && rec.checklistCompleted.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {rec.checklistCompleted.map((item) => (
                            <span
                              key={item}
                              className="text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-0.5 rounded-full font-semibold"
                            >
                              ✓ {item}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Relevant Maintenance Reminder (shown ONLY when applicable) */}
                    {rec.maintenanceReminder && (
                      <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="inline-flex items-center gap-1.5 font-bold text-amber-950">
                            <CalendarClock className="w-4 h-4 text-wine" />
                            <span>Maintenance Reminder: {rec.maintenanceReminder.title}</span>
                          </div>
                          <p className="text-ink/70 mt-0.5">{rec.maintenanceReminder.reason}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono font-bold text-wine">
                            Due {rec.maintenanceReminder.dueDate}
                          </div>
                          <div className="text-[10px] text-ink/55">
                            Every {rec.maintenanceReminder.intervalDays} days
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Before / After Photos */}
                    {(rec.beforePhotoUrl || rec.afterPhotoUrl) && (
                      <div className="grid sm:grid-cols-2 gap-3">
                        {rec.beforePhotoUrl && (
                          <div className="rounded-2xl overflow-hidden border border-ink/10 bg-white">
                            <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-ink/60 bg-cream/60">
                              Before Visit
                            </div>
                            <img
                              src={rec.beforePhotoUrl}
                              alt={`Before ${rec.serviceTitle}`}
                              className="w-full h-40 object-cover"
                            />
                          </div>
                        )}
                        {rec.afterPhotoUrl && (
                          <div className="rounded-2xl overflow-hidden border border-ink/10 bg-white">
                            <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50">
                              After Completion
                            </div>
                            <img
                              src={rec.afterPhotoUrl}
                              alt={`After ${rec.serviceTitle}`}
                              className="w-full h-40 object-cover"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {isEditingPhotos ? (
                      <div className="rounded-2xl bg-cream/85 border border-ink/12 p-4 space-y-3 text-xs">
                        <div className="font-bold text-wine uppercase tracking-wider text-[11px]">
                          Attach Optional Before &amp; After Photos
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <label className="font-bold block">Before Photo URL or Upload</label>
                            <input
                              value={passportBeforeUrl}
                              onChange={(e) => setPassportBeforeUrl(e.target.value)}
                              placeholder="https://... or upload below"
                              className="w-full border border-ink/15 bg-white rounded-xl px-3 py-2 text-xs"
                            />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  const dataUrl = await compressImageFileToDataUrl(file);
                                  setPassportBeforeUrl(dataUrl);
                                } catch (err) {
                                  onToast((err as Error).message);
                                }
                              }}
                              className="block w-full text-[11px]"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="font-bold block">After Photo URL or Upload</label>
                            <input
                              value={passportAfterUrl}
                              onChange={(e) => setPassportAfterUrl(e.target.value)}
                              placeholder="https://... or upload below"
                              className="w-full border border-ink/15 bg-white rounded-xl px-3 py-2 text-xs"
                            />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  const dataUrl = await compressImageFileToDataUrl(file);
                                  setPassportAfterUrl(dataUrl);
                                } catch (err) {
                                  onToast((err as Error).message);
                                }
                              }}
                              className="block w-full text-[11px]"
                            />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingPassportId(null)}
                            className="border border-ink/20 rounded-xl px-4 py-2 font-bold"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={busyId === rec.id}
                            onClick={() =>
                              runAction(rec.id, async () => {
                                await api.updatePassportPhotos(token, rec.id, {
                                  beforePhotoUrl: passportBeforeUrl.trim() || undefined,
                                  afterPhotoUrl: passportAfterUrl.trim() || undefined,
                                });
                                setEditingPassportId(null);
                                await loadPassport();
                                onToast('Service Passport photos updated');
                              })
                            }
                            className="bg-wine text-cream rounded-xl px-4 py-2 font-bold"
                          >
                            {busyId === rec.id ? 'Saving...' : 'Save Photos'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-ink/10">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPassportId(rec.id);
                            setPassportBeforeUrl(rec.beforePhotoUrl || '');
                            setPassportAfterUrl(rec.afterPhotoUrl || '');
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-wine hover:underline"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>
                            {rec.beforePhotoUrl || rec.afterPhotoUrl
                              ? 'Update Before / After Photos'
                              : '+ Add Before / After Photos'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPg('home')}
                          className="text-xs font-bold text-ink/70 hover:text-wine"
                        >
                          Book follow-up visit →
                        </button>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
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

    if (pg === 'complaints') {
      const openComplaints = complaints.filter(
        (c) => c.status === 'open' || c.status === 'investigating'
      ).length;
      const resolvedComplaints = complaints.filter((c) => c.status === 'resolved').length;
      const complaintCategoryLabels: Record<ComplaintCategory, string> = {
        service_quality: 'Service Quality',
        provider_conduct: 'Provider / Tutor Conduct',
        billing: 'Billing & Wallet',
        safety: 'Safety & Verification',
        other: 'Other Support Issue',
      };

      return (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-3.5">
            <Stat
              icon={<MessageSquareWarning className="w-5 h-5" />}
              label="Total Cases Submitted"
              value={complaints.length}
            />
            <Stat
              icon={<AlertTriangle className="w-5 h-5" />}
              label="Active / Under Review"
              value={openComplaints}
            />
            <Stat
              icon={<CheckCircle2 className="w-5 h-5" />}
              label="Resolved Cases"
              value={resolvedComplaints}
            />
          </div>

          <div className="grid lg:grid-cols-12 gap-5 items-start">
            <Card className="lg:col-span-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-9 h-9 rounded-xl bg-wine text-cream grid place-items-center">
                  <MessageSquareWarning className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display font-extrabold text-xl">Raise a Support Ticket</h2>
                  <p className="text-xs text-ink/60">Tracked directly by Sahulat Operations Admin</p>
                </div>
              </div>

              <div className="space-y-3 mt-4">
                <label className="block text-xs font-bold">
                  Category
                  <select
                    value={compCategory}
                    onChange={(e) => setCompCategory(e.target.value as ComplaintCategory)}
                    className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2.5 text-sm font-normal"
                  >
                    <option value="service_quality">Service Quality</option>
                    <option value="provider_conduct">Provider / Tutor Conduct</option>
                    <option value="billing">Billing &amp; Wallet</option>
                    <option value="safety">Safety &amp; Verification</option>
                    <option value="other">Other Issue</option>
                  </select>
                </label>

                <label className="block text-xs font-bold">
                  Related Booking (Optional)
                  <select
                    value={compBookingId}
                    onChange={(e) => setCompBookingId(e.target.value)}
                    className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2.5 text-sm font-normal"
                  >
                    <option value="">General account inquiry (no booking)</option>
                    {bookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.referenceCode} · {b.serviceTitle} ({b.scheduledDate})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-bold">
                  Subject
                  <input
                    value={compSubject}
                    onChange={(e) => setCompSubject(e.target.value)}
                    placeholder="Brief summary of the issue"
                    className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2.5 text-sm font-normal"
                  />
                </label>

                <label className="block text-xs font-bold">
                  Detailed Description
                  <textarea
                    rows={4}
                    value={compDescription}
                    onChange={(e) => setCompDescription(e.target.value)}
                    placeholder="Share timing, provider conduct, tuition schedule, or billing details..."
                    className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2.5 text-sm font-normal"
                  />
                </label>

                <button
                  type="button"
                  disabled={
                    busyId === 'submit_complaint' ||
                    compSubject.trim().length < 4 ||
                    compDescription.trim().length < 8
                  }
                  onClick={() =>
                    runAction('submit_complaint', async () => {
                      await api.createComplaint(token, {
                        category: compCategory,
                        subject: compSubject.trim(),
                        description: compDescription.trim(),
                        bookingId: compBookingId || undefined,
                      });
                      setCompSubject('');
                      setCompDescription('');
                      setCompBookingId('');
                      await loadComplaints();
                      onToast('Support ticket submitted to Sahulat Operations');
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 bg-wine disabled:opacity-40 text-cream font-bold rounded-xl py-3 text-sm"
                >
                  <Send className="w-4 h-4" />
                  <span>{busyId === 'submit_complaint' ? 'Submitting...' : 'Submit Complaint'}</span>
                </button>
              </div>
            </Card>

            <Card className="lg:col-span-7">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display font-bold text-xl">My Support &amp; Dispute Cases</h3>
                  <p className="text-xs text-ink/60">Live updates and Admin resolutions</p>
                </div>
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  disabled={refreshing || loadingComplaints}
                  className="inline-flex items-center gap-1.5 text-xs font-bold border border-ink/15 bg-white rounded-full px-3.5 py-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing || loadingComplaints ? 'animate-spin text-wine' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {loadingComplaints ? (
                <p className="text-sm text-ink/55 py-8 text-center">Loading your complaints...</p>
              ) : complaints.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <ShieldCheck className="w-10 h-10 text-wine/40 mx-auto" />
                  <p className="text-sm font-semibold text-ink/70">No complaints submitted yet</p>
                  <p className="text-xs text-ink/55 max-w-md mx-auto">
                    If a visit, tutor schedule, or billing charge needs attention, file a ticket on the left and Admin will respond directly here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {complaints.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-ink/10 bg-white/75 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-wine bg-wine/10 px-2.5 py-0.5 rounded-full">
                            {c.referenceCode}
                          </span>
                          <span className="text-xs font-bold text-ink/60">
                            {complaintCategoryLabels[c.category]}
                          </span>
                          {c.bookingReference && (
                            <span className="font-mono text-[11px] bg-cream border border-ink/10 px-2 py-0.5 rounded-md">
                              Booking {c.bookingReference}
                            </span>
                          )}
                        </div>
                        <Badge status={c.status}>{c.status}</Badge>
                      </div>

                      <div className="font-display font-bold text-base text-ink">{c.subject}</div>
                      <p className="text-xs text-ink/75 leading-relaxed">{c.description}</p>

                      {c.adminResolution && (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-950">
                          <div className="font-bold uppercase tracking-wider text-[10px] text-emerald-800 mb-1">
                            Admin Resolution Note
                          </div>
                          {c.adminResolution}
                        </div>
                      )}

                      <div className="text-[11px] text-ink/45 pt-1">
                        Submitted {new Date(c.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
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
    const completedCount = bookings.filter((b) => b.status === 'completed').length;
    const todayIso = new Date().toISOString().split('T')[0];

    return (
      <div>
        {completedCount > 0 && (
          <div className="mb-4 rounded-2xl glass-surface-strong border border-wine/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-wine text-cream grid place-items-center shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </span>
              <div>
                <div className="font-bold text-sm text-ink">
                  Your Sahulat Service Passport has {completedCount} verified {completedCount === 1 ? 'record' : 'records'}
                </div>
                <div className="text-xs text-ink/60">
                  View work summaries, photos &amp; maintenance reminders in one place.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPg('passport')}
              className="bg-wine text-cream text-xs font-bold rounded-full px-4 py-2"
            >
              Open Service Passport →
            </button>
          </div>
        )}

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
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 glass-pill-light text-ink text-xs font-bold rounded-full px-3.5 py-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-wine' : ''}`} />
              <span>Refresh status</span>
            </button>
            <button
              type="button"
              onClick={() => setPg('home')}
              className="bg-wine text-cream text-sm font-bold rounded-full px-5 py-2"
            >
              + Book new service
            </button>
          </div>
        </div>

        <div className="grid gap-4">
          {filteredBookings.map((b) => {
            const draft = reviewDrafts[b.id] || { rating: 5, comment: '' };
            const isEmergency = Boolean(b.isEmergency || b.urgency === 'emergency');
            return (
              <Card key={b.id}>
                <div className="flex justify-between gap-3 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-wine bg-wine/10 px-2.5 py-0.5 rounded-full">
                        {b.referenceCode}
                      </span>
                      {isEmergency && (
                        <span className="inline-flex items-center gap-1 bg-red-700 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                          <AlertTriangle className="w-3 h-3" />
                          <span>EMERGENCY 60M</span>
                        </span>
                      )}
                      <span className="font-display font-bold text-lg">{b.serviceTitle}</span>
                    </div>
                    <div className="text-xs text-ink/60 mt-1">
                      {b.providerName ? `Specialist: ${b.providerName}` : 'Awaiting specialist match'} ·{' '}
                      {b.scheduledDate} at {b.scheduledSlot}
                      {b.rescheduledAt && (
                        <span className="text-wine font-semibold"> (Rescheduled)</span>
                      )}
                    </div>
                    <div className="text-xs text-ink/65 mt-1 inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-wine shrink-0" />
                      <span>{b.address}, {b.city}</span>
                    </div>
                    {(b.classMode || b.subjectFocus || b.gradeOrLevel || b.schedulePreference) && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {b.classMode && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-wine/10 text-wine px-2.5 py-0.5 rounded-full capitalize">
                            {b.classMode === 'online' ? (
                              <Laptop className="w-3 h-3" />
                            ) : (
                              <BookOpen className="w-3 h-3" />
                            )}
                            <span>{b.classMode === 'online' ? 'Online Class' : 'Physical / Home Tuition'}</span>
                          </span>
                        )}
                        {b.subjectFocus && (
                          <span className="text-[11px] font-semibold bg-cream border border-ink/15 text-ink px-2.5 py-0.5 rounded-full">
                            Subject: {b.subjectFocus}
                          </span>
                        )}
                        {b.gradeOrLevel && (
                          <span className="text-[11px] font-semibold bg-white border border-ink/15 text-ink/75 px-2.5 py-0.5 rounded-full">
                            Level: {b.gradeOrLevel}
                          </span>
                        )}
                        {b.schedulePreference && (
                          <span className="text-[11px] text-ink/65 bg-white/80 border border-ink/10 px-2.5 py-0.5 rounded-full">
                            {b.schedulePreference}
                          </span>
                        )}
                      </div>
                    )}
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
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {b.verificationPin && b.status !== 'completed' && b.status !== 'cancelled' && (
                      <div className="bg-cream border border-wine/20 rounded-xl px-3 py-1.5 text-xs">
                        <span className="text-ink/60 mr-1.5">Completion PIN:</span>
                        <b className="font-mono text-sm tracking-widest text-wine">{b.verificationPin}</b>
                      </div>
                    )}

                    <a
                      href={buildWhatsAppUrl(whatsappNumber, b, user.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold bg-[#128C7E] text-white rounded-xl px-3 py-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>

                    {(b.status === 'pending' || b.status === 'confirmed') && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleTarget(b);
                            setRescheduleDate(b.scheduledDate >= todayIso ? b.scheduledDate : todayIso);
                            setRescheduleSlot(b.scheduledSlot);
                            setRescheduleReason('');
                          }}
                          className="inline-flex items-center gap-1 text-xs font-bold border border-ink/20 bg-white text-ink rounded-xl px-3 py-1.5 hover:border-wine"
                        >
                          <CalendarClock className="w-3.5 h-3.5 text-wine" />
                          <span>Reschedule</span>
                        </button>

                        {confirmCancelId === b.id ? (
                          <span className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1 text-xs">
                            <span className="font-bold text-red-800">Cancel?</span>
                            <button
                              type="button"
                              disabled={busyId === b.id}
                              onClick={() =>
                                runAction(b.id, async () => {
                                  const res = await api.updateBookingStatus(token, b.id, {
                                    status: 'cancelled',
                                  });
                                  setConfirmCancelId(null);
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
                              className="bg-red-700 text-white font-bold px-2.5 py-0.5 rounded-lg"
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              className="text-ink/70 font-bold px-1.5"
                            >
                              Keep
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(b.id)}
                            className="text-xs font-bold border border-red-300 text-red-700 rounded-xl px-3 py-1.5 hover:bg-red-50"
                          >
                            Cancel booking
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {b.status === 'completed' && (
                    <div className="flex items-center gap-2.5 flex-wrap text-sm">
                      <button
                        type="button"
                        onClick={() => setPg('passport')}
                        className="inline-flex items-center gap-1.5 bg-ink text-cream text-xs font-bold px-3.5 py-1.5 rounded-full hover:bg-wine transition"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        <span>View Service Passport</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setReceiptBooking(b)}
                        className="inline-flex items-center gap-1.5 bg-cream border border-wine/30 text-wine text-xs font-bold px-3.5 py-1.5 rounded-full hover:bg-wine hover:text-cream transition"
                      >
                        <ReceiptText className="w-3.5 h-3.5" />
                        <span>30-Day Warranty Receipt</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Reviews & 5-Star Ratings (Completed Bookings Only) */}
                {b.status === 'completed' && (
                  <div className="mt-3 pt-3 border-t border-ink/10">
                    {b.rating ? (
                      <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 font-bold text-emerald-900">
                          <span className="inline-flex items-center text-amber-500">
                            {Array.from({ length: b.rating }).map((_, idx) => (
                              <Star key={idx} className="w-3.5 h-3.5 fill-amber-500" />
                            ))}
                          </span>
                          <span>You rated {b.rating}/5</span>
                        </div>
                        {b.reviewComment && (
                          <span className="text-ink/75 italic">&ldquo;{b.reviewComment}&rdquo;</span>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-cream/85 border border-ink/10 p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-wine uppercase tracking-wider">
                            Rate Completed Visit &amp; Leave Review
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() =>
                                  setReviewDrafts((prev) => ({
                                    ...prev,
                                    [b.id]: { ...draft, rating: star },
                                  }))
                                }
                                className="p-0.5 transition hover:scale-110"
                                aria-label={`Select ${star} stars`}
                              >
                                <Star
                                  className={`w-5 h-5 ${
                                    star <= draft.rating
                                      ? 'text-amber-500 fill-amber-500'
                                      : 'text-ink/25'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            value={draft.comment}
                            onChange={(e) =>
                              setReviewDrafts((prev) => ({
                                ...prev,
                                [b.id]: { ...draft, comment: e.target.value },
                              }))
                            }
                            placeholder="Share feedback on timeliness, quality & specialist conduct..."
                            className="flex-1 border border-ink/15 bg-white rounded-xl px-3 py-2 text-xs"
                          />
                          <button
                            type="button"
                            disabled={busyId === b.id || draft.comment.trim().length < 3}
                            onClick={() =>
                              runAction(b.id, async () => {
                                await api.reviewBooking(token, b.id, {
                                  rating: draft.rating,
                                  comment: draft.comment.trim(),
                                });
                                await onRefreshAll();
                                onToast('Thank you! Your review has been published.');
                              })
                            }
                            className="bg-wine disabled:opacity-40 text-cream text-xs font-bold rounded-xl px-4 py-2 shrink-0"
                          >
                            {busyId === b.id ? 'Submitting...' : 'Submit Review'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}

          {filteredBookings.length === 0 && (
            <Card>
              <p className="text-sm text-ink/60 py-6 text-center">
                No bookings here yet. Visit Find Services to schedule a visit.
              </p>
            </Card>
          )}
        </div>

        {/* Reschedule Modal */}
        {rescheduleTarget && (
          <div
            className="fixed inset-0 bg-ink/60 backdrop-blur-md z-50 grid place-items-center p-4"
            onClick={() => setRescheduleTarget(null)}
          >
            <div
              className="glass-surface-strong text-ink rounded-3xl p-6 w-full max-w-md space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-mono text-xs font-bold text-wine">
                    {rescheduleTarget.referenceCode}
                  </div>
                  <h3 className="font-display font-extrabold text-xl mt-0.5">
                    Reschedule {rescheduleTarget.serviceTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="w-8 h-8 rounded-full border border-ink/15 grid place-items-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-bold block">
                  New Date
                  <input
                    type="date"
                    min={todayIso}
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2 text-sm font-normal"
                  />
                </label>
                <label className="text-xs font-bold block">
                  New Slot
                  <select
                    value={rescheduleSlot}
                    onChange={(e) => setRescheduleSlot(e.target.value)}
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

              <label className="text-xs font-bold block">
                Reason (optional)
                <input
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  placeholder="e.g. Family unavailable in morning slot"
                  className="mt-1 w-full border border-ink/15 bg-white rounded-xl px-3 py-2 text-sm font-normal"
                />
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="flex-1 border border-ink/20 rounded-xl py-2.5 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!rescheduleDate || busyId === rescheduleTarget.id}
                  onClick={() =>
                    runAction(rescheduleTarget.id, async () => {
                      await api.rescheduleBooking(token, rescheduleTarget.id, {
                        scheduledDate: rescheduleDate,
                        scheduledSlot: rescheduleSlot,
                        reason: rescheduleReason.trim() || undefined,
                      });
                      setRescheduleTarget(null);
                      await onRefreshAll();
                      onToast('Booking rescheduled cleanly');
                    })
                  }
                  className="flex-1 bg-wine text-cream rounded-xl py-2.5 text-xs font-bold"
                >
                  {busyId === rescheduleTarget.id ? 'Updating...' : 'Save New Time'}
                </button>
              </div>
            </div>
          </div>
        )}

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
                  <span className="text-ink/55">Visit Date &amp; Slot</span>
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
                {receiptBooking.classMode && (
                  <div className="flex justify-between gap-4">
                    <span className="text-ink/55 shrink-0">Tuition Mode</span>
                    <span className="text-right capitalize font-semibold">
                      {receiptBooking.classMode}
                      {receiptBooking.subjectFocus ? ` · ${receiptBooking.subjectFocus}` : ''}
                    </span>
                  </div>
                )}
              </div>

              <div className="py-3 space-y-1.5 text-xs border-b border-dashed border-ink/20">
                <div className="text-[10px] font-bold uppercase tracking-widest text-ink/55">
                  Safety &amp; Quality Checklist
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
    const openQueue = bookings
      .filter((b) => b.status === 'pending' && !b.providerId)
      .sort((a, b) => Number(Boolean(b.isEmergency || b.urgency === 'emergency')) - Number(Boolean(a.isEmergency || a.urgency === 'emergency')));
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

    if (pg === 'reviews') {
      const avgRating =
        providerReviews.length > 0
          ? (
              providerReviews.reduce((sum, r) => sum + r.rating, 0) / providerReviews.length
            ).toFixed(1)
          : '5.0';

      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Stat icon={<Star className="w-5 h-5" />} label="Average Client Rating" value={`${avgRating} ★`} />
            <Stat
              icon={<CheckCircle2 className="w-5 h-5" />}
              label="Published Reviews"
              value={providerReviews.length}
            />
            <Stat
              icon={<TrendingUp className="w-5 h-5" />}
              label="Completed Jobs"
              value={completedJobs.length}
            />
          </div>

          <Card>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display font-bold text-xl">Customer Reviews Received</h3>
                <p className="text-xs text-ink/60">Verified client ratings for your completed services</p>
              </div>
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing || loadingProviderReviews}
                className="inline-flex items-center gap-1.5 text-xs font-bold border border-ink/15 bg-white rounded-full px-3.5 py-1.5"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshing || loadingProviderReviews ? 'animate-spin text-wine' : ''}`}
                />
                <span>Refresh</span>
              </button>
            </div>

            {providerReviews.length === 0 ? (
              <p className="text-sm text-ink/55 py-8 text-center">
                No customer reviews yet. Verified 5-star reviews appear automatically as customers rate completed visits.
              </p>
            ) : (
              <div className="grid md:grid-cols-2 gap-3.5">
                {providerReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-ink/10 bg-white/80 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-ink">{rev.customerName}</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-amber-500" />
                        ))}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-wine">{rev.serviceTitle}</div>
                    <p className="text-xs text-ink/75 italic">&ldquo;{rev.comment}&rdquo;</p>
                    <div className="text-[11px] text-ink/45">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      );
    }

    if (pg === 'earn') {
      const avgPayout =
        completedJobs.length > 0 ? Math.round((grossTotal * 0.9) / completedJobs.length) : 0;
      const chartJobs = completedJobs.slice(0, 6);
      const maxJobNet = Math.max(1, ...chartJobs.map((j) => Math.round(j.totalPrice * 0.9)));

      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Stat icon={<TrendingUp className="w-5 h-5" />} label="Gross completed volume" value={formatPKR(grossTotal)} />
            <Stat icon={<Percent className="w-5 h-5" />} label="Platform commission (10%)" value={formatPKR(grossTotal * 0.1)} />
            <Stat icon={<Landmark className="w-5 h-5" />} label="Net provider payout (90%)" value={formatPKR(grossTotal * 0.9)} />
            <Stat icon={<DollarSign className="w-5 h-5" />} label="Avg net per job" value={formatPKR(avgPayout)} />
          </div>

          {chartJobs.length > 0 && (
            <Card>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display font-bold text-lg">Recent Payout Performance</h3>
                  <p className="text-xs text-ink/60">Net 90% specialist earnings across latest settled orders</p>
                </div>
                <span className="text-xs font-mono font-bold text-wine">PKR</span>
              </div>
              <div className="space-y-3">
                {chartJobs.map((j) => {
                  const net = Math.round(j.totalPrice * 0.9);
                  const widthPct = Math.max(8, Math.round((net / maxJobNet) * 100));
                  return (
                    <div key={j.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-ink truncate pr-3">
                          {j.referenceCode} · {j.serviceTitle}
                        </span>
                        <span className="font-mono font-bold text-wine shrink-0">
                          {formatPKR(net)}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-cream border border-ink/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-wine to-gold transition-all duration-500"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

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
        confirmed: ['en_route', 'Start travel (On the Way)'],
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
                {openQueue.map((b) => {
                  const isEmergency = Boolean(b.isEmergency || b.urgency === 'emergency');
                  return (
                    <Card key={b.id} className={isEmergency ? 'border-red-600/40 bg-red-50/40' : ''}>
                      <div className="flex justify-between items-start gap-3 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-wine bg-wine/10 px-2.5 py-0.5 rounded-full">
                              {b.referenceCode}
                            </span>
                            {isEmergency && (
                              <span className="inline-flex items-center gap-1 bg-red-700 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                                <AlertTriangle className="w-3 h-3" />
                                <span>EMERGENCY 60M</span>
                              </span>
                            )}
                          </div>
                          <h4 className="font-display font-bold text-lg mt-1">{b.serviceTitle}</h4>
                          <p className="text-xs text-ink/60">
                            {b.scheduledDate} at {b.scheduledSlot} · {b.urgency.toUpperCase()} · {b.address}
                          </p>
                          {(b.classMode || b.subjectFocus) && (
                            <p className="text-xs font-semibold text-wine mt-1">
                              {b.classMode ? `${b.classMode === 'online' ? 'Online Class' : 'Physical Tuition'}` : ''}
                              {b.subjectFocus ? ` · ${b.subjectFocus}` : ''}
                              {b.gradeOrLevel ? ` (${b.gradeOrLevel})` : ''}
                            </p>
                          )}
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
                            className={`mt-2 text-white text-xs font-bold rounded-full px-4 py-2 ${
                              isEmergency ? 'bg-red-700' : 'bg-wine'
                            }`}
                          >
                            Claim dispatch
                          </button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <h3 className="font-display font-bold text-xl mb-3">My Assigned Jobs ({myJobs.length})</h3>
            <div className="grid gap-4">
              {myJobs.map((b) => {
                const nextAction = nextStepMap[b.status];
                const isEmergency = Boolean(b.isEmergency || b.urgency === 'emergency');
                return (
                  <Card key={b.id}>
                    <div className="flex justify-between flex-wrap gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-wine">{b.referenceCode}</span>
                          {isEmergency && (
                            <span className="inline-flex items-center gap-1 bg-red-700 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                              <AlertTriangle className="w-3 h-3" />
                              EMERGENCY
                            </span>
                          )}
                          <span className="font-bold">{b.customerName}</span>
                        </div>
                        <div className="text-sm font-medium mt-0.5">{b.serviceTitle}</div>
                        <div className="text-xs text-ink/60 mt-0.5 inline-flex items-center flex-wrap gap-1">
                          <span>{b.scheduledDate} at {b.scheduledSlot} ·</span>
                          <MapPin className="w-3.5 h-3.5 text-wine inline" />
                          <span>{b.address}, {b.city}</span>
                        </div>
                        {(b.classMode || b.subjectFocus || b.schedulePreference) && (
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {b.classMode && (
                              <span className="text-[11px] font-bold bg-wine/10 text-wine px-2 py-0.5 rounded-full capitalize">
                                {b.classMode} mode
                              </span>
                            )}
                            {b.subjectFocus && (
                              <span className="text-[11px] font-semibold bg-cream border border-ink/15 px-2 py-0.5 rounded-full">
                                {b.subjectFocus}
                              </span>
                            )}
                            {b.schedulePreference && (
                              <span className="text-[11px] text-ink/65 bg-white border border-ink/10 px-2 py-0.5 rounded-full">
                                {b.schedulePreference}
                              </span>
                            )}
                          </div>
                        )}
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
                          <>
                            <div className="rounded-xl bg-cream/80 border border-ink/10 p-3">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-wine mb-2">
                                Pre-Completion Safety &amp; Quality Checklist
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

                            {/* Optional Before/After Photos for Service Passport */}
                            <div className="rounded-xl bg-white/75 border border-ink/10 p-3 grid sm:grid-cols-2 gap-2.5 text-xs">
                              <div>
                                <label className="font-bold text-[11px] text-ink/70 block mb-1">
                                  Optional Before Photo (Passport)
                                </label>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    try {
                                      const dataUrl = await compressImageFileToDataUrl(file);
                                      setProviderBeforePhotos((p) => ({ ...p, [b.id]: dataUrl }));
                                    } catch (err) {
                                      onToast((err as Error).message);
                                    }
                                  }}
                                  className="block w-full text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="font-bold text-[11px] text-ink/70 block mb-1">
                                  Optional After Photo (Passport)
                                </label>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    try {
                                      const dataUrl = await compressImageFileToDataUrl(file);
                                      setProviderAfterPhotos((p) => ({ ...p, [b.id]: dataUrl }));
                                    } catch (err) {
                                      onToast((err as Error).message);
                                    }
                                  }}
                                  className="block w-full text-[11px]"
                                />
                              </div>
                            </div>
                          </>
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
                                  beforePhotoUrl:
                                    nextAction[0] === 'completed'
                                      ? providerBeforePhotos[b.id] || undefined
                                      : undefined,
                                  afterPhotoUrl:
                                    nextAction[0] === 'completed'
                                      ? providerAfterPhotos[b.id] || undefined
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
                    <div className="font-bold flex items-center gap-2">
                      <span>{b.referenceCode} · {b.serviceTitle}</span>
                      {(b.isEmergency || b.urgency === 'emergency') && (
                        <span className="bg-red-700 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                          EMERGENCY
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-ink/55">
                      {b.scheduledDate} {b.scheduledSlot} · {b.address}
                      {b.classMode ? ` · ${b.classMode} tuition` : ''}
                    </div>
                  </div>
                  <Badge status={b.status}>{STATUS_LABELS[b.status]}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="grid lg:grid-cols-2 gap-4 mt-5">
          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-lg">Specialist Capabilities</h3>
              <button
                type="button"
                onClick={() => setPg('verify')}
                className="text-xs font-bold text-wine hover:underline"
              >
                CNIC &amp; Verification →
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-ink/10">
                <span className="text-ink/55">Primary Specialty</span>
                <span className="font-bold text-ink">{user.specialty || 'Home & Field Specialist'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-ink/10">
                <span className="text-ink/55">City Coverage</span>
                <span className="font-bold text-ink">{user.city || 'Karachi'}</span>
              </div>
              {user.subjects && user.subjects.length > 0 && (
                <div className="py-1.5 border-b border-ink/10">
                  <div className="text-ink/55 mb-1.5">Subjects / Focus</div>
                  <div className="flex flex-wrap gap-1.5">
                    {user.subjects.map((sub) => (
                      <span
                        key={sub}
                        className="bg-wine/10 text-wine font-bold px-2.5 py-0.5 rounded-full text-[11px]"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {user.classModes && user.classModes.length > 0 && (
                <div className="flex justify-between py-1.5">
                  <span className="text-ink/55">Teaching Modes</span>
                  <span className="font-bold capitalize text-ink">{user.classModes.join(' & ')}</span>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-lg">Recent Client Reviews</h3>
              <button
                type="button"
                onClick={() => setPg('reviews')}
                className="text-xs font-bold text-wine hover:underline"
              >
                View all ({providerReviews.length}) →
              </button>
            </div>
            {providerReviews.length === 0 ? (
              <p className="text-xs text-ink/55 py-6 text-center">
                No reviews published yet. Ratings from your completed jobs appear here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {providerReviews.slice(0, 3).map((r) => (
                  <div key={r.id} className="rounded-xl bg-white/80 border border-ink/10 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-ink">{r.customerName}</span>
                      <span className="font-mono font-bold text-amber-600">{r.rating}.0 ★</span>
                    </div>
                    <p className="text-ink/70 italic mt-1 line-clamp-2">&ldquo;{r.comment}&rdquo;</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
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
