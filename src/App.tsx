import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { api } from './lib/api';
import type {
  AdminOverviewData,
  BookingRecord,
  NotificationItem,
  PublicProvider,
  PublicUser,
  ServiceItem,
  WalletTransaction,
} from './types/sahulat';
import { AuthPage } from './components/AuthPage';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';
import { PortalNav, PubHeader, type PublicRoute } from './components/Header';
import { LandingPage } from './components/LandingPage';
import {
  AboutPage,
  HelpPage,
  PricingPage,
  ProvidersPage,
  ServicesDirectory,
} from './components/PublicPages';
import { CursorAndCurtain, PageHero, SAHULAT_IMAGES, SvgDefs } from './components/SahulatDefs';
import { SahulatConcierge } from './components/SahulatConcierge';
import type { TradeTheme } from './components/TradeAnimations';
import {
  CleaningStudioPage,
  ClinicalStudioPage,
  PlumbingStudioPage,
  SmartBundlePage,
  TrackOrderPage,
} from './components/TradeStudioPages';
import { WorkspacePortal } from './components/WorkspacePortal';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [pub, setPub] = useState<PublicRoute>('home');
  const [pg, setPg] = useState<string>('home');
  const [city, setCity] = useState<string>('All');

  // Strict in-memory authentication state (no localStorage token persistence)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);

  // Live API Data
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [providers, setProviders] = useState<PublicProvider[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [pendingApproval, setPendingApproval] = useState(false);
  const [walletData, setWalletData] = useState<{ balance: number; transactions: WalletTransaction[] }>({
    balance: 0,
    transactions: [],
  });
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [adminData, setAdminData] = useState<AdminOverviewData | null>(null);
  const [toast, setToast] = useState('');
  const [serviceTheme, setServiceTheme] = useState<TradeTheme>('cleaning');
  const [heroReplayKey, setHeroReplayKey] = useState(0);
  const [emergencyTriggerKey, setEmergencyTriggerKey] = useState(0);
  const [whatsappNumber, setWhatsappNumber] = useState<string>(
    import.meta.env.VITE_WHATSAPP_NUMBER || '923001234567'
  );

  const firstRenderRef = useRef(true);

  const handleSelectTradeTheme = useCallback((next: TradeTheme) => {
    setServiceTheme(next);
    setHeroReplayKey((k) => k + 1);
  }, []);

  const getThemeHeroImg = (theme: TradeTheme): string => {
    if (theme === 'cleaning') return SAHULAT_IMAGES.clean;
    if (theme === 'plumbing') return SAHULAT_IMAGES.plumb;
    if (theme === 'doctor') return SAHULAT_IMAGES.doc;
    if (theme === 'beauty') return SAHULAT_IMAGES.facial;
    if (theme === 'carpentry') return SAHULAT_IMAGES.carpenter;
    if (theme === 'electrical') return SAHULAT_IMAGES.elec;
    return SAHULAT_IMAGES.glassBanner;
  };

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3000);
  }, []);

  // Load initial public catalog + bootstrap status + approved providers + public config
  const refreshPublic = useCallback(async () => {
    try {
      const [svcRes, provRes, bootRes, cfgRes] = await Promise.all([
        api.listServices(),
        api.listPublicProviders(),
        api.getBootstrapStatus(),
        api.getPublicConfig().catch(() => ({ whatsappNumber: '' })),
      ]);
      setServices(svcRes.services);
      setProviders(provRes.providers);
      setNeedsAdminSetup(bootRes.needsAdminSetup);
      if (cfgRes.whatsappNumber) {
        setWhatsappNumber(cfgRes.whatsappNumber);
      }
    } catch {
      // Transient startup network wait handled silently
    }
  }, []);

  // Load role-protected operational feeds
  const refreshAuthenticated = useCallback(async () => {
    if (!token || !user) return;
    try {
      const [bookRes, notifRes] = await Promise.all([
        api.listBookings(token),
        api.getNotifications(token),
      ]);
      setBookings(bookRes.bookings);
      setPendingApproval(Boolean(bookRes.pendingApproval));
      setNotifications(notifRes.notifications);

      if (user.role === 'customer') {
        const wRes = await api.getWallet(token);
        setWalletData({ balance: wRes.balance, transactions: wRes.transactions });
      }
      if (user.role === 'admin') {
        const aRes = await api.getAdminOverview(token);
        setAdminData(aRes);
      }
      await refreshPublic();
    } catch {
      // Polling continues gracefully
    }
  }, [token, user, refreshPublic]);

  useEffect(() => {
    refreshPublic();
  }, [refreshPublic]);

  useEffect(() => {
    if (!token || !user) return;
    refreshAuthenticated();
    const timer = window.setInterval(refreshAuthenticated, 5000);
    return () => window.clearInterval(timer);
  }, [token, user, refreshAuthenticated]);

  // GSAP Curtain Wipe & Scroll Reveal Batching across page switches
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
    } else {
      gsap.fromTo(
        '.curtain',
        { scaleX: 1, transformOrigin: 'right center' },
        { scaleX: 0, duration: 0.85, ease: 'power3.inOut' }
      );
    }

    const timer = window.setTimeout(() => {
      const revealEls = document.querySelectorAll('.rv');
      if (revealEls.length > 0) {
        ScrollTrigger.batch('.rv', {
          start: 'top 98%',
          once: true,
          onEnter: (batch) =>
            gsap.fromTo(
              batch,
              { y: 26, opacity: 0.75 },
              {
                opacity: 1,
                y: 0,
                duration: 0.75,
                stagger: 0.06,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
              }
            ),
        });
      }
      ScrollTrigger.refresh();
    }, 80);

    return () => window.clearTimeout(timer);
  }, [pg, pub, user?.role]);

  const handleAuthenticated = (nextToken: string, nextUser: PublicUser) => {
    setToken(nextToken);
    setUser(nextUser);
    setPg(nextUser.role === 'customer' ? 'home' : 'dash');
    setNeedsAdminSetup(false);
    showToast(`Signed in as ${nextUser.name}`);
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setBookings([]);
    setNotifications([]);
    setAdminData(null);
    setWalletData({ balance: 0, transactions: [] });
    setPub('home');
    window.scrollTo(0, 0);
  };

  // Public Guest Shell
  if (!user || !token) {
    const askAuth = () => {
      setPub('login');
      window.scrollTo(0, 0);
    };

    const triggerEmergencyFlow = () => {
      setPub('services');
      setEmergencyTriggerKey((k) => k + 1);
      window.scrollTo(0, 0);
      showToast('Emergency 60m Dispatch selected — choose any service below or tap Request Emergency Service.');
    };

    const renderPublicView = () => {
      switch (pub) {
        case 'home':
          return <LandingPage setPub={setPub} onEmergency={triggerEmergencyFlow} />;
        case 'services':
          return (
            <div>
              <PageHero
                title="Services"
                sub="Home repairs, deep sanitization, beauticians, and in-home clinical care — switch trade physics below."
                img={getThemeHeroImg(serviceTheme)}
                theme={serviceTheme}
                replayKey={heroReplayKey}
                onReplay={() => setHeroReplayKey((k) => k + 1)}
                gallery={[
                  { src: SAHULAT_IMAGES.doctorVitals, label: 'Doctors & Vitals', role: 'PMDC Clinic' },
                  { src: SAHULAT_IMAGES.beautyBridal, label: 'Beautician Suite', role: 'Bridal & Facial' },
                  { src: SAHULAT_IMAGES.plumbingGeyser, label: 'Plumbing & RO', role: 'Geyser & Leak' },
                  { src: SAHULAT_IMAGES.cleaningSofa, label: '160°C Cleaning', role: 'Sofa & Kitchen' },
                ]}
              />
              <main className="max-w-6xl mx-auto px-4 py-10">
                <ServicesDirectory
                  key={emergencyTriggerKey}
                  services={services}
                  providers={providers}
                  user={null}
                  token={null}
                  city={city}
                  setCity={setCity}
                  walletBalance={0}
                  onRequireAuth={askAuth}
                  onSelectTradeTheme={handleSelectTradeTheme}
                  onBookingCreated={() => {}}
                  onToast={showToast}
                />
              </main>
            </div>
          );
        case 'cleaning':
          return (
            <CleaningStudioPage
              services={services}
              providers={providers}
              user={null}
              token={null}
              city={city}
              walletBalance={0}
              onRequireAuth={askAuth}
              onBookingCreated={() => {}}
              onToast={showToast}
            />
          );
        case 'plumbing':
          return (
            <PlumbingStudioPage
              services={services}
              providers={providers}
              user={null}
              token={null}
              city={city}
              walletBalance={0}
              onRequireAuth={askAuth}
              onBookingCreated={() => {}}
              onToast={showToast}
            />
          );
        case 'clinical':
          return (
            <ClinicalStudioPage
              services={services}
              providers={providers}
              user={null}
              token={null}
              city={city}
              walletBalance={0}
              onRequireAuth={askAuth}
              onBookingCreated={() => {}}
              onToast={showToast}
            />
          );
        case 'packages':
          return (
            <SmartBundlePage
              services={services}
              providers={providers}
              user={null}
              token={null}
              city={city}
              walletBalance={0}
              onRequireAuth={askAuth}
              onBookingCreated={() => {}}
              onToast={showToast}
            />
          );
        case 'track':
          return <TrackOrderPage onRequireAuth={askAuth} whatsappNumber={whatsappNumber} />;
        case 'providers':
          return (
            <ProvidersPage
              providers={providers}
              services={services}
              city={city}
              setCity={setCity}
              setPub={setPub}
            />
          );
        case 'pricing':
          return <PricingPage setPub={setPub} />;
        case 'about':
          return <AboutPage />;
        case 'help':
          return <HelpPage />;
        case 'login':
        case 'register':
          return (
            <AuthPage
              initialMode={pub}
              needsAdminSetup={needsAdminSetup}
              services={services}
              onAuthenticated={handleAuthenticated}
            />
          );
        default:
          return <LandingPage setPub={setPub} />;
      }
    };

    const isAuthRoute = pub === 'login' || pub === 'register';

    return (
      <div className="min-h-screen bg-cream text-ink">
        <SvgDefs />
        <PubHeader
          pub={pub}
          setPub={setPub}
          services={services}
          providers={providers}
          city={city}
          setCity={setCity}
          onEmergency={triggerEmergencyFlow}
        />
        {renderPublicView()}
        {!isAuthRoute && <Footer setPub={setPub} />}
        <SahulatConcierge
          services={services}
          onRecommendService={(_svc, emergency) => {
            if (emergency) {
              triggerEmergencyFlow();
            } else {
              setPub('services');
              window.scrollTo(0, 0);
            }
          }}
        />
        <FloatingWhatsApp whatsappNumber={whatsappNumber} />
        <CursorAndCurtain />
        {toast && (
          <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 bg-ink text-cream text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xl z-50">
            {toast}
          </div>
        )}
      </div>
    );
  }

  // Authenticated Role-Protected Shell
  const navByRole: Record<PublicUser['role'], Array<[string, string]>> = {
    customer: [
      ['home', 'Find Services'],
      ['bookings', 'My Bookings'],
      ['passport', 'Service Passport'],
      ['wallet', 'Wallet'],
      ['notifs', 'Notifications'],
      ['prof', 'Profile'],
    ],
    provider: [
      ['dash', 'Dashboard'],
      ['jobs', 'Job Requests'],
      ['earn', 'Earnings'],
      ['verify', 'Verification'],
      ['notifs', 'Notifications'],
      ['prof', 'Profile'],
    ],
    admin: [
      ['dash', 'Overview'],
      ['provs', 'Providers'],
      ['users', 'Customers'],
      ['allb', 'Dispatch'],
      ['svcs', 'Services'],
      ['finance', 'Finance'],
      ['audit', 'Audit'],
      ['notifs', 'Notifications'],
      ['prof', 'Profile'],
    ],
  };

  const roleNav = navByRole[user.role];
  const currentTabTitle = (roleNav.find(([k]) => k === pg) || roleNav[0])[1];
  const portalHeroTheme: TradeTheme =
    user.role === 'customer' && pg === 'home'
      ? serviceTheme
      : user.role === 'provider'
        ? 'carpentry'
        : user.role === 'admin'
          ? 'doctor'
          : 'default';
  const roleHeroImg =
    user.role === 'customer' && pg === 'home'
      ? getThemeHeroImg(serviceTheme)
      : user.role === 'customer'
        ? SAHULAT_IMAGES.room
        : user.role === 'provider'
          ? SAHULAT_IMAGES.elec
          : SAHULAT_IMAGES.doc;

  return (
    <div className="min-h-screen bg-cream text-ink">
      <SvgDefs />
      <PortalNav
        user={user}
        pg={pg}
        setPg={setPg}
        navItems={roleNav}
        walletBalance={walletData.balance}
        notifications={notifications}
        onMarkAllRead={async () => {
          await api.markNotificationsRead(token);
          await refreshAuthenticated();
        }}
        onLogout={handleLogout}
      />

      <PageHero
        compact
        title={currentTabTitle}
        sub={`Signed in as ${user.name} · ${user.role}`}
        img={roleHeroImg}
        theme={portalHeroTheme}
        replayKey={heroReplayKey}
        onReplay={() => setHeroReplayKey((k) => k + 1)}
        gallery={[
          { src: SAHULAT_IMAGES.doctorVitals, label: 'Clinic & RN', role: 'PMDC Verified' },
          { src: SAHULAT_IMAGES.beautyBridal, label: 'Beautician', role: 'Home Studio' },
          { src: SAHULAT_IMAGES.plumbingGeyser, label: 'Plumbing & RO', role: '60m Dispatch' },
          { src: SAHULAT_IMAGES.electricalSolar, label: 'Electrical & Solar', role: 'UPS & HVAC' },
        ]}
      />

      <main className="max-w-7xl mx-auto px-4 py-7 pb-28 md:pb-12" key={pg}>
        <WorkspacePortal
          user={user}
          token={token}
          pg={pg}
          setPg={setPg}
          city={city}
          setCity={setCity}
          whatsappNumber={whatsappNumber}
          services={services}
          providers={providers}
          bookings={bookings}
          walletData={walletData}
          notifications={notifications}
          adminData={adminData}
          pendingApproval={pendingApproval}
          onRefreshAll={refreshAuthenticated}
          onUpdateUser={setUser}
          onUpdateWallet={(bal, txs) =>
            setWalletData((prev) => ({
              balance: bal,
              transactions: txs ?? prev.transactions,
            }))
          }
          onSelectTradeTheme={handleSelectTradeTheme}
          onToast={showToast}
        />
      </main>

      <SahulatConcierge
        services={services}
        onRecommendService={(_svc, emergency) => {
          if (user.role === 'customer') {
            setPg('home');
            if (emergency) showToast('Tap "Request Emergency Service" at the top of Find Services.');
          }
        }}
        onOpenPortal={() => {
          if (user.role === 'customer') setPg('passport');
          else setPg('dash');
        }}
      />
      <FloatingWhatsApp
        whatsappNumber={whatsappNumber}
        user={user}
        activeBooking={
          bookings.find((b) => b.status !== 'completed' && b.status !== 'cancelled') ||
          bookings[0] ||
          null
        }
      />
      <CursorAndCurtain />

      {toast && (
        <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 glass-dark text-cream text-sm font-semibold px-5 py-2.5 rounded-2xl shadow-2xl z-50">
          {toast}
        </div>
      )}
    </div>
  );
}
