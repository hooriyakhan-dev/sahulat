import { useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  Download,
  Edit3,
  Eye,
  FolderKanban,
  Landmark,
  LayoutGrid,
  Lock,
  MapPin,
  Megaphone,
  MessageSquareWarning,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Star,
  Ticket,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  AdminOverviewData,
  ApprovalStatus,
  AuditLogEntry,
  BookingRecord,
  BookingStatus,
  ComplaintRecord,
  ComplaintStatus,
  PublicUser,
  ServiceCategory,
  ServiceItem,
} from '../types/sahulat';
import { formatPKR } from './SahulatDefs';

interface AdminConsoleProps {
  user: PublicUser;
  token: string;
  pg: string;
  setPg: (pg: string) => void;
  adminData: AdminOverviewData;
  bookings: BookingRecord[];
  onRefreshAll: () => Promise<void>;
  onToast: (msg: string) => void;
}

const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  en_route: 'On the Way',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STAGE_ORDER: BookingStatus[] = [
  'pending',
  'confirmed',
  'en_route',
  'in_progress',
  'completed',
  'cancelled',
];

const STATUS_SURFACE: Record<string, string> = {
  pending: 'bg-amber-500/15 text-amber-900 border-amber-500/30',
  confirmed: 'bg-sky-500/15 text-sky-900 border-sky-500/30',
  en_route: 'bg-indigo-500/15 text-indigo-900 border-indigo-500/30',
  in_progress: 'bg-wine/15 text-wine border-wine/30',
  completed: 'bg-emerald-600/15 text-emerald-900 border-emerald-600/30',
  cancelled: 'bg-ink/10 text-ink/70 border-ink/15',
  approved: 'bg-emerald-600/15 text-emerald-900 border-emerald-600/30',
  suspended: 'bg-red-600/15 text-red-900 border-red-600/30',
  open: 'bg-amber-500/15 text-amber-900 border-amber-500/30',
  investigating: 'bg-sky-500/15 text-sky-900 border-sky-500/30',
  resolved: 'bg-emerald-600/15 text-emerald-900 border-emerald-600/30',
  dismissed: 'bg-ink/10 text-ink/70 border-ink/15',
};

function StatusTag({ status, label }: { status: string; label?: string }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg border text-[11px] font-bold capitalize whitespace-nowrap ${
        STATUS_SURFACE[status] || 'bg-cream text-ink border-ink/15'
      }`}
    >
      {label ?? status}
    </span>
  );
}

function GlassPanel({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`glass-surface rounded-3xl p-5 md:p-6 ${className}`}>{children}</div>;
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

const ADMIN_SECTIONS = [
  { id: 'dash', label: 'Overview', Icon: LayoutGrid },
  { id: 'provs', label: 'Providers', Icon: Wrench },
  { id: 'users', label: 'Customers', Icon: Users },
  { id: 'allb', label: 'Dispatch', Icon: Ticket },
  { id: 'svcs', label: 'Services', Icon: FolderKanban },
  { id: 'complaints', label: 'Complaints', Icon: MessageSquareWarning },
  { id: 'reviews', label: 'Reviews & Categories', Icon: Star },
  { id: 'finance', label: 'Finance & Broadcast', Icon: Landmark },
  { id: 'audit', label: 'Security Audit', Icon: Lock },
] as const;

export function AdminConsole({
  token,
  pg,
  setPg,
  adminData,
  bookings,
  onRefreshAll,
  onToast,
}: AdminConsoleProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState<'All' | 'Karachi' | 'Lahore' | 'Islamabad'>('All');
  const [busyId, setBusyId] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Analytics toggle
  const [chartMetric, setChartMetric] = useState<'revenue' | 'bookings'>('revenue');

  // Providers state
  const [provFilter, setProvFilter] = useState<'all' | ApprovalStatus>('all');
  const [inspectProvider, setInspectProvider] = useState<PublicUser | null>(null);
  const [editProvCity, setEditProvCity] = useState('Karachi');
  const [editProvSpecialty, setEditProvSpecialty] = useState('');

  // Customers & wallet adjustment state
  const [custFilter, setCustFilter] = useState<'all' | 'approved' | 'suspended'>('all');
  const [walletTarget, setWalletTarget] = useState<PublicUser | null>(null);
  const [walletDelta, setWalletDelta] = useState(1000);
  const [walletReason, setWalletReason] = useState('Customer support goodwill credit');

  // Bookings state
  const [bookStatusFilter, setBookStatusFilter] = useState<'all' | BookingStatus>('all');
  const [inspectBooking, setInspectBooking] = useState<BookingRecord | null>(null);
  const [confirmRefundId, setConfirmRefundId] = useState<string | null>(null);

  // Services catalog create/edit state
  const [svcCatFilter, setSvcCatFilter] = useState<'All' | ServiceCategory>('All');
  const [newSvcTitle, setNewSvcTitle] = useState('');
  const [newSvcCat, setNewSvcCat] = useState<ServiceCategory>('Home Care');
  const [newSvcPrice, setNewSvcPrice] = useState(2500);
  const [newSvcDuration, setNewSvcDuration] = useState(60);
  const [newSvcSummary, setNewSvcSummary] = useState('');
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [editSvcForm, setEditSvcForm] = useState({
    title: '',
    category: 'Home Care' as ServiceCategory,
    basePrice: 2000,
    durationMins: 60,
    summary: '',
    featured: false,
    active: true,
  });
  const [confirmDeleteSvcId, setConfirmDeleteSvcId] = useState<string | null>(null);

  // Finance & broadcast state
  const [broadcastAudience, setBroadcastAudience] = useState<'all' | 'customer' | 'provider'>('all');
  const [broadcastMsg, setBroadcastMsg] = useState('');

  // Complaints & Reviews moderation state
  const [compFilter, setCompFilter] = useState<'all' | ComplaintStatus>('all');
  const [compStatusDrafts, setCompStatusDrafts] = useState<Record<string, ComplaintStatus>>({});
  const [compNoteDrafts, setCompNoteDrafts] = useState<Record<string, string>>({});
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);

  // Audit filters
  const [auditRoleFilter, setAuditRoleFilter] = useState<'all' | 'admin' | 'provider' | 'customer'>('all');
  const [auditTargetFilter, setAuditTargetFilter] = useState<'all' | AuditLogEntry['targetType']>('all');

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

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshAll();
      onToast('Live marketplace metrics synced');
    } finally {
      setRefreshing(false);
    }
  };

  const q = searchQuery.toLowerCase().trim();

  const cityScopedBookings = useMemo(
    () => bookings.filter((b) => cityFilter === 'All' || (b.city || 'Karachi') === cityFilter),
    [bookings, cityFilter]
  );

  const cityScopedProviders = useMemo(
    () => adminData.providers.filter((p) => cityFilter === 'All' || (p.city || 'Karachi') === cityFilter),
    [adminData.providers, cityFilter]
  );

  const cityScopedCustomers = useMemo(
    () => adminData.customers.filter((c) => cityFilter === 'All' || (c.city || 'Karachi') === cityFilter),
    [adminData.customers, cityFilter]
  );

  const activeSectionMeta =
    ADMIN_SECTIONS.find((s) => s.id === pg) || ADMIN_SECTIONS[0];

  const approvedProviders = adminData.providers.filter((p) => p.approvalStatus === 'approved');
  const pendingProvidersList = adminData.providers.filter((p) => p.approvalStatus === 'pending');

  const stageCounts = useMemo(() => {
    const map: Record<BookingStatus, number> = {
      pending: 0,
      confirmed: 0,
      en_route: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const b of cityScopedBookings) {
      map[b.status] = (map[b.status] || 0) + 1;
    }
    return map;
  }, [cityScopedBookings]);

  const categoryBreakdown = useMemo(() => {
    if (adminData.categoryBreakdown && cityFilter === 'All') {
      return adminData.categoryBreakdown;
    }
    const cats: ServiceCategory[] = [
      'Home Care',
      'Clinical Health',
      'Sanitization',
      'Education & Tuition',
    ];
    return cats.map((category) => {
      const catBooks = cityScopedBookings.filter((b) => b.serviceCategory === category);
      const completed = catBooks.filter((b) => b.status === 'completed');
      return {
        category,
        bookings: catBooks.length,
        revenue: completed.reduce((s, b) => s + b.totalPrice, 0),
        activeServices: adminData.services.filter((s) => s.category === category && s.active).length,
      };
    });
  }, [adminData.categoryBreakdown, adminData.services, cityFilter, cityScopedBookings]);

  const cityBreakdown = adminData.cityBreakdown || [
    { city: 'Karachi', bookings: 0, revenue: 0, providers: 0, customers: 0 },
    { city: 'Lahore', bookings: 0, revenue: 0, providers: 0, customers: 0 },
    { city: 'Islamabad', bookings: 0, revenue: 0, providers: 0, customers: 0 },
  ];

  const openEditService = (svc: ServiceItem) => {
    setEditingService(svc);
    setEditSvcForm({
      title: svc.title,
      category: svc.category,
      basePrice: svc.basePrice,
      durationMins: svc.durationMins,
      summary: svc.summary,
      featured: svc.featured,
      active: svc.active,
    });
  };

  const openInspectProvider = (prov: PublicUser) => {
    setInspectProvider(prov);
    setEditProvCity(prov.city || 'Karachi');
    setEditProvSpecialty(prov.specialty || '');
  };

  return (
    <div className="grid lg:grid-cols-12 gap-5 items-start">
      {/* Left Frosted Glass Command Rail */}
      <aside className="lg:col-span-3 xl:col-span-3 glass-surface-strong rounded-3xl p-4 lg:sticky lg:top-24 space-y-4">
        <div className="px-2 pt-1 pb-3 border-b border-ink/10">
          <div className="text-[11px] font-bold tracking-wider text-wine uppercase">
            Admin Command
          </div>
          <div className="font-display font-extrabold text-lg text-ink mt-0.5">
            Marketplace Console
          </div>
          <div className="text-xs text-ink/55 mt-0.5">
            Karachi · Lahore · Islamabad
          </div>
        </div>

        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {ADMIN_SECTIONS.map(({ id, label, Icon }) => {
            const active = pg === id || (pg === 'home' && id === 'dash');
            const badgeCount =
              id === 'provs'
                ? adminData.kpis.pendingProviders
                : id === 'allb'
                  ? adminData.kpis.activeJobs
                  : id === 'complaints'
                    ? adminData.kpis.openComplaints || 0
                    : 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setPg(id)}
                className={`relative flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
                  active ? 'text-cream' : 'text-ink/75 hover:text-wine hover:bg-white/60'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-rail-active"
                    className="absolute inset-0 rounded-2xl bg-gradient-to-r from-wine to-wined shadow-md -z-10"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </span>
                {badgeCount > 0 && (
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                      active ? 'bg-white/20 text-cream' : 'bg-wine/10 text-wine'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block pt-3 border-t border-ink/10 space-y-2">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `sahulat-bookings-${new Date().toISOString().slice(0, 10)}.csv`,
                ['Reference', 'Service', 'Category', 'Customer', 'Provider', 'City', 'Status', 'Payment', 'Total PKR', 'Date'],
                bookings.map((b) => [
                  b.referenceCode,
                  b.serviceTitle,
                  b.serviceCategory,
                  b.customerName,
                  b.providerName || 'Unclaimed',
                  b.city,
                  b.status,
                  b.payMethod,
                  b.totalPrice,
                  b.scheduledDate,
                ])
              )
            }
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-ink/15 bg-white/65 hover:border-wine text-ink text-xs font-bold py-2.5 transition"
          >
            <Download className="w-3.5 h-3.5 text-wine" />
            <span>Export Bookings CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setPg('finance')}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-ink text-cream text-xs font-bold py-2.5 hover:bg-wine transition"
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Send Announcement</span>
          </button>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="lg:col-span-9 xl:col-span-9 space-y-5 min-w-0">
        {/* Contextual Glass Top Filter Bar */}
        <div className="glass-surface rounded-2xl p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-ink/55 font-medium">
              Admin Command <span aria-hidden="true">/</span>{' '}
              <span className="text-wine font-bold">{activeSectionMeta.label}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-ink/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, name, trade..."
                className="w-full rounded-xl border border-ink/12 bg-white/75 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-wine"
                aria-label="Search admin records"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/55 border border-ink/10">
              {(['All', 'Karachi', 'Lahore', 'Islamabad'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCityFilter(c)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap shrink-0 ${
                    cityFilter === c ? 'bg-wine text-cream shadow-xs' : 'text-ink/70 hover:text-wine'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="w-8 h-8 rounded-xl border border-ink/12 bg-white/75 hover:border-wine grid place-items-center text-ink transition"
              title="Refresh data"
              aria-label="Refresh admin metrics"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-wine' : ''}`} />
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={pg}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5"
          >
            {/* ===================================================== */}
            {/* 1. OVERVIEW & ANALYTICS                               */}
            {/* ===================================================== */}
            {(pg === 'dash' || pg === 'home') && (
              <>
                {/* 6 KPI Grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
                  {[
                    {
                      Icon: TrendingUp,
                      label: 'Gross Marketplace Volume',
                      value: formatPKR(adminData.kpis.grossVolume),
                      sub: `${adminData.kpis.completedCount} settled orders`,
                    },
                    {
                      Icon: DollarSign,
                      label: 'Platform Commission (10%)',
                      value: formatPKR(adminData.kpis.commissionEarned),
                      sub: `Avg ticket ${formatPKR(adminData.kpis.avgOrderValue || 0)}`,
                    },
                    {
                      Icon: Activity,
                      label: 'Active Dispatches',
                      value: adminData.kpis.activeJobs,
                      sub: `${adminData.kpis.totalBookings} lifetime bookings`,
                    },
                    {
                      Icon: ShieldAlert,
                      label: 'Pending CNIC Reviews',
                      value: adminData.kpis.pendingProviders,
                      sub: `${adminData.kpis.approvedProviders} verified pros live`,
                    },
                    {
                      Icon: CheckCircle2,
                      label: 'Completion Rate',
                      value: `${adminData.kpis.completionRate ?? 100}%`,
                      sub: `${adminData.kpis.cancelledCount ?? 0} cancelled total`,
                    },
                    {
                      Icon: Wallet,
                      label: 'Customer Wallet Float',
                      value: formatPKR(adminData.kpis.totalWalletLiability || 0),
                      sub: `${adminData.kpis.totalCustomers} customer accounts`,
                    },
                  ].map((kpi, idx) => (
                    <motion.div
                      key={kpi.label}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: idx * 0.04 }}
                      whileHover={{ y: -3 }}
                      className="glass-surface rounded-2xl p-4 sm:p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-9 h-9 rounded-xl bg-wine/10 text-wine grid place-items-center shrink-0">
                          <kpi.Icon className="w-4 h-4" />
                        </span>
                        <span className="text-[11px] font-medium text-ink/50 text-right truncate">
                          {kpi.sub}
                        </span>
                      </div>
                      <div className="font-display font-extrabold text-2xl text-ink mt-3 tabular-nums">
                        {kpi.value}
                      </div>
                      <div className="text-xs font-semibold text-ink/65 mt-0.5">{kpi.label}</div>
                    </motion.div>
                  ))}
                </div>

                {/* Live Dispatch Funnel Strip */}
                <GlassPanel>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="font-display font-bold text-lg text-ink">
                        Live Dispatch Pipeline Funnel
                      </h3>
                      <p className="text-xs text-ink/60">
                        Click any stage to filter the Dispatch Board directly
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBookStatusFilter('all');
                        setPg('allb');
                      }}
                      className="text-xs font-bold text-wine hover:underline whitespace-nowrap shrink-0"
                    >
                      Open Dispatch Board →
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {STAGE_ORDER.map((stage) => {
                      const count = stageCounts[stage] || 0;
                      const pct =
                        cityScopedBookings.length > 0
                          ? Math.round((count / cityScopedBookings.length) * 100)
                          : 0;
                      return (
                        <button
                          key={stage}
                          type="button"
                          onClick={() => {
                            setBookStatusFilter(stage);
                            setPg('allb');
                          }}
                          className="text-left rounded-2xl border border-ink/10 bg-white/55 hover:border-wine p-3 transition group"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <StatusTag status={stage} label={STATUS_LABELS[stage]} />
                          </div>
                          <div className="font-mono font-bold text-2xl text-ink mt-2 tabular-nums">
                            {count}
                          </div>
                          <div className="mt-2 h-1.5 rounded-full bg-ink/10 overflow-hidden">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: Math.max(0.08, pct / 100) }}
                              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                              style={{ transformOrigin: 'left' }}
                              className="h-full bg-wine rounded-full"
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </GlassPanel>

                {/* Analytics Charts: Division Mix & City Coverage */}
                <div className="grid lg:grid-cols-12 gap-5">
                  <GlassPanel className="lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                      <div>
                        <h3 className="font-display font-bold text-lg text-ink">
                          Service Division Performance
                        </h3>
                        <p className="text-xs text-ink/60">
                          Comparison across Home Care, Clinical Health, Sanitization &amp; Education &amp; Tuition
                        </p>
                      </div>
                      <div className="flex items-center gap-1 p-1 rounded-xl bg-white/60 border border-ink/10">
                        {(['revenue', 'bookings'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setChartMetric(m)}
                            className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition ${
                              chartMetric === m ? 'bg-wine text-cream' : 'text-ink/65'
                            }`}
                          >
                            {m === 'revenue' ? 'Revenue' : 'Volume'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      {(() => {
                        const maxVal = Math.max(
                          1,
                          ...categoryBreakdown.map((c) =>
                            chartMetric === 'revenue' ? c.revenue : c.bookings
                          )
                        );
                        return categoryBreakdown.map((item, idx) => {
                          const val = chartMetric === 'revenue' ? item.revenue : item.bookings;
                          const ratio = val / maxVal;
                          return (
                            <div key={item.category} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-ink">{item.category}</span>
                                <span className="text-ink/65 font-mono tabular-nums">
                                  {chartMetric === 'revenue'
                                    ? formatPKR(item.revenue)
                                    : `${item.bookings} bookings`}{' '}
                                  <span aria-hidden="true">·</span> {item.activeServices} active trades
                                </span>
                              </div>
                              <div className="h-3.5 rounded-full bg-cream border border-ink/10 overflow-hidden">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: Math.max(0.04, ratio) }}
                                  transition={{
                                    duration: 0.65,
                                    delay: idx * 0.08,
                                    ease: [0.16, 1, 0.3, 1],
                                  }}
                                  style={{ transformOrigin: 'left' }}
                                  className="h-full rounded-full bg-gradient-to-r from-wine to-gold"
                                />
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>

                    <div className="mt-6 pt-5 border-t border-ink/10">
                      <div className="text-xs font-bold text-ink/70 mb-3">
                        Top Requested Trades
                      </div>
                      <div className="space-y-2.5">
                        {(() => {
                          const svcCounts = adminData.services.slice(0, 5).map((s) => ({
                            svc: s,
                            count: cityScopedBookings.filter((b) => b.serviceId === s.id).length,
                          }));
                          const maxSvc = Math.max(1, ...svcCounts.map((x) => x.count));
                          return svcCounts.map(({ svc, count }) => (
                            <div key={svc.id} className="flex items-center gap-3 text-xs">
                              <span className="w-44 truncate font-semibold text-ink/85">{svc.title}</span>
                              <div className="flex-1 h-2 rounded-full bg-ink/10 overflow-hidden">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: Math.max(0.03, count / maxSvc) }}
                                  transition={{ duration: 0.55 }}
                                  style={{ transformOrigin: 'left' }}
                                  className="h-full bg-wine rounded-full"
                                />
                              </div>
                              <span className="w-8 text-right font-mono font-bold tabular-nums">
                                {count}
                              </span>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  </GlassPanel>

                  {/* City Expansion Matrix */}
                  <GlassPanel className="lg:col-span-5 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display font-bold text-lg text-ink">
                        Regional City Telemetry
                      </h3>
                      <p className="text-xs text-ink/60 mb-4">
                        Active demand, revenue &amp; verified supply by city
                      </p>

                      <div className="space-y-3">
                        {cityBreakdown.map((row) => (
                          <div
                            key={row.city}
                            className="rounded-2xl bg-white/60 border border-ink/10 p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-display font-bold text-sm text-ink">
                                <MapPin className="w-3.5 h-3.5 text-wine" />
                                <span>{row.city}</span>
                              </span>
                              <span className="font-mono font-bold text-xs text-wine tabular-nums">
                                {formatPKR(row.revenue)}
                              </span>
                            </div>
                            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-ink/60 font-mono tabular-nums">
                              <span>{row.bookings} bookings</span>
                              <span aria-hidden="true">·</span>
                              <span>{row.providers} pros</span>
                              <span aria-hidden="true">·</span>
                              <span>{row.customers} customers</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-ink/10 flex items-center justify-between text-xs">
                      <span className="text-ink/60 font-medium">Active Services Live</span>
                      <button
                        type="button"
                        onClick={() => setPg('svcs')}
                        className="font-bold text-wine hover:underline"
                      >
                        Manage {adminData.kpis.activeServices} catalog trades →
                      </button>
                    </div>
                  </GlassPanel>
                </div>

                {/* Pending Verifications & Recent Security Events */}
                <div className="grid lg:grid-cols-2 gap-5">
                  <GlassPanel>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-display font-bold text-lg">Pending Provider Approvals</h3>
                      <button
                        type="button"
                        onClick={() => setPg('provs')}
                        className="text-xs font-bold text-wine hover:underline"
                      >
                        Manage all →
                      </button>
                    </div>
                    {pendingProvidersList.length === 0 ? (
                      <div className="py-6 text-center text-xs text-ink/55">
                        All provider CNIC submissions have been reviewed.
                      </div>
                    ) : (
                      <div className="divide-y divide-ink/10">
                        {pendingProvidersList.slice(0, 5).map((p) => (
                          <div key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                            <div className="min-w-0">
                              <div className="font-bold truncate">{p.name}</div>
                              <div className="text-xs text-ink/60 truncate">
                                {p.specialty} <span aria-hidden="true">·</span> {p.city} <span aria-hidden="true">·</span>{' '}
                                <span className="font-mono">{p.cnic || 'No CNIC'}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => openInspectProvider(p)}
                                className="border border-ink/15 bg-white/70 rounded-xl px-2.5 py-1 text-xs font-bold"
                              >
                                Inspect
                              </button>
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() =>
                                  runAction(p.id, async () => {
                                    await api.updateProviderApproval(token, p.id, 'approved');
                                    await onRefreshAll();
                                    onToast(`${p.name} approved for dispatch`);
                                  })
                                }
                                className="bg-wine text-cream rounded-xl px-3 py-1 text-xs font-bold"
                              >
                                Approve
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </GlassPanel>

                  <GlassPanel>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-display font-bold text-lg">Recent Governance Log</h3>
                      <button
                        type="button"
                        onClick={() => setPg('audit')}
                        className="text-xs font-bold text-wine hover:underline"
                      >
                        Full audit →
                      </button>
                    </div>
                    <div className="divide-y divide-ink/10">
                      {adminData.auditLogs.slice(0, 5).map((log) => (
                        <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <div className="font-mono font-bold text-wine">{log.action}</div>
                            <div className="text-ink/70 truncate mt-0.5">{log.details}</div>
                          </div>
                          <span className="font-mono text-[11px] text-ink/50 shrink-0 tabular-nums">
                            {new Date(log.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      ))}
                      {adminData.auditLogs.length === 0 && (
                        <p className="py-6 text-center text-xs text-ink/55">No audit entries logged yet.</p>
                      )}
                    </div>
                  </GlassPanel>
                </div>
              </>
            )}

            {/* ===================================================== */}
            {/* 2. PROVIDERS & CNIC GOVERNANCE                        */}
            {/* ===================================================== */}
            {pg === 'provs' && (
              <GlassPanel>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-display font-bold text-xl">Provider Onboarding &amp; CNIC Governance</h3>
                    <p className="text-xs text-ink/60">
                      Review 13-digit CNIC verification, specialty assignment, and dispatch eligibility
                    </p>
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white/60 border border-ink/10">
                    {(['all', 'pending', 'approved', 'suspended'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setProvFilter(f)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition whitespace-nowrap ${
                          provFilter === f ? 'bg-wine text-cream' : 'text-ink/70 hover:text-wine'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const filtered = cityScopedProviders.filter((p) => {
                    const matchStatus = provFilter === 'all' || p.approvalStatus === provFilter;
                    const text = `${p.name} ${p.email} ${p.specialty || ''} ${p.cnic || ''} ${p.city || ''}`.toLowerCase();
                    return matchStatus && (!q || text.includes(q));
                  });
                  return (
                    <div className="ov">
                      <table className="w-full text-sm min-w-[740px]">
                        <thead>
                          <tr className="text-left text-xs text-ink/55 border-b border-ink/10">
                            <th className="py-2.5">Specialist</th>
                            <th>Trade Specialty</th>
                            <th>CNIC</th>
                            <th>City</th>
                            <th>Jobs</th>
                            <th>Status</th>
                            <th className="text-right">Controls</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map((p) => {
                            const doneCount = bookings.filter(
                              (b) => b.providerId === p.id && b.status === 'completed'
                            ).length;
                            return (
                              <tr key={p.id} className="border-b border-ink/10 last:border-0 hover:bg-white/40 transition-colors">
                                <td className="py-3">
                                  <div className="font-bold text-ink">{p.name}</div>
                                  <div className="text-[11px] text-ink/55">{p.email}</div>
                                </td>
                                <td className="max-w-[200px] truncate text-xs">{p.specialty || '—'}</td>
                                <td className="font-mono text-xs tabular-nums">{p.cnic || '—'}</td>
                                <td className="text-xs">{p.city || 'Karachi'}</td>
                                <td className="font-mono text-xs tabular-nums">{doneCount}</td>
                                <td>
                                  <StatusTag status={p.approvalStatus} />
                                </td>
                                <td className="text-right space-x-1.5 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => openInspectProvider(p)}
                                    className="inline-flex items-center gap-1 border border-ink/15 bg-white/70 rounded-lg px-2.5 py-1 text-xs font-bold hover:border-wine"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>Inspect</span>
                                  </button>
                                  {p.approvalStatus !== 'approved' && (
                                    <button
                                      type="button"
                                      disabled={busyId === p.id}
                                      onClick={() =>
                                        runAction(p.id, async () => {
                                          await api.updateProviderApproval(token, p.id, 'approved');
                                          await onRefreshAll();
                                          onToast(`${p.name} approved`);
                                        })
                                      }
                                      className="bg-wine text-cream rounded-lg px-3 py-1 text-xs font-bold"
                                    >
                                      Approve
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={busyId === p.id}
                                    onClick={() =>
                                      runAction(p.id, async () => {
                                        await api.toggleUserBlock(token, p.id);
                                        await onRefreshAll();
                                        onToast(`${p.name} status updated`);
                                      })
                                    }
                                    className="border border-ink/20 rounded-lg px-2.5 py-1 text-xs font-bold"
                                  >
                                    {p.approvalStatus === 'suspended' ? 'Unblock' : 'Suspend'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                          {filtered.length === 0 && (
                            <tr>
                              <td colSpan={7} className="py-8 text-center text-xs text-ink/55">
                                No matching provider accounts found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </GlassPanel>
            )}

            {/* ===================================================== */}
            {/* 3. CUSTOMERS & WALLET ADJUSTMENTS                     */}
            {/* ===================================================== */}
            {pg === 'users' && (
              <GlassPanel>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-display font-bold text-xl">Customer Accounts &amp; Wallet Controls</h3>
                    <p className="text-xs text-ink/60">
                      Issue goodwill wallet credits, audit spend history, or manage account access
                    </p>
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white/60 border border-ink/10">
                    {(['all', 'approved', 'suspended'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setCustFilter(f)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition whitespace-nowrap ${
                          custFilter === f ? 'bg-wine text-cream' : 'text-ink/70 hover:text-wine'
                        }`}
                      >
                        {f === 'approved' ? 'Active' : f}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const filtered = cityScopedCustomers.filter((u) => {
                    const matchStatus = custFilter === 'all' || u.approvalStatus === custFilter;
                    const text = `${u.name} ${u.email} ${u.phone} ${u.city || ''}`.toLowerCase();
                    return matchStatus && (!q || text.includes(q));
                  });
                  return (
                    <div className="ov">
                      <table className="w-full text-sm min-w-[700px]">
                        <thead>
                          <tr className="text-left text-xs text-ink/55 border-b border-ink/10">
                            <th className="py-2.5">Customer</th>
                            <th>City</th>
                            <th>Phone</th>
                            <th>Bookings</th>
                            <th className="text-right">Wallet Balance</th>
                            <th>Status</th>
                            <th className="text-right">Governance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map((u) => {
                            const orderCount = bookings.filter((b) => b.customerId === u.id).length;
                            return (
                              <tr key={u.id} className="border-b border-ink/10 last:border-0 hover:bg-white/40 transition-colors">
                                <td className="py-3">
                                  <div className="font-bold">{u.name}</div>
                                  <div className="text-[11px] text-ink/55">{u.email}</div>
                                </td>
                                <td className="text-xs">{u.city || '—'}</td>
                                <td className="font-mono text-xs tabular-nums">{u.phone}</td>
                                <td className="font-mono text-xs tabular-nums">{orderCount}</td>
                                <td className="text-right font-mono font-bold text-wine tabular-nums">
                                  {formatPKR(u.walletBalance)}
                                </td>
                                <td>
                                  <StatusTag status={u.approvalStatus} label={u.approvalStatus === 'approved' ? 'Active' : 'Blocked'} />
                                </td>
                                <td className="text-right space-x-1.5 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setWalletTarget(u);
                                      setWalletDelta(1000);
                                      setWalletReason('Customer support goodwill credit');
                                    }}
                                    className="inline-flex items-center gap-1 bg-wine text-cream rounded-lg px-2.5 py-1 text-xs font-bold"
                                  >
                                    <Wallet className="w-3 h-3" />
                                    <span>Adjust Wallet</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyId === u.id}
                                    onClick={() =>
                                      runAction(u.id, async () => {
                                        await api.toggleUserBlock(token, u.id);
                                        await onRefreshAll();
                                        onToast(`Updated ${u.name}`);
                                      })
                                    }
                                    className="border border-ink/20 rounded-lg px-2.5 py-1 text-xs font-bold"
                                  >
                                    {u.approvalStatus === 'suspended' ? 'Unblock' : 'Block'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                          {filtered.length === 0 && (
                            <tr>
                              <td colSpan={7} className="py-8 text-center text-xs text-ink/55">
                                No matching customers found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </GlassPanel>
            )}

            {/* ===================================================== */}
            {/* 4. DISPATCH & BOOKING OVERRIDES                       */}
            {/* ===================================================== */}
            {pg === 'allb' && (
              <GlassPanel>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-display font-bold text-xl">Master Dispatch &amp; Booking Overrides</h3>
                    <p className="text-xs text-ink/60">
                      Reassign specialists, inspect verification PINs, override stages, or trigger wallet refunds
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        `sahulat-dispatch-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['Reference', 'Customer', 'Provider', 'Service', 'City', 'Stage', 'Urgency', 'Payment', 'Total PKR'],
                        cityScopedBookings.map((b) => [
                          b.referenceCode,
                          b.customerName,
                          b.providerName || 'Unclaimed',
                          b.serviceTitle,
                          b.city,
                          STATUS_LABELS[b.status],
                          b.urgency,
                          b.payMethod,
                          b.totalPrice,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-ink/15 bg-white/75 px-3 py-1.5 text-xs font-bold hover:border-wine"
                  >
                    <Download className="w-3.5 h-3.5 text-wine" />
                    <span>Export CSV</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-white/60 border border-ink/10 mb-4">
                  {(['all', ...STAGE_ORDER] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setBookStatusFilter(st)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition whitespace-nowrap ${
                        bookStatusFilter === st ? 'bg-wine text-cream' : 'text-ink/70 hover:text-wine'
                      }`}
                    >
                      {st === 'all' ? 'All Bookings' : STATUS_LABELS[st]}
                    </button>
                  ))}
                </div>

                {(() => {
                  const filtered = cityScopedBookings.filter((b) => {
                    const matchStage = bookStatusFilter === 'all' || b.status === bookStatusFilter;
                    const text = `${b.referenceCode} ${b.customerName} ${b.providerName || ''} ${b.serviceTitle} ${b.address}`.toLowerCase();
                    return matchStage && (!q || text.includes(q));
                  });
                  return (
                    <div className="ov">
                      <table className="w-full text-sm min-w-[820px]">
                        <thead>
                          <tr className="text-left text-xs text-ink/55 border-b border-ink/10">
                            <th className="py-2.5">Ref</th>
                            <th>Customer &amp; City</th>
                            <th>Service</th>
                            <th>Specialist</th>
                            <th className="text-right">Total</th>
                            <th>Stage</th>
                            <th className="text-right">Override / Inspect</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map((b) => (
                            <tr key={b.id} className="border-b border-ink/10 last:border-0 hover:bg-white/40 transition-colors">
                              <td className="py-3 font-mono font-bold text-wine tabular-nums">
                                <div>{b.referenceCode}</div>
                                {(b.isEmergency || b.urgency === 'emergency') && (
                                  <span className="inline-flex items-center gap-0.5 mt-0.5 px-1.5 py-0.5 rounded bg-red-700 text-white text-[9px] font-bold">
                                    <AlertTriangle className="w-2.5 h-2.5" />
                                    EMERGENCY
                                  </span>
                                )}
                              </td>
                              <td>
                                <div className="font-semibold">{b.customerName}</div>
                                <div className="text-[11px] text-ink/55">{b.city}</div>
                              </td>
                              <td className="max-w-[190px] truncate text-xs font-medium">
                                {b.serviceTitle}
                              </td>
                              <td>
                                {b.status !== 'completed' && b.status !== 'cancelled' && approvedProviders.length > 0 ? (
                                  <select
                                    value={b.providerId || ''}
                                    disabled={busyId === b.id}
                                    onChange={(e) => {
                                      const providerId = e.target.value;
                                      if (!providerId) return;
                                      runAction(b.id, async () => {
                                        await api.updateBookingStatus(token, b.id, { providerId });
                                        await onRefreshAll();
                                        onToast(`Assigned specialist for ${b.referenceCode}`);
                                      });
                                    }}
                                    className="border border-ink/15 bg-white/80 rounded-lg px-2 py-1 text-xs max-w-[150px]"
                                    aria-label="Assign provider"
                                  >
                                    <option value="">Unclaimed…</option>
                                    {approvedProviders.map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.name}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <span className="text-xs text-ink/70">{b.providerName || 'Unclaimed'}</span>
                                )}
                              </td>
                              <td className="text-right font-mono font-bold tabular-nums">
                                {formatPKR(b.totalPrice)}
                              </td>
                              <td>
                                <StatusTag status={b.status} label={STATUS_LABELS[b.status]} />
                              </td>
                              <td className="text-right space-x-1.5 whitespace-nowrap">
                                <select
                                  value={b.status}
                                  disabled={busyId === b.id}
                                  onChange={(e) => {
                                    const nextStatus = e.target.value as BookingStatus;
                                    runAction(b.id, async () => {
                                      await api.updateBookingStatus(token, b.id, { status: nextStatus });
                                      await onRefreshAll();
                                      onToast(`${b.referenceCode} moved to ${STATUS_LABELS[nextStatus]}`);
                                    });
                                  }}
                                  className="border border-ink/15 bg-white/80 rounded-lg px-2 py-1 text-xs"
                                  aria-label="Override booking status"
                                >
                                  {STAGE_ORDER.map((st) => (
                                    <option key={st} value={st}>
                                      {STATUS_LABELS[st]}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInspectBooking(b);
                                    setConfirmRefundId(null);
                                  }}
                                  className="inline-flex items-center gap-1 border border-ink/15 bg-white/75 rounded-lg px-2.5 py-1 text-xs font-bold hover:border-wine"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Details</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                          {filtered.length === 0 && (
                            <tr>
                              <td colSpan={7} className="py-8 text-center text-xs text-ink/55">
                                No bookings match the current filter.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </GlassPanel>
            )}

            {/* ===================================================== */}
            {/* 5. FULL SERVICE CATALOG STUDIO                        */}
            {/* ===================================================== */}
            {pg === 'svcs' && (
              <div className="grid lg:grid-cols-12 gap-5 items-start">
                <GlassPanel className="lg:col-span-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-8 h-8 rounded-xl bg-wine text-cream grid place-items-center">
                      <Plus className="w-4 h-4" />
                    </span>
                    <h3 className="font-display font-bold text-lg">Publish New Trade</h3>
                  </div>

                  <div className="space-y-2.5">
                    <input
                      value={newSvcTitle}
                      onChange={(e) => setNewSvcTitle(e.target.value)}
                      placeholder="Service title"
                      className="w-full border border-ink/15 bg-white/85 rounded-xl px-3.5 py-2.5 text-sm"
                    />
                    <select
                      value={newSvcCat}
                      onChange={(e) => setNewSvcCat(e.target.value as ServiceCategory)}
                      className="w-full border border-ink/15 bg-white/85 rounded-xl px-3.5 py-2.5 text-sm"
                    >
                      <option value="Home Care">Home Care</option>
                      <option value="Clinical Health">Clinical Health</option>
                      <option value="Sanitization">Sanitization</option>
                      <option value="Education & Tuition">Education &amp; Tuition</option>
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={200}
                        value={newSvcPrice}
                        onChange={(e) => setNewSvcPrice(Number(e.target.value))}
                        placeholder="PKR Price"
                        className="border border-ink/15 bg-white/85 rounded-xl px-3 py-2 text-sm font-mono tabular-nums"
                      />
                      <input
                        type="number"
                        min={15}
                        value={newSvcDuration}
                        onChange={(e) => setNewSvcDuration(Number(e.target.value))}
                        placeholder="Mins"
                        className="border border-ink/15 bg-white/85 rounded-xl px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <textarea
                      value={newSvcSummary}
                      onChange={(e) => setNewSvcSummary(e.target.value)}
                      rows={3}
                      placeholder="Scope & included diagnostics summary..."
                      className="w-full border border-ink/15 bg-white/85 rounded-xl px-3.5 py-2.5 text-sm"
                    />
                    <button
                      type="button"
                      disabled={!newSvcTitle.trim() || !newSvcSummary.trim() || busyId === 'add_svc'}
                      onClick={() =>
                        runAction('add_svc', async () => {
                          await api.createService(token, {
                            title: newSvcTitle.trim(),
                            category: newSvcCat,
                            basePrice: newSvcPrice,
                            durationMins: newSvcDuration,
                            summary: newSvcSummary.trim(),
                          });
                          setNewSvcTitle('');
                          setNewSvcSummary('');
                          await onRefreshAll();
                          onToast('New service published to catalog');
                        })
                      }
                      className="w-full bg-wine disabled:opacity-40 text-cream font-bold rounded-xl py-2.5 text-sm"
                    >
                      {busyId === 'add_svc' ? 'Publishing...' : 'Add to Live Catalog'}
                    </button>
                  </div>
                </GlassPanel>

                <GlassPanel className="lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h3 className="font-display font-bold text-lg">
                      Catalog Governance ({adminData.services.length})
                    </h3>
                    <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/60 border border-ink/10">
                      {(['All', 'Home Care', 'Clinical Health', 'Sanitization', 'Education & Tuition'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSvcCatFilter(cat)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap ${
                            svcCatFilter === cat ? 'bg-wine text-cream' : 'text-ink/70'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-ink/10">
                    {adminData.services
                      .filter((s) => {
                        const matchCat = svcCatFilter === 'All' || s.category === svcCatFilter;
                        const matchQ = !q || `${s.title} ${s.summary}`.toLowerCase().includes(q);
                        return matchCat && matchQ;
                      })
                      .map((s) => (
                        <div key={s.id} className="flex flex-wrap justify-between items-center py-3.5 gap-3 text-sm">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-ink truncate">{s.title}</span>
                              {s.featured && (
                                <Star className="w-3.5 h-3.5 text-amber-600 fill-amber-500 shrink-0" />
                              )}
                            </div>
                            <div className="text-xs text-ink/60 mt-0.5 font-mono tabular-nums">
                              {s.category} <span aria-hidden="true">·</span> {formatPKR(s.basePrice)}{' '}
                              <span aria-hidden="true">·</span> ~{s.durationMins} mins
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditService(s)}
                              className="inline-flex items-center gap-1 border border-ink/15 bg-white/75 rounded-lg px-2.5 py-1 text-xs font-bold hover:border-wine"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === s.id}
                              onClick={() =>
                                runAction(s.id, async () => {
                                  await api.updateService(token, s.id, { featured: !s.featured });
                                  await onRefreshAll();
                                  onToast(s.featured ? 'Removed from featured' : 'Marked as featured');
                                })
                              }
                              className={`rounded-lg px-2.5 py-1 text-xs font-bold border ${
                                s.featured
                                  ? 'bg-amber-500/15 border-amber-500/35 text-amber-900'
                                  : 'border-ink/15 bg-white/60 text-ink/65'
                              }`}
                            >
                              {s.featured ? 'Featured' : 'Feature'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === s.id}
                              onClick={() =>
                                runAction(s.id, async () => {
                                  await api.updateService(token, s.id, { active: !s.active });
                                  await onRefreshAll();
                                  onToast(s.active ? 'Service paused' : 'Service activated');
                                })
                              }
                              className={`text-xs font-bold rounded-lg px-2.5 py-1 border ${
                                s.active
                                  ? 'border-emerald-600/30 text-emerald-900 bg-emerald-600/15'
                                  : 'border-ink/20 text-ink/60 bg-cream'
                              }`}
                            >
                              {s.active ? 'Active' : 'Paused'}
                            </button>
                            {confirmDeleteSvcId === s.id ? (
                              <button
                                type="button"
                                disabled={busyId === s.id}
                                onClick={() =>
                                  runAction(s.id, async () => {
                                    await api.deleteService(token, s.id);
                                    setConfirmDeleteSvcId(null);
                                    await onRefreshAll();
                                    onToast(`Deleted "${s.title}"`);
                                  })
                                }
                                className="bg-red-700 text-white rounded-lg px-2.5 py-1 text-xs font-bold"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSvcId(s.id)}
                                className="w-7 h-7 rounded-lg border border-ink/15 bg-white/60 hover:border-red-600 text-ink/60 hover:text-red-700 grid place-items-center"
                                aria-label={`Delete ${s.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </GlassPanel>
              </div>
            )}

            {/* ===================================================== */}
            {/* 6. FINANCE LEDGER & PLATFORM BROADCAST                */}
            {/* ===================================================== */}
            {pg === 'finance' && (
              <div className="space-y-5">
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="glass-surface rounded-2xl p-5">
                    <div className="text-xs font-semibold text-ink/60">Settled Gross Volume</div>
                    <div className="font-display font-extrabold text-2xl text-ink mt-1.5 tabular-nums">
                      {formatPKR(adminData.kpis.grossVolume)}
                    </div>
                  </div>
                  <div className="glass-surface rounded-2xl p-5">
                    <div className="text-xs font-semibold text-ink/60">Sahulat Commission (10%)</div>
                    <div className="font-display font-extrabold text-2xl text-wine mt-1.5 tabular-nums">
                      {formatPKR(adminData.kpis.commissionEarned)}
                    </div>
                  </div>
                  <div className="glass-surface rounded-2xl p-5">
                    <div className="text-xs font-semibold text-ink/60">Provider Net Payouts (90%)</div>
                    <div className="font-display font-extrabold text-2xl text-emerald-800 mt-1.5 tabular-nums">
                      {formatPKR(Math.round(adminData.kpis.grossVolume * 0.9))}
                    </div>
                  </div>
                </div>

                {/* Broadcast Center */}
                <GlassPanel>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="font-display font-bold text-lg flex items-center gap-2">
                        <Megaphone className="w-4 h-4 text-wine" />
                        <span>Platform Announcement &amp; Broadcast</span>
                      </h3>
                      <p className="text-xs text-ink/60">
                        Push instant notices into customer &amp; specialist notification portals
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-white/60 border border-ink/10">
                      {(['all', 'customer', 'provider'] as const).map((aud) => (
                        <button
                          key={aud}
                          type="button"
                          onClick={() => setBroadcastAudience(aud)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition ${
                            broadcastAudience === aud ? 'bg-wine text-cream' : 'text-ink/70'
                          }`}
                        >
                          {aud === 'all' ? 'All Users' : `${aud}s`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {[
                      'Use code SAHULAT10 for 10% OFF Home Care bookings this week.',
                      'Priority monsoon dispatch slots are now open across Karachi & Lahore.',
                      'Reminder for specialists: always verify Customer 4-digit PIN before closing a visit.',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setBroadcastMsg(preset)}
                        className="text-[11px] font-semibold bg-white/70 border border-ink/12 hover:border-wine rounded-xl px-3 py-1.5 text-left"
                      >
                        {preset.slice(0, 56)}…
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      value={broadcastMsg}
                      onChange={(e) => setBroadcastMsg(e.target.value)}
                      placeholder="Write a platform-wide announcement..."
                      className="flex-1 border border-ink/15 bg-white/85 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-wine"
                    />
                    <button
                      type="button"
                      disabled={broadcastMsg.trim().length < 6 || busyId === 'broadcast'}
                      onClick={() =>
                        runAction('broadcast', async () => {
                          await api.sendAdminBroadcast(token, {
                            audience: broadcastAudience,
                            message: broadcastMsg.trim(),
                          });
                          setBroadcastMsg('');
                          await onRefreshAll();
                          onToast(`Announcement delivered to ${broadcastAudience}`);
                        })
                      }
                      className="inline-flex items-center justify-center gap-2 bg-wine disabled:opacity-40 text-cream font-bold text-xs rounded-xl px-5 py-2.5 shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Broadcast</span>
                    </button>
                  </div>
                </GlassPanel>

                {/* Commission Settlement Ledger & Wallet Flows */}
                <div className="grid lg:grid-cols-2 gap-5">
                  <GlassPanel>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-display font-bold text-lg">Completed Payout Split</h3>
                      <button
                        type="button"
                        onClick={() => {
                          const completed = bookings.filter((b) => b.status === 'completed');
                          downloadCsv(
                            `sahulat-payouts-${new Date().toISOString().slice(0, 10)}.csv`,
                            ['Ref', 'Provider', 'Gross PKR', 'Commission 10%', 'Net Payout 90%', 'Date'],
                            completed.map((b) => [
                              b.referenceCode,
                              b.providerName || 'Assigned Pro',
                              b.totalPrice,
                              Math.round(b.totalPrice * 0.1),
                              Math.round(b.totalPrice * 0.9),
                              b.scheduledDate,
                            ])
                          );
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-wine hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>CSV</span>
                      </button>
                    </div>
                    <div className="ov">
                      <table className="w-full text-xs min-w-[420px]">
                        <thead>
                          <tr className="text-left text-ink/55 border-b border-ink/10">
                            <th className="py-2">Ref</th>
                            <th>Specialist</th>
                            <th className="text-right">Gross</th>
                            <th className="text-right">Fee (10%)</th>
                            <th className="text-right">Payout (90%)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bookings
                            .filter((b) => b.status === 'completed')
                            .slice(0, 12)
                            .map((b) => (
                              <tr key={b.id} className="border-b border-ink/10 last:border-0">
                                <td className="py-2.5 font-mono font-bold text-wine">{b.referenceCode}</td>
                                <td className="truncate max-w-[120px]">{b.providerName || 'Pro'}</td>
                                <td className="text-right font-mono tabular-nums">{formatPKR(b.totalPrice)}</td>
                                <td className="text-right font-mono text-wine tabular-nums">
                                  {formatPKR(b.totalPrice * 0.1)}
                                </td>
                                <td className="text-right font-mono font-bold text-emerald-800 tabular-nums">
                                  {formatPKR(b.totalPrice * 0.9)}
                                </td>
                              </tr>
                            ))}
                          {bookings.filter((b) => b.status === 'completed').length === 0 && (
                            <tr>
                              <td colSpan={5} className="py-6 text-center text-ink/55">
                                No completed settlements yet.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </GlassPanel>

                  <GlassPanel>
                    <h3 className="font-display font-bold text-lg mb-3">Recent Wallet Ledger</h3>
                    <div className="divide-y divide-ink/10 max-h-80 overflow-y-auto pr-1">
                      {(adminData.walletTransactions || []).map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                          <div className="min-w-0">
                            <div className="font-semibold text-ink truncate">{tx.title}</div>
                            <div className="text-[11px] text-ink/55">
                              {tx.method} <span aria-hidden="true">·</span>{' '}
                              {new Date(tx.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                          <span
                            className={`font-mono font-bold tabular-nums shrink-0 ${
                              tx.amount > 0 ? 'text-emerald-700' : 'text-wine'
                            }`}
                          >
                            {tx.amount > 0 ? '+' : ''}
                            {formatPKR(tx.amount)}
                          </span>
                        </div>
                      ))}
                      {(adminData.walletTransactions || []).length === 0 && (
                        <p className="py-6 text-center text-xs text-ink/55">
                          No wallet transactions recorded yet.
                        </p>
                      )}
                    </div>
                  </GlassPanel>
                </div>
              </div>
            )}

            {/* ===================================================== */}
            {/* 6B. COMPLAINTS & DISPUTE RESOLUTION                   */}
            {/* ===================================================== */}
            {pg === 'complaints' && (
              <GlassPanel>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-display font-bold text-xl">Customer Complaints &amp; Dispute Queue</h3>
                    <p className="text-xs text-ink/60">
                      Investigate bookings, respond with admin resolution notes, and close disputes
                    </p>
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white/60 border border-ink/10">
                    {(['all', 'open', 'investigating', 'resolved', 'dismissed'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setCompFilter(st)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition whitespace-nowrap ${
                          compFilter === st ? 'bg-wine text-cream' : 'text-ink/70 hover:text-wine'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const list: ComplaintRecord[] = (adminData.complaints || []).filter((c) => {
                    const matchStatus = compFilter === 'all' || c.status === compFilter;
                    const text = `${c.referenceCode} ${c.subject} ${c.description} ${c.customerName} ${c.bookingReference || ''}`.toLowerCase();
                    return matchStatus && (!q || text.includes(q));
                  });

                  if (list.length === 0) {
                    return (
                      <div className="py-10 text-center text-xs text-ink/55">
                        No complaints matching this filter.
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-3.5">
                      {list.map((c) => {
                        const draftStatus = compStatusDrafts[c.id] || c.status;
                        const draftNote =
                          compNoteDrafts[c.id] !== undefined
                            ? compNoteDrafts[c.id]
                            : c.adminResolution || '';
                        return (
                          <div
                            key={c.id}
                            className="rounded-2xl border border-ink/12 bg-white/75 p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono text-xs font-bold text-wine bg-wine/10 px-2.5 py-0.5 rounded-full">
                                    {c.referenceCode}
                                  </span>
                                  <span className="text-xs font-bold text-ink/60 capitalize">
                                    {c.category.replace('_', ' ')}
                                  </span>
                                  {c.bookingReference && (
                                    <span className="font-mono text-[11px] bg-cream border border-ink/10 px-2 py-0.5 rounded-md">
                                      Ref: {c.bookingReference}
                                    </span>
                                  )}
                                </div>
                                <h4 className="font-display font-bold text-base text-ink mt-1.5">
                                  {c.subject}
                                </h4>
                                <div className="text-xs text-ink/55 mt-0.5">
                                  Customer: <b>{c.customerName}</b>
                                  {c.providerName ? ` · Provider: ${c.providerName}` : ''} ·{' '}
                                  {new Date(c.createdAt).toLocaleString()}
                                </div>
                              </div>
                              <StatusTag status={c.status} />
                            </div>

                            <p className="text-xs text-ink/80 leading-relaxed bg-cream/60 rounded-xl p-3 border border-ink/10">
                              {c.description}
                            </p>

                            <div className="grid sm:grid-cols-12 gap-2.5 items-center pt-1">
                              <select
                                value={draftStatus}
                                onChange={(e) =>
                                  setCompStatusDrafts((p) => ({
                                    ...p,
                                    [c.id]: e.target.value as ComplaintStatus,
                                  }))
                                }
                                className="sm:col-span-3 border border-ink/15 bg-white rounded-xl px-3 py-2 text-xs font-bold"
                                aria-label={`Status for ${c.referenceCode}`}
                              >
                                <option value="open">Open</option>
                                <option value="investigating">Investigating</option>
                                <option value="resolved">Resolved</option>
                                <option value="dismissed">Dismissed</option>
                              </select>
                              <input
                                value={draftNote}
                                onChange={(e) =>
                                  setCompNoteDrafts((p) => ({
                                    ...p,
                                    [c.id]: e.target.value,
                                  }))
                                }
                                placeholder="Enter admin resolution note for customer..."
                                className="sm:col-span-6 border border-ink/15 bg-white rounded-xl px-3 py-2 text-xs"
                              />
                              <button
                                type="button"
                                disabled={busyId === c.id}
                                onClick={() =>
                                  runAction(c.id, async () => {
                                    await api.updateAdminComplaint(token, c.id, {
                                      status: draftStatus,
                                      adminResolution: draftNote.trim() || undefined,
                                    });
                                    await onRefreshAll();
                                    onToast(`${c.referenceCode} updated to ${draftStatus}`);
                                  })
                                }
                                className="sm:col-span-3 bg-wine text-cream font-bold text-xs rounded-xl py-2 px-3"
                              >
                                {busyId === c.id ? 'Saving...' : 'Save Resolution'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </GlassPanel>
            )}

            {/* ===================================================== */}
            {/* 6C. REVIEWS MODERATION & CATEGORY DIVISIONS           */}
            {/* ===================================================== */}
            {pg === 'reviews' && (
              <div className="space-y-5">
                <GlassPanel>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="font-display font-bold text-xl">Service Divisions &amp; Category Control</h3>
                      <p className="text-xs text-ink/60">
                        All 4 platform verticals with live service counts, order volume &amp; revenue
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPg('svcs')}
                      className="text-xs font-bold text-wine hover:underline"
                    >
                      Open Service Catalog →
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {categoryBreakdown.map((cat) => (
                      <div
                        key={cat.category}
                        className="rounded-2xl border border-ink/10 bg-white/75 p-4 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-wine uppercase tracking-wider">
                            {cat.activeServices} Active Services
                          </div>
                          <div className="font-display font-extrabold text-lg text-ink mt-1">
                            {cat.category}
                          </div>
                          <div className="text-xs text-ink/65 mt-1 font-mono tabular-nums">
                            {cat.bookings} bookings · {formatPKR(cat.revenue)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSvcCatFilter(cat.category);
                            setPg('svcs');
                          }}
                          className="text-left text-xs font-bold text-ink hover:text-wine"
                        >
                          Manage trades →
                        </button>
                      </div>
                    ))}
                  </div>
                </GlassPanel>

                <GlassPanel>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="font-display font-bold text-xl">
                        Customer Reviews Moderation ({(adminData.reviews || []).length})
                      </h3>
                      <p className="text-xs text-ink/60">
                        Monitor verified ratings across Home Care, Clinical, Sanitization &amp; Education
                      </p>
                    </div>
                  </div>

                  {(() => {
                    const filteredReviews = (adminData.reviews || []).filter((r) => {
                      const text = `${r.serviceTitle} ${r.customerName} ${r.providerName || ''} ${r.comment}`.toLowerCase();
                      return !q || text.includes(q);
                    });
                    if (filteredReviews.length === 0) {
                      return (
                        <p className="py-8 text-center text-xs text-ink/55">
                          No customer reviews found.
                        </p>
                      );
                    }
                    return (
                      <div className="divide-y divide-ink/10">
                        {filteredReviews.map((r) => (
                          <div
                            key={r.id}
                            className="py-3.5 flex flex-wrap items-start justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="inline-flex items-center gap-0.5 text-amber-500">
                                  {Array.from({ length: r.rating }).map((_, idx) => (
                                    <Star key={idx} className="w-3.5 h-3.5 fill-amber-500" />
                                  ))}
                                </span>
                                <span className="font-bold text-xs text-ink">{r.customerName}</span>
                                <span className="text-xs text-ink/55">on</span>
                                <span className="font-bold text-xs text-wine">{r.serviceTitle}</span>
                                {r.providerName && (
                                  <span className="text-xs text-ink/60">· Pro: {r.providerName}</span>
                                )}
                              </div>
                              <p className="text-xs text-ink/80 italic">&ldquo;{r.comment}&rdquo;</p>
                              <div className="text-[11px] text-ink/45">
                                {new Date(r.createdAt).toLocaleString()}
                              </div>
                            </div>
                            <div className="shrink-0">
                              {confirmDeleteReviewId === r.id ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={busyId === r.id}
                                    onClick={() =>
                                      runAction(r.id, async () => {
                                        await api.deleteAdminReview(token, r.id);
                                        setConfirmDeleteReviewId(null);
                                        await onRefreshAll();
                                        onToast('Review removed');
                                      })
                                    }
                                    className="bg-red-700 text-white rounded-lg px-2.5 py-1 text-xs font-bold"
                                  >
                                    Confirm Remove
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteReviewId(null)}
                                    className="text-xs font-bold text-ink/60 px-2"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteReviewId(r.id)}
                                  className="inline-flex items-center gap-1 border border-red-300 text-red-700 bg-red-50 hover:bg-red-100 rounded-lg px-2.5 py-1 text-xs font-bold"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </GlassPanel>
              </div>
            )}

            {/* ===================================================== */}
            {/* 7. SECURITY & OWNERSHIP AUDIT TRAIL                   */}
            {/* ===================================================== */}
            {pg === 'audit' && (
              <GlassPanel>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-display font-bold text-xl">Security &amp; Ownership Audit Trail</h3>
                    <p className="text-xs text-ink/60">
                      Immutable trace of admin overrides, wallet credits, provider approvals &amp; auth events
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        `sahulat-audit-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['Action', 'Actor', 'Role', 'Target', 'Details', 'Timestamp'],
                        adminData.auditLogs.map((l) => [
                          l.action,
                          l.actorName,
                          l.actorRole,
                          l.targetType,
                          l.details,
                          l.createdAt,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-ink/15 bg-white/75 px-3 py-1.5 text-xs font-bold hover:border-wine"
                  >
                    <Download className="w-3.5 h-3.5 text-wine" />
                    <span>Export Audit CSV</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white/60 border border-ink/10">
                    {(['all', 'admin', 'provider', 'customer'] as const).map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setAuditRoleFilter(role)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition ${
                          auditRoleFilter === role ? 'bg-wine text-cream' : 'text-ink/70'
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/60 border border-ink/10">
                    {(['all', 'booking', 'service', 'user', 'wallet', 'complaint', 'review', 'auth'] as const).map((tgt) => (
                      <button
                        key={tgt}
                        type="button"
                        onClick={() => setAuditTargetFilter(tgt)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition ${
                          auditTargetFilter === tgt ? 'bg-ink text-cream' : 'text-ink/70'
                        }`}
                      >
                        {tgt}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const filteredLogs = adminData.auditLogs.filter((log) => {
                    const matchRole = auditRoleFilter === 'all' || log.actorRole === auditRoleFilter;
                    const matchTgt = auditTargetFilter === 'all' || log.targetType === auditTargetFilter;
                    const text = `${log.action} ${log.actorName} ${log.details}`.toLowerCase();
                    return matchRole && matchTgt && (!q || text.includes(q));
                  });
                  return (
                    <div className="ov">
                      <table className="w-full text-sm min-w-[680px]">
                        <thead>
                          <tr className="text-left text-xs text-ink/55 border-b border-ink/10">
                            <th className="py-2.5">Action</th>
                            <th>Actor</th>
                            <th>Role</th>
                            <th>Target</th>
                            <th>Details</th>
                            <th className="text-right">Timestamp</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredLogs.map((log) => (
                            <tr key={log.id} className="border-b border-ink/10 last:border-0 hover:bg-white/40 transition-colors">
                              <td className="py-2.5 font-mono text-xs font-bold text-wine">{log.action}</td>
                              <td className="text-xs font-semibold">{log.actorName}</td>
                              <td className="capitalize text-xs">{log.actorRole}</td>
                              <td className="capitalize text-xs text-ink/60">{log.targetType}</td>
                              <td className="text-xs text-ink/75">{log.details}</td>
                              <td className="text-right font-mono text-xs text-ink/50 tabular-nums">
                                {new Date(log.createdAt).toLocaleString([], {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </td>
                            </tr>
                          ))}
                          {filteredLogs.length === 0 && (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-xs text-ink/55">
                                No matching audit entries found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </GlassPanel>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ===================================================== */}
      {/* MODAL 1: INSPECT / VERIFY PROVIDER                    */}
      {/* ===================================================== */}
      <AnimatePresence>
        {inspectProvider && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ink/65 backdrop-blur-sm grid place-items-center p-4"
            onClick={() => setInspectProvider(null)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 8 }}
              className="glass-surface-strong rounded-3xl p-6 w-full max-w-md text-ink"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-wine">
                    Specialist Verification File
                  </div>
                  <h3 className="font-display font-extrabold text-xl mt-0.5">{inspectProvider.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectProvider(null)}
                  className="w-8 h-8 rounded-full border border-ink/15 grid place-items-center"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 text-xs rounded-2xl bg-white/65 border border-ink/10 p-4 mb-4">
                <div className="flex justify-between">
                  <span className="text-ink/55">Email</span>
                  <span className="font-semibold">{inspectProvider.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/55">Phone</span>
                  <span className="font-mono tabular-nums">{inspectProvider.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/55">13-Digit CNIC</span>
                  <span className="font-mono font-bold text-wine tabular-nums">
                    {inspectProvider.cnic || 'Not submitted'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/55">Documents Submitted</span>
                  <span className="font-bold text-emerald-700">
                    {inspectProvider.docsSubmitted ? 'Yes (On file)' : 'Pending'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-ink/55">Current Status</span>
                  <StatusTag status={inspectProvider.approvalStatus} />
                </div>
              </div>

              <div className="space-y-3 mb-5">
                <label className="block text-xs font-bold">
                  Assigned City
                  <select
                    value={editProvCity}
                    onChange={(e) => setEditProvCity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm font-normal"
                  >
                    {['Karachi', 'Lahore', 'Islamabad'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-bold">
                  Trade Specialty
                  <input
                    value={editProvSpecialty}
                    onChange={(e) => setEditProvSpecialty(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm font-normal"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={busyId === inspectProvider.id}
                  onClick={() =>
                    runAction(inspectProvider.id, async () => {
                      await api.updateProviderApproval(token, inspectProvider.id, 'approved', {
                        city: editProvCity,
                        specialty: editProvSpecialty,
                      });
                      setInspectProvider(null);
                      await onRefreshAll();
                      onToast(`${inspectProvider.name} approved & updated`);
                    })
                  }
                  className="bg-wine text-cream rounded-xl py-2.5 text-xs font-bold"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={busyId === inspectProvider.id}
                  onClick={() =>
                    runAction(inspectProvider.id, async () => {
                      await api.updateProviderApproval(token, inspectProvider.id, 'pending', {
                        city: editProvCity,
                        specialty: editProvSpecialty,
                      });
                      setInspectProvider(null);
                      await onRefreshAll();
                      onToast(`${inspectProvider.name} moved to pending`);
                    })
                  }
                  className="border border-ink/20 bg-white rounded-xl py-2.5 text-xs font-bold"
                >
                  Set Pending
                </button>
                <button
                  type="button"
                  disabled={busyId === inspectProvider.id}
                  onClick={() =>
                    runAction(inspectProvider.id, async () => {
                      await api.updateProviderApproval(token, inspectProvider.id, 'suspended', {
                        city: editProvCity,
                        specialty: editProvSpecialty,
                      });
                      setInspectProvider(null);
                      await onRefreshAll();
                      onToast(`${inspectProvider.name} suspended`);
                    })
                  }
                  className="border border-red-300 text-red-700 bg-red-50 rounded-xl py-2.5 text-xs font-bold"
                >
                  Suspend
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================== */}
      {/* MODAL 2: CUSTOMER WALLET ADJUSTMENT                   */}
      {/* ===================================================== */}
      <AnimatePresence>
        {walletTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ink/65 backdrop-blur-sm grid place-items-center p-4"
            onClick={() => setWalletTarget(null)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 8 }}
              className="glass-surface-strong rounded-3xl p-6 w-full max-w-md text-ink"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-wine">
                    Wallet Governance
                  </div>
                  <h3 className="font-display font-extrabold text-xl mt-0.5">{walletTarget.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setWalletTarget(null)}
                  className="w-8 h-8 rounded-full border border-ink/15 grid place-items-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-white/70 border border-ink/10 p-3.5 mb-4 flex items-center justify-between text-xs">
                <span className="text-ink/60">Current Balance</span>
                <span className="font-mono font-bold text-base text-wine tabular-nums">
                  {formatPKR(walletTarget.walletBalance)}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-3">
                {[500, 1000, 2500, -500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWalletDelta(preset)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-bold border ${
                      walletDelta === preset
                        ? 'bg-wine text-cream border-wine'
                        : 'bg-white border-ink/15 text-ink'
                    }`}
                  >
                    {preset > 0 ? `+${preset}` : preset}
                  </button>
                ))}
              </div>

              <label className="block text-xs font-bold mb-2.5">
                Adjustment Amount (PKR, negative to debit)
                <input
                  type="number"
                  value={walletDelta}
                  onChange={(e) => setWalletDelta(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm font-mono tabular-nums"
                />
              </label>

              <label className="block text-xs font-bold mb-4">
                Audit Reason
                <input
                  value={walletReason}
                  onChange={(e) => setWalletReason(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm font-normal"
                />
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setWalletTarget(null)}
                  className="flex-1 border border-ink/20 rounded-xl py-2.5 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!walletDelta || busyId === walletTarget.id}
                  onClick={() =>
                    runAction(walletTarget.id, async () => {
                      await api.adjustUserWallet(token, walletTarget.id, {
                        amount: walletDelta,
                        reason: walletReason.trim() || 'Admin adjustment',
                      });
                      setWalletTarget(null);
                      await onRefreshAll();
                      onToast(`Wallet adjusted by ${formatPKR(walletDelta)}`);
                    })
                  }
                  className="flex-1 bg-wine disabled:opacity-40 text-cream rounded-xl py-2.5 text-xs font-bold"
                >
                  Apply Adjustment
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================== */}
      {/* MODAL 3: EDIT SERVICE CATALOG ITEM                    */}
      {/* ===================================================== */}
      <AnimatePresence>
        {editingService && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ink/65 backdrop-blur-sm grid place-items-center p-4"
            onClick={() => setEditingService(null)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 8 }}
              className="glass-surface-strong rounded-3xl p-6 w-full max-w-md text-ink"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-wine">
                    Edit Catalog Service
                  </div>
                  <h3 className="font-display font-extrabold text-xl mt-0.5">{editingService.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="w-8 h-8 rounded-full border border-ink/15 grid place-items-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 mb-5">
                <label className="block text-xs font-bold">
                  Title
                  <input
                    value={editSvcForm.title}
                    onChange={(e) => setEditSvcForm({ ...editSvcForm, title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm font-normal"
                  />
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <label className="block text-xs font-bold col-span-1">
                    Category
                    <select
                      value={editSvcForm.category}
                      onChange={(e) =>
                        setEditSvcForm({ ...editSvcForm, category: e.target.value as ServiceCategory })
                      }
                      className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-2 py-2 text-xs font-normal"
                    >
                      <option value="Home Care">Home Care</option>
                      <option value="Clinical Health">Clinical Health</option>
                      <option value="Sanitization">Sanitization</option>
                      <option value="Education & Tuition">Education &amp; Tuition</option>
                    </select>
                  </label>
                  <label className="block text-xs font-bold">
                    Price (PKR)
                    <input
                      type="number"
                      min={200}
                      value={editSvcForm.basePrice}
                      onChange={(e) =>
                        setEditSvcForm({ ...editSvcForm, basePrice: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-2.5 py-2 text-xs font-mono tabular-nums"
                    />
                  </label>
                  <label className="block text-xs font-bold">
                    Mins
                    <input
                      type="number"
                      min={15}
                      value={editSvcForm.durationMins}
                      onChange={(e) =>
                        setEditSvcForm({ ...editSvcForm, durationMins: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-2.5 py-2 text-xs font-mono tabular-nums"
                    />
                  </label>
                </div>
                <label className="block text-xs font-bold">
                  Summary
                  <textarea
                    rows={3}
                    value={editSvcForm.summary}
                    onChange={(e) => setEditSvcForm({ ...editSvcForm, summary: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-xs font-normal"
                  />
                </label>
                <div className="flex gap-4 text-xs font-bold pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editSvcForm.active}
                      onChange={(e) => setEditSvcForm({ ...editSvcForm, active: e.target.checked })}
                      className="accent-wine"
                    />
                    <span>Active in Catalog</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editSvcForm.featured}
                      onChange={(e) => setEditSvcForm({ ...editSvcForm, featured: e.target.checked })}
                      className="accent-wine"
                    />
                    <span>Featured on Home</span>
                  </label>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="flex-1 border border-ink/20 rounded-xl py-2.5 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyId === editingService.id}
                  onClick={() =>
                    runAction(editingService.id, async () => {
                      await api.updateService(token, editingService.id, editSvcForm);
                      setEditingService(null);
                      await onRefreshAll();
                      onToast(`Updated "${editSvcForm.title}"`);
                    })
                  }
                  className="flex-1 bg-wine text-cream rounded-xl py-2.5 text-xs font-bold"
                >
                  Save Changes
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================== */}
      {/* MODAL 4: BOOKING DETAILS & ADMIN REFUND               */}
      {/* ===================================================== */}
      <AnimatePresence>
        {inspectBooking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ink/65 backdrop-blur-sm grid place-items-center p-4"
            onClick={() => setInspectBooking(null)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 8 }}
              className="glass-surface-strong rounded-3xl p-6 w-full max-w-md text-ink"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <div className="font-mono text-xs font-bold text-wine flex items-center gap-2">
                    <span>{inspectBooking.referenceCode}</span>
                    {(inspectBooking.isEmergency || inspectBooking.urgency === 'emergency') && (
                      <span className="inline-flex items-center gap-1 bg-red-700 text-white text-[10px] px-2 py-0.5 rounded-full">
                        <AlertTriangle className="w-3 h-3" />
                        EMERGENCY 60M
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-extrabold text-xl mt-0.5">
                    {inspectBooking.serviceTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectBooking(null)}
                  className="w-8 h-8 rounded-full border border-ink/15 grid place-items-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 text-xs rounded-2xl bg-white/70 border border-ink/10 p-4 mb-4">
                <div className="flex justify-between">
                  <span className="text-ink/55">Customer</span>
                  <span className="font-bold">{inspectBooking.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/55">Specialist</span>
                  <span className="font-bold">{inspectBooking.providerName || 'Unclaimed'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/55">Schedule</span>
                  <span className="font-mono tabular-nums">
                    {inspectBooking.scheduledDate} · {inspectBooking.scheduledSlot}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-ink/55 shrink-0">Location</span>
                  <span className="text-right">
                    {inspectBooking.address}, {inspectBooking.city}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/55">Customer PIN</span>
                  <span className="font-mono font-bold text-wine tracking-widest">
                    {inspectBooking.verificationPin || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/55">Total &amp; Payment</span>
                  <span className="font-mono font-bold tabular-nums">
                    {formatPKR(inspectBooking.totalPrice)} ({inspectBooking.payMethod})
                  </span>
                </div>
                {(inspectBooking.classMode || inspectBooking.subjectFocus) && (
                  <div className="flex justify-between gap-4">
                    <span className="text-ink/55 shrink-0">Education Mode</span>
                    <span className="text-right font-semibold capitalize">
                      {inspectBooking.classMode || 'Physical'}
                      {inspectBooking.subjectFocus ? ` · ${inspectBooking.subjectFocus}` : ''}
                      {inspectBooking.gradeOrLevel ? ` (${inspectBooking.gradeOrLevel})` : ''}
                    </span>
                  </div>
                )}
                {inspectBooking.notes && (
                  <div className="pt-2 border-t border-ink/10 text-ink/75">
                    <b className="block text-[11px] uppercase text-ink/50">Notes</b>
                    {inspectBooking.notes}
                  </div>
                )}
              </div>

              {inspectBooking.status !== 'cancelled' && (
                <div className="space-y-2">
                  {confirmRefundId === inspectBooking.id ? (
                    <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs space-y-2">
                      <p className="font-semibold text-red-900">
                        Cancel {inspectBooking.referenceCode} and credit{' '}
                        {formatPKR(inspectBooking.totalPrice)} to customer&apos;s Sahulat Wallet?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmRefundId(null)}
                          className="flex-1 border border-ink/20 bg-white rounded-lg py-1.5 font-bold"
                        >
                          Back
                        </button>
                        <button
                          type="button"
                          disabled={busyId === inspectBooking.id}
                          onClick={() =>
                            runAction(inspectBooking.id, async () => {
                              await api.refundBooking(token, inspectBooking.id, true);
                              setInspectBooking(null);
                              setConfirmRefundId(null);
                              await onRefreshAll();
                              onToast(`Cancelled & refunded ${inspectBooking.referenceCode} to Wallet`);
                            })
                          }
                          className="flex-1 bg-red-700 text-white rounded-lg py-1.5 font-bold"
                        >
                          Confirm Refund
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmRefundId(inspectBooking.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 border border-red-300 text-red-700 bg-red-50/80 hover:bg-red-100 rounded-xl py-2.5 text-xs font-bold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Force Cancel &amp; Refund to Wallet</span>
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
