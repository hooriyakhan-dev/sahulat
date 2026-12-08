import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  Briefcase,
  ChevronDown,
  DollarSign,
  Droplets,
  FileCheck2,
  FolderKanban,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  LayoutGrid,
  Lock,
  MapPin,
  Menu,
  MessageSquareWarning,
  Package,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  UserCheck,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import type { NotificationItem, PublicProvider, PublicUser, ServiceItem } from '../types/sahulat';
import { formatPKR, Logo, SAHULAT_IMAGES, TradeIcon } from './SahulatDefs';

export type PublicRoute =
  | 'home'
  | 'services'
  | 'education'
  | 'cleaning'
  | 'plumbing'
  | 'clinical'
  | 'packages'
  | 'track'
  | 'providers'
  | 'pricing'
  | 'about'
  | 'help'
  | 'login'
  | 'register'
  | 'customer-login'
  | 'customer-register'
  | 'provider-login'
  | 'provider-register'
  | 'admin-login'
  | 'admin-register';

interface PubHeaderProps {
  pub: PublicRoute;
  setPub: (route: PublicRoute) => void;
  services: ServiceItem[];
  providers: PublicProvider[];
  city: string;
  setCity: (city: string) => void;
  onEmergency?: () => void;
}

export function PubHeader({
  pub,
  setPub,
  services,
  providers,
  city,
  setCity,
  onEmergency,
}: PubHeaderProps) {
  const [megaOpen, setMegaOpen] = useState(false);
  const [portalMenuOpen, setPortalMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const y = window.scrollY;
      setScrolled(y > 24);
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollPct(Math.min(100, (y / scrollable) * 100));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks: Array<[PublicRoute, string]> = [
    ['home', 'Home'],
    ['services', 'Services'],
    ['packages', 'Bundles'],
    ['track', 'Track'],
    ['providers', 'Pros'],
    ['pricing', 'Pricing'],
  ];

  const go = (route: PublicRoute) => {
    setMobileMenuOpen(false);
    setMegaOpen(false);
    setPortalMenuOpen(false);
    setSearchOpen(false);
    setPub(route);
  };

  const q = searchQuery.toLowerCase().trim();
  const searchResults = q
    ? [
        ...services
          .filter((s) => (s.title + ' ' + s.category + ' ' + s.summary).toLowerCase().includes(q))
          .map((s) => ({
            label: s.title,
            kind: s.category,
            route: (s.category === 'Education & Tuition'
              ? 'education'
              : s.category === 'Sanitization'
                ? 'cleaning'
                : s.category === 'Clinical Health'
                  ? 'clinical'
                  : s.title.toLowerCase().includes('plumb')
                    ? 'plumbing'
                    : 'services') as PublicRoute,
          })),
        ...providers
          .filter((p) => (p.name + ' ' + p.specialty + ' ' + p.city).toLowerCase().includes(q))
          .map((p) => ({ label: p.name, kind: `${p.specialty} · ${p.city}`, route: 'providers' as PublicRoute })),
      ].slice(0, 6)
    : [];

  const homeServices = services
    .filter((s) => s.category === 'Home Care' || s.category === 'Sanitization')
    .slice(0, 4);
  const eduAndHealthServices = [
    ...services.filter((s) => s.category === 'Education & Tuition').slice(0, 3),
    ...services.filter((s) => s.category === 'Clinical Health').slice(0, 2),
  ];

  const tradeStudioRoutes = [
    {
      route: 'education' as PublicRoute,
      Icon: GraduationCap,
      name: 'Education, Quran & Tutors',
      tag: 'Online & home tuition',
    },
    {
      route: 'cleaning' as PublicRoute,
      Icon: Sparkles,
      name: 'Cleaning & Brush Studio',
      tag: 'Interactive dust-eraser',
    },
    {
      route: 'plumbing' as PublicRoute,
      Icon: Droplets,
      name: 'Plumbing & Water Lab',
      tag: 'Leak & geyser diagnostic',
    },
    {
      route: 'clinical' as PublicRoute,
      Icon: HeartPulse,
      name: 'Doctor & Clinical Care',
      tag: 'Live ECG & beauticians',
    },
    {
      route: 'packages' as PublicRoute,
      Icon: Package,
      name: 'Smart Bundles (-15%)',
      tag: 'Combine multiple trades',
    },
    {
      route: 'track' as PublicRoute,
      Icon: Radio,
      name: 'Live Order Tracker',
      tag: 'Real-time dispatch status',
    },
  ];

  const servicesSubRoutes: PublicRoute[] = ['services', 'education', 'cleaning', 'plumbing', 'clinical'];

  return (
    <div className="sticky top-0 z-50 px-3 sm:px-5 pt-2.5 pb-1 pointer-events-none">
      <header
        onMouseLeave={() => setMegaOpen(false)}
        className={`pointer-events-auto max-w-7xl mx-auto rounded-2xl lg:rounded-full transition-all duration-300 relative overflow-visible ${
          scrolled ? 'glass-nav-scrolled' : 'glass-nav-cream'
        }`}
      >
        <div className="px-3 sm:px-4 h-[64px] flex items-center justify-between gap-2 min-w-0">
          <div className="shrink-0">
            <Logo surface="light" onClick={() => go('home')} />
          </div>

          {/* Desktop Centered Navigation */}
          <nav className="hidden lg:flex items-center justify-center gap-0.5 xl:gap-1 min-w-0">
            {navLinks.map(([route, label]) => {
              const isActive =
                route === 'services' ? servicesSubRoutes.includes(pub) : pub === route;
              return (
                <button
                  key={route}
                  type="button"
                  onMouseEnter={() => setMegaOpen(route === 'services')}
                  onClick={() => go(route)}
                  className={`relative px-2 xl:px-3 py-1.5 text-[12px] xl:text-[13px] font-bold tracking-tight transition inline-flex items-center gap-1 rounded-full whitespace-nowrap shrink-0 ${
                    isActive ? 'text-wine' : 'text-ink/75 hover:text-wine'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="pub-nav-capsule"
                      className="absolute inset-0 bg-wine/10 border border-wine/15 rounded-full -z-10"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span>{label}</span>
                  {route === 'services' && (
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        megaOpen ? 'rotate-180 text-wine' : 'opacity-65'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="w-8 h-8 xl:w-9 xl:h-9 rounded-full glass-pill-light grid place-items-center text-ink hover:border-wine transition shrink-0"
              aria-label="Search Sahulat"
            >
              <Search className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
            </button>

            <div className="hidden 2xl:flex items-center gap-1 glass-pill-light rounded-full px-2.5 py-1.5 shrink-0">
              <MapPin className="w-3.5 h-3.5 text-wine shrink-0" />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="bg-transparent text-xs font-bold text-ink focus:outline-none cursor-pointer pr-1"
                aria-label="Select City"
              >
                {['All', 'Karachi', 'Lahore', 'Islamabad'].map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Cities' : c}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => (onEmergency ? onEmergency() : go('services'))}
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] xl:text-xs font-bold bg-gradient-to-r from-[#2A0710] to-[#5E0B1E] text-cream border border-gold/40 rounded-full px-2.5 xl:px-3 py-1.5 shadow-md hover:brightness-110 transition whitespace-nowrap shrink-0"
              title="Emergency 60-Min Dispatch"
            >
              <span className="w-2 h-2 rounded-full bg-[#FF4D6D] emergency-beacon shrink-0" />
              <AlertTriangle className="w-3 h-3 text-gold shrink-0" />
              <span>60m SOS</span>
            </button>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('sahulat-bot'))}
              className="hidden md:grid w-8 h-8 xl:w-9 xl:h-9 place-items-center border border-wine/25 bg-wine/10 text-wine rounded-full hover:bg-wine hover:text-cream transition shrink-0"
              title="Ask Sahulat AI"
              aria-label="Ask Sahulat AI"
            >
              <Sparkles className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
            </button>

            <div className="hidden md:block relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMegaOpen(false);
                  setPortalMenuOpen((v) => !v);
                }}
                className="inline-flex items-center gap-1 text-[11px] xl:text-xs font-bold px-3 py-1.5 rounded-full glass-pill-light text-ink hover:border-wine transition whitespace-nowrap shrink-0"
              >
                <span>Portals</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${portalMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              <AnimatePresence>
                {portalMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    onMouseLeave={() => setPortalMenuOpen(false)}
                    className="absolute right-0 mt-2.5 w-64 rounded-2xl glass-nav-scrolled text-ink p-2.5 shadow-2xl border border-ink/10 z-50"
                  >
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-ink/50">
                      Sign In By Role
                    </div>
                    <button
                      type="button"
                      onClick={() => go('customer-login')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold hover:bg-wine hover:text-cream transition"
                    >
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <div>
                        <div>Customer Login</div>
                        <div className="text-[10px] opacity-65 font-normal">Bookings, tutors &amp; wallet</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => go('provider-login')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold hover:bg-wine hover:text-cream transition"
                    >
                      <Briefcase className="w-4 h-4 shrink-0" />
                      <div>
                        <div>Service Provider Login</div>
                        <div className="text-[10px] opacity-65 font-normal">Jobs, schedule &amp; earnings</div>
                      </div>
                    </button>
                    <div className="my-1.5 border-t border-ink/10" />
                    <button
                      type="button"
                      onClick={() => go('admin-login')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold bg-ink/5 hover:bg-ink hover:text-cream transition"
                    >
                      <Lock className="w-4 h-4 shrink-0 text-wine" />
                      <div>
                        <div>Admin Portal</div>
                        <div className="text-[10px] opacity-65 font-normal">Restricted governance login</div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => go('register')}
              className="hidden sm:inline-flex items-center text-[11px] xl:text-xs font-bold px-3 xl:px-3.5 py-1.5 rounded-full bg-wine text-cream shadow-md hover:bg-wined transition whitespace-nowrap shrink-0"
            >
              Sign up
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-9 h-9 rounded-full glass-pill-light text-ink grid place-items-center shrink-0"
              aria-label="Toggle Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Sleek Hairline Scroll Progress Strip Embedded Along Capsule Bottom */}
        <div className="mx-5 h-[2px] rounded-full bg-ink/5 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-wine via-gold to-ink/80 transition-[width] duration-75"
            style={{ width: `${Math.max(4, scrollPct)}%` }}
          />
        </div>

        {/* Desktop Animated Glass Mega-Menu */}
        <AnimatePresence>
          {megaOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.985 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="hidden lg:block absolute left-0 right-0 top-[calc(100%+10px)] rounded-3xl glass-nav-scrolled text-ink p-6 shadow-2xl"
            >
              <div className="grid grid-cols-12 gap-5">
                <div className="col-span-4 border-r border-ink/10 pr-4">
                  <div className="text-[11px] tracking-widest text-wine font-bold mb-3 uppercase">
                    INTERACTIVE TRADE STUDIOS
                  </div>
                  <div className="grid gap-1.5">
                    {tradeStudioRoutes.map(({ route, Icon, name, tag }) => (
                      <button
                        key={route}
                        type="button"
                        onClick={() => go(route)}
                        className="flex items-center justify-between gap-3 py-2 px-3 rounded-xl bg-white/55 hover:bg-wine hover:text-cream text-left transition group"
                      >
                        <span className="flex items-center gap-2.5 text-sm font-bold">
                          <Icon className="w-4 h-4 text-wine group-hover:text-cream transition-colors shrink-0" />
                          <span>{name}</span>
                        </span>
                        <span className="text-[11px] opacity-65 group-hover:opacity-95">{tag}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="col-span-3">
                  <div className="text-[11px] tracking-widest text-wine font-bold mb-3 uppercase">
                    HOME &amp; SANITIZATION
                  </div>
                  {homeServices.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        go(s.category === 'Sanitization' ? 'cleaning' : s.title.toLowerCase().includes('plumb') ? 'plumbing' : 'services')
                      }
                      className="flex w-full items-center gap-2.5 py-2 px-2.5 rounded-xl hover:bg-white/70 text-left text-sm transition"
                    >
                      <span className="text-wine shrink-0">
                        <TradeIcon categoryOrTitle={s.title} className="w-5 h-5" />
                      </span>
                      <span className="truncate font-medium">{s.title}</span>
                    </button>
                  ))}
                </div>

                <div className="col-span-3">
                  <div className="text-[11px] tracking-widest text-wine font-bold mb-3 uppercase">
                    EDUCATION &amp; CLINICAL
                  </div>
                  {eduAndHealthServices.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => go(s.category === 'Education & Tuition' ? 'education' : 'clinical')}
                      className="flex w-full items-center gap-2.5 py-2 px-2.5 rounded-xl hover:bg-white/70 text-left text-sm transition"
                    >
                      <span className="text-wine shrink-0">
                        <TradeIcon categoryOrTitle={s.title} className="w-5 h-5" />
                      </span>
                      <span className="truncate font-medium">{s.title}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => go('providers')}
                  className="col-span-2 relative rounded-2xl overflow-hidden h-52 text-left group border border-ink/10"
                >
                  <img
                    alt="Verified Sahulat divisions"
                    src={SAHULAT_IMAGES.glassBanner}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3">
                    <div className="text-gold text-[10px] font-bold tracking-wider">ID-CHECKED</div>
                    <div className="font-display font-bold text-base text-cream mt-0.5 leading-tight inline-flex items-center gap-1">
                      <span>Verified Pros</span>
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Responsive Animated Mobile & Tablet Glass Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden overflow-hidden border-t border-ink/10"
            >
              <div className="p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-ink/10">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-wine">
                    <MapPin className="w-3.5 h-3.5" /> City Filter
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['All', 'Karachi', 'Lahore', 'Islamabad'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCity(c)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                          city === c ? 'bg-wine text-cream' : 'bg-white/70 text-ink border border-ink/10'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-ink/50 mb-2">
                    Interactive Trade Studios
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {tradeStudioRoutes.map(({ route, Icon, name }) => (
                      <button
                        key={route}
                        type="button"
                        onClick={() => go(route)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                          pub === route ? 'bg-wine text-cream' : 'bg-white/65 text-ink hover:bg-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-ink/50 mb-2">
                    Platform Pages
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(
                      [
                        ['home', 'Home'],
                        ['services', 'All Services'],
                        ['providers', 'Providers'],
                        ['pricing', 'Pricing'],
                        ['about', 'About'],
                        ['help', 'Help & AI'],
                      ] as Array<[PublicRoute, string]>
                    ).map(([route, label]) => (
                      <button
                        key={route}
                        type="button"
                        onClick={() => go(route)}
                        className={`text-left px-3 py-2 rounded-xl text-xs font-semibold ${
                          pub === route ? 'bg-wine text-cream' : 'bg-white/55 text-ink hover:bg-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-ink/10">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (onEmergency) onEmergency();
                      else go('services');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gradient-to-r from-[#2A0710] to-[#5E0B1E] text-cream text-xs font-bold"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-gold" />
                    <span>60m SOS</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => go('customer-login')}
                    className="py-2.5 rounded-xl bg-white/80 border border-ink/15 text-ink text-xs font-bold"
                  >
                    Customer Login
                  </button>
                  <button
                    type="button"
                    onClick={() => go('provider-login')}
                    className="py-2.5 rounded-xl bg-white/80 border border-ink/15 text-ink text-xs font-bold"
                  >
                    Provider Login
                  </button>
                  <button
                    type="button"
                    onClick={() => go('admin-login')}
                    className="py-2.5 rounded-xl bg-ink text-cream text-xs font-bold"
                  >
                    Admin Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => go('register')}
                    className="col-span-2 sm:col-span-1 py-2.5 rounded-xl bg-wine text-cream text-xs font-bold shadow"
                  >
                    Sign up
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Instant Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto fixed inset-0 z-[60] bg-ink/75 backdrop-blur-md grid place-items-start pt-24 px-4"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ y: -16, scale: 0.97 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: -12, scale: 0.97 }}
              className="w-full max-w-xl mx-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative">
                <Search className="w-5 h-5 text-ink/45 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search plumber, nurse, cleaning, provider..."
                  className="w-full bg-cream text-ink rounded-2xl pl-12 pr-12 py-4 text-base md:text-lg focus:outline-none shadow-2xl"
                  aria-label="Search Sahulat"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-ink/10 grid place-items-center text-ink"
                  aria-label="Close search"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 bg-paper text-ink rounded-2xl overflow-hidden shadow-2xl">
                {searchResults.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => go(item.route)}
                    className="w-full flex justify-between items-center px-5 py-3.5 hover:bg-cream text-left border-b border-ink/10 last:border-0"
                  >
                    <span className="font-semibold text-sm">{item.label}</span>
                    <span className="text-xs text-ink/55">{item.kind}</span>
                  </button>
                ))}
                {q && searchResults.length === 0 && (
                  <div className="p-4 text-sm text-ink/60">No matching services or providers found.</div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface PortalNavProps {
  user: PublicUser;
  pg: string;
  setPg: (pg: string) => void;
  navItems: Array<[string, string]>;
  walletBalance: number;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onLogout: () => void;
}

const PORTAL_ICON_COMPONENTS = {
  home: Home,
  bookings: Ticket,
  passport: FileCheck2,
  wallet: Wallet,
  complaints: MessageSquareWarning,
  dash: LayoutGrid,
  jobs: Briefcase,
  earn: DollarSign,
  verify: ShieldCheck,
  provs: Wrench,
  users: Users,
  allb: Ticket,
  svcs: FolderKanban,
  reviews: Star,
  finance: Landmark,
  audit: Lock,
  edu: BookOpen,
};

export function PortalNav({
  user,
  pg,
  setPg,
  navItems,
  walletBalance,
  notifications,
  onMarkAllRead,
  onLogout,
}: PortalNavProps) {
  const [dropdown, setDropdown] = useState<'' | 'n' | 'u'>('');
  const unreadCount = notifications.filter((n) => !n.read).length;
  const recentNotifs = notifications.slice(0, 4);

  const go = (key: string) => {
    setPg(key);
    setDropdown('');
  };

  return (
    <div>
      <div className="sticky top-0 z-40 px-3 sm:px-5 pt-2.5 pb-1 pointer-events-none">
        <header className="pointer-events-auto max-w-7xl mx-auto rounded-2xl md:rounded-full glass-nav-scrolled text-ink">
          <div className="px-4 h-[66px] flex items-center gap-4">
            <Logo surface="light" onClick={() => go(navItems[0][0])} />

            <nav className="hidden md:flex gap-1 flex-1 overflow-x-auto">
              {navItems
                .filter(([k]) => k !== 'notifs' && k !== 'prof')
                .map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => go(k)}
                    className={`relative px-3.5 py-2 text-xs font-bold whitespace-nowrap transition rounded-full ${
                      pg === k ? 'text-cream' : 'text-ink/75 hover:text-wine hover:bg-white/60'
                    }`}
                  >
                    {pg === k && (
                      <motion.span
                        layoutId="portal-nav-pill"
                        className="absolute inset-0 bg-wine rounded-full shadow -z-10"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      />
                    )}
                    {label}
                  </button>
                ))}
            </nav>

            <div className="flex items-center gap-2 ml-auto relative">
              {dropdown && (
                <button
                  type="button"
                  className="fixed inset-0 cursor-default"
                  aria-label="Close menu"
                  onClick={() => setDropdown('')}
                />
              )}

              {user.role === 'customer' && (
                <button
                  type="button"
                  onClick={() => go('wallet')}
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold bg-wine text-cream rounded-full px-3.5 py-2 shadow"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>{formatPKR(walletBalance)}</span>
                </button>
              )}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdown(dropdown === 'n' ? '' : 'n')}
                  className="relative w-10 h-10 rounded-full glass-pill-light grid place-items-center hover:border-wine transition"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4 text-ink" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-wine text-cream text-[10px] font-bold rounded-full w-5 h-5 grid place-items-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {dropdown === 'n' && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      className="absolute right-0 mt-2 w-80 max-w-[85vw] text-ink bg-paper/95 backdrop-blur-2xl border border-ink/10 rounded-2xl shadow-2xl p-2 z-20"
                    >
                      <div className="flex justify-between items-center px-2 py-1.5">
                        <b className="font-display text-sm">Notifications</b>
                        <button type="button" onClick={onMarkAllRead} className="text-xs text-wine font-bold">
                          Mark all read
                        </button>
                      </div>
                      {recentNotifs.length === 0 ? (
                        <div className="p-3 text-xs text-ink/55">No notifications yet.</div>
                      ) : (
                        recentNotifs.map((n) => (
                          <div key={n.id} className="text-sm p-2 rounded-lg hover:bg-cream flex gap-2">
                            {!n.read && <span className="w-2 h-2 mt-1.5 rounded-full bg-wine shrink-0" />}
                            <div className="min-w-0">
                              <div className="text-xs leading-snug">{n.message}</div>
                              <div className="text-[11px] text-ink/45 mt-0.5">
                                {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                      <button
                        type="button"
                        onClick={() => go('notifs')}
                        className="w-full text-center text-sm font-bold text-wine py-2 border-t border-ink/10 mt-1"
                      >
                        View all
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdown(dropdown === 'u' ? '' : 'u')}
                  className="flex items-center gap-2 glass-pill-light text-ink rounded-full pl-1 pr-3 h-10 hover:border-wine transition"
                  aria-label="Account menu"
                >
                  <span className="w-8 h-8 rounded-full bg-wine text-cream grid place-items-center font-bold text-sm">
                    {user.name[0]?.toUpperCase() || 'S'}
                  </span>
                  <span className="hidden sm:block text-xs font-bold max-w-[110px] truncate">{user.name}</span>
                </button>

                <AnimatePresence>
                  {dropdown === 'u' && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      className="absolute right-0 mt-2 w-56 text-ink bg-paper/95 backdrop-blur-2xl border border-ink/10 rounded-2xl shadow-2xl p-2 z-20"
                    >
                      <div className="px-3 py-2 border-b border-ink/10 mb-1">
                        <div className="font-bold text-sm truncate">{user.name}</div>
                        <div className="text-xs text-ink/55 capitalize">{user.role} · Role Verified</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => go('prof')}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-cream"
                      >
                        Profile &amp; Address Vault
                      </button>
                      <button
                        type="button"
                        onClick={onLogout}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-wine hover:bg-cream"
                      >
                        Log out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-paper/90 backdrop-blur-xl border-t border-ink/10 flex"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {navItems
          .filter(([k]) => k !== 'notifs' && k !== 'prof')
          .slice(0, 5)
          .map(([k, label]) => {
            const IconComp =
              PORTAL_ICON_COMPONENTS[k as keyof typeof PORTAL_ICON_COMPONENTS] || LayoutGrid;
            return (
              <button
                key={k}
                type="button"
                onClick={() => go(k)}
                className={`flex-1 py-2 text-[10px] font-bold flex flex-col items-center gap-0.5 ${
                  pg === k ? 'text-wine' : 'text-ink/50'
                }`}
              >
                <IconComp className="w-4 h-4" />
                {label.split(' ')[0]}
                {pg === k && <span className="w-5 h-0.5 bg-gold rounded" />}
              </button>
            );
          })}
      </nav>
    </div>
  );
}
