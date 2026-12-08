import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { api } from '../lib/api';
import type { EducationClassMode, PublicUser, ServiceItem, UserRole } from '../types/sahulat';
import type { PublicRoute } from './Header';
import { SAHULAT_IMAGES, SAHULAT_LOGO_PATH } from './SahulatDefs';

export type AuthPortalMode =
  | 'login'
  | 'register'
  | 'customer-login'
  | 'customer-register'
  | 'provider-login'
  | 'provider-register'
  | 'admin-login'
  | 'admin-register';

interface AuthPageProps {
  initialMode: AuthPortalMode;
  needsAdminSetup: boolean;
  envPasscodeActive?: boolean;
  services: ServiceItem[];
  onNavigate?: (route: PublicRoute) => void;
  onAuthenticated: (token: string, user: PublicUser) => void;
}

function getPasswordStrength(pw: string): number {
  return [pw.length >= 8, /[A-Z]/.test(pw), /[0-9]/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(
    Boolean
  ).length;
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  error,
  right,
  dark = false,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  placeholder?: string;
  error?: string;
  right?: ReactNode;
  dark?: boolean;
}) {
  return (
    <label className={`block mb-3 text-sm font-bold ${dark ? 'text-cream' : 'text-ink'}`}>
      {label}
      <div className="relative mt-1">
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-xl border px-4 py-3 font-normal text-sm focus:outline-none transition ${
            dark
              ? `bg-white/10 text-cream placeholder:text-cream/40 ${
                  error ? 'border-red-400' : 'border-white/20 focus:border-gold'
                }`
              : `bg-white/85 backdrop-blur-md text-ink ${
                  error ? 'border-red-600' : 'border-ink/15 focus:border-wine'
                }`
          }`}
        />
        {right}
      </div>
      {error && (
        <span className={`text-xs font-semibold mt-0.5 block ${dark ? 'text-red-300' : 'text-red-700'}`}>
          {error}
        </span>
      )}
    </label>
  );
}

export function AuthPage({
  initialMode,
  needsAdminSetup,
  envPasscodeActive = false,
  services,
  onNavigate,
  onAuthenticated,
}: AuthPageProps) {
  const deriveState = (p: AuthPortalMode) => {
    if (p === 'admin-register') return { portal: 'admin' as UserRole, action: 'register' as 'login' | 'register' | 'claim' };
    if (p === 'admin-login') return { portal: 'admin' as UserRole, action: 'login' as 'login' | 'register' | 'claim' };
    if (p === 'provider-login') return { portal: 'provider' as UserRole, action: 'login' as 'login' | 'register' | 'claim' };
    if (p === 'provider-register') return { portal: 'provider' as UserRole, action: 'register' as 'login' | 'register' | 'claim' };
    if (p === 'customer-register' || p === 'register') return { portal: 'customer' as UserRole, action: 'register' as 'login' | 'register' | 'claim' };
    return { portal: 'customer' as UserRole, action: 'login' as 'login' | 'register' | 'claim' };
  };

  const initial = deriveState(initialMode);
  const [portalRole, setPortalRole] = useState<UserRole>(initial.portal);
  const [mode, setMode] = useState<'login' | 'register' | 'claim'>(initial.action);
  const [showChoiceHub, setShowChoiceHub] = useState(initialMode === 'register');
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Karachi');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [specialty, setSpecialty] = useState(
    services[0]?.title || 'Master Plumbing, Geyser & RO Filtration'
  );
  const [subjectsText, setSubjectsText] = useState('Quran Nazra & Tajweed, Mathematics, Science');
  const [classModes, setClassModes] = useState<EducationClassMode[]>(['physical', 'online']);
  const [cnic, setCnic] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [terms, setTerms] = useState(false);

  // 6-Digit Demo OTP Verification state
  const [otpChallengeId, setOtpChallengeId] = useState('');
  const [generatedDemoCode, setGeneratedDemoCode] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusError, setStatusError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const next = deriveState(initialMode);
    setPortalRole(next.portal);
    setMode(next.action);
    setShowChoiceHub(initialMode === 'register');
    setFieldErrors({});
    setStatusError('');
    resetOtpState();
  }, [initialMode]);

  const strengthScore = getPasswordStrength(password);
  const isAdminPortal = portalRole === 'admin';
  const isProviderSignup = mode === 'register' && portalRole === 'provider';
  const isEducationSpecialty = /tutor|tuition|quran|madrasa|islamic|school|math|science|english/i.test(
    specialty
  );

  const resetOtpState = () => {
    setOtpChallengeId('');
    setGeneratedDemoCode('');
    setOtpInput('');
    setOtpVerified(false);
  };

  const switchPortalAndMode = (targetRole: UserRole, targetMode: 'login' | 'register' | 'claim') => {
    setPortalRole(targetRole);
    setMode(targetMode);
    setShowChoiceHub(false);
    setFieldErrors({});
    setStatusError('');
    resetOtpState();
    if (onNavigate) {
      if (targetRole === 'admin') {
        onNavigate(targetMode === 'register' ? 'admin-register' : 'admin-login');
      } else if (targetRole === 'provider') {
        onNavigate(targetMode === 'register' ? 'provider-register' : 'provider-login');
      } else {
        onNavigate(targetMode === 'register' ? 'customer-register' : 'customer-login');
      }
    }
  };

  const toggleClassMode = (m: EducationClassMode) => {
    setClassModes((prev) => {
      if (prev.includes(m)) {
        return prev.length > 1 ? prev.filter((item) => item !== m) : prev;
      }
      return [...prev, m];
    });
  };

  const handleRequestDemoOtp = async () => {
    setStatusError('');
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFieldErrors((prev) => ({
        ...prev,
        email: 'Enter a valid email address first to generate a Demo OTP',
      }));
      return;
    }
    setOtpBusy(true);
    try {
      const res = await api.requestDemoOtp({
        email: trimmedEmail,
        purpose: mode === 'register' ? 'register' : 'login',
      });
      setOtpChallengeId(res.challengeId);
      setGeneratedDemoCode(res.demoCode);
      setOtpInput('');
      setOtpVerified(false);
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.otp;
        delete next.email;
        return next;
      });
    } catch (err) {
      setStatusError((err as Error).message || 'Could not generate Demo OTP.');
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyDemoOtp = async () => {
    if (!otpChallengeId || !/^\d{6}$/.test(otpInput.trim())) {
      setFieldErrors((prev) => ({ ...prev, otp: 'Enter the 6-digit Demo OTP code' }));
      return;
    }
    setOtpBusy(true);
    setStatusError('');
    try {
      await api.verifyDemoOtp({ challengeId: otpChallengeId, code: otpInput.trim() });
      setOtpVerified(true);
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.otp;
        return next;
      });
    } catch (err) {
      setOtpVerified(false);
      setFieldErrors((prev) => ({
        ...prev,
        otp: (err as Error).message || 'Demo OTP does not match',
      }));
    } finally {
      setOtpBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatusError('');
    const errs: Record<string, string> = {};
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

    if (!emailValid) errs.email = 'Enter a valid email address';

    if (mode === 'claim' && isAdminPortal) {
      if (name.trim().length < 2) errs.name = 'Enter administrator full name';
      if (password.length < 8) errs.password = 'Admin password must be at least 8 characters';
      setFieldErrors(errs);
      if (Object.keys(errs).length > 0) return;

      setLoading(true);
      try {
        const res = await api.setupAdmin({
          name: name.trim(),
          email: email.trim(),
          password,
          city,
        });
        onAuthenticated(res.token, res.user);
      } catch (err) {
        setStatusError((err as Error).message || 'Could not claim admin account.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!otpChallengeId) {
      errs.otp = 'Generate your 6-digit Demo OTP below before continuing';
    } else if (!otpVerified && !/^\d{6}$/.test(otpInput.trim())) {
      errs.otp = 'Enter the 6-digit Demo OTP code';
    }

    if (mode === 'login') {
      if (!password) errs.password = 'Enter your password';
      setFieldErrors(errs);
      if (Object.keys(errs).length > 0) return;

      setLoading(true);
      try {
        const res = isAdminPortal
          ? await api.adminLogin({
              email: email.trim(),
              password,
              otpChallengeId,
              demoOtp: otpInput.trim(),
            })
          : await api.login({
              email: email.trim(),
              password,
              expectedRole: portalRole,
              otpChallengeId,
              demoOtp: otpInput.trim(),
            });
        onAuthenticated(res.token, res.user);
      } catch (err) {
        setStatusError((err as Error).message || 'Sign in failed.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'register' && isAdminPortal) {
      if (name.trim().length < 2) errs.name = 'Enter administrator full name';
      if (password.length < 8) errs.password = 'Admin password must be at least 8 characters';
      if (password !== confirmPassword) errs.confirmPassword = 'Passwords do not match';
      if (!needsAdminSetup && !adminPasscode.trim()) {
        errs.adminPasscode = 'Enter the server ADMIN_PASSCODE from .env';
      }
      if (!terms) errs.terms = 'Please accept the Admin Governance Terms';
      setFieldErrors(errs);
      if (Object.keys(errs).length > 0) return;

      setLoading(true);
      try {
        const res = await api.registerAdmin({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
          city,
          adminPasscode: adminPasscode.trim() || undefined,
          otpChallengeId,
          demoOtp: otpInput.trim(),
        });
        onAuthenticated(res.token, res.user);
      } catch (err) {
        setStatusError((err as Error).message || 'Admin registration failed.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Standard signup path permits 'customer' or 'provider'
    const signupRole: 'customer' | 'provider' = portalRole === 'provider' ? 'provider' : 'customer';

    if (name.trim().length < 2) errs.name = 'Enter your full name';
    if (phone.trim().length < 7) errs.phone = 'Enter a valid phone number';
    if (password.length < 6) errs.password = 'Use at least 6 characters (8+ recommended)';
    if (password !== confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (signupRole === 'provider' && !/^\d{13}$/.test(cnic.trim())) {
      errs.cnic = 'CNIC must be 13 digits (no dashes)';
    }
    if (!terms) errs.terms = 'Please accept the Terms and Privacy Policy';

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const parsedSubjects = isEducationSpecialty
      ? subjectsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 8)
      : undefined;

    setLoading(true);
    try {
      const res = await api.register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role: signupRole,
        city,
        specialty: signupRole === 'provider' ? specialty : undefined,
        subjects: signupRole === 'provider' ? parsedSubjects : undefined,
        classModes: signupRole === 'provider' && isEducationSpecialty ? classModes : undefined,
        cnic: signupRole === 'provider' ? cnic.trim() : undefined,
        otpChallengeId,
        demoOtp: otpInput.trim(),
      });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setStatusError((err as Error).message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const toggleBtn = (
    <button
      type="button"
      onClick={() => setShowPassword(!showPassword)}
      className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold ${
        isAdminPortal ? 'text-gold' : 'text-wine'
      }`}
      aria-label="Toggle password visibility"
    >
      {showPassword ? 'HIDE' : 'SHOW'}
    </button>
  );

  const asideImg =
    portalRole === 'provider'
      ? SAHULAT_IMAGES.specialistBanner
      : portalRole === 'admin'
        ? SAHULAT_IMAGES.glassBanner
        : SAHULAT_IMAGES.family;

  const heading = isAdminPortal
    ? mode === 'claim'
      ? ['Initialize Admin Vault', 'First-run governance setup: register the root marketplace administrator.']
      : mode === 'register'
        ? ['Admin Account Signup', 'Protected administrator registration — requires unclaimed setup or .env ADMIN_PASSCODE.']
        : ['Administrator Login', 'Isolated governance portal — restricted to verified Sahulat administrators.']
    : portalRole === 'provider'
      ? mode === 'register'
        ? ['Service Provider Signup', 'Apply as a verified plumber, electrician, doctor, beautician, cleaner, or educator.']
        : ['Service Provider Login', 'Access your assigned jobs, availability toggle, and payout earnings.']
      : mode === 'register'
        ? ['Customer Signup', 'Book verified repairs, doctors, beauticians, and Online/Home education services.']
        : ['Customer Login', 'Sign in to manage service bookings, classes, wallet, and complaints.'];

  return (
    <main
      className={`min-h-[86vh] grid lg:grid-cols-5 ${
        isAdminPortal ? 'bg-ink text-cream' : 'bg-cream text-ink'
      }`}
    >
      {/* Left Brand Showcase */}
      <aside className="hidden lg:block lg:col-span-2 relative bg-ink text-cream overflow-hidden">
        <img
          alt="Sahulat verified portal showcase"
          src={asideImg}
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div
          className={`absolute inset-0 ${
            isAdminPortal
              ? 'bg-gradient-to-t from-black via-ink/85 to-[#2A0710]/80'
              : 'bg-gradient-to-t from-wined via-wine/55 to-ink/80'
          }`}
        />
        <div className="relative h-full p-10 flex flex-col justify-between">
          <div className="inline-flex glass-surface-strong rounded-2xl px-5 py-3 w-fit shadow-2xl">
            <img
              src={SAHULAT_LOGO_PATH}
              alt="Sahulat Crest"
              className="h-16 w-auto object-contain mix-blend-multiply"
            />
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-gold bg-white/10 px-3 py-1 rounded-full mb-4">
              {isAdminPortal ? (
                <>
                  <Lock className="w-3.5 h-3.5" /> Role-Protected Admin Portal
                </>
              ) : portalRole === 'provider' ? (
                <>
                  <Briefcase className="w-3.5 h-3.5" /> Specialist &amp; Educator Portal
                </>
              ) : (
                <>
                  <UserCheck className="w-3.5 h-3.5" /> Household &amp; Student Portal
                </>
              )}
            </span>

            <div className="font-display font-extrabold text-4xl xl:text-5xl leading-[1.05]">
              {isAdminPortal ? (
                <>
                  Command &amp;
                  <br />
                  <span className="font-serif italic text-gold font-normal">governance.</span>
                </>
              ) : portalRole === 'provider' ? (
                <>
                  Serve with craft,
                  <br />
                  <span className="font-serif italic text-gold font-normal">teach with trust.</span>
                </>
              ) : (
                <>
                  Everyday help,
                  <br />
                  <span className="font-serif italic text-gold font-normal">verified.</span>
                </>
              )}
            </div>

            <ul className="mt-6 grid gap-2 text-cream/90 text-sm">
              {isAdminPortal ? (
                <>
                  <li>✦ Strict backend RBAC &amp; public signup locked out</li>
                  <li>✦ Provider CNIC approvals, dispatch &amp; fee ledger</li>
                  <li>✦ Complaints resolution, reviews moderation &amp; audit trail</li>
                </>
              ) : portalRole === 'provider' ? (
                <>
                  <li>✦ Scoped to your jobs, reviews &amp; payout earnings</li>
                  <li>✦ Supports Online &amp; Physical Home Tuition / Quran classes</li>
                  <li>✦ Instant availability toggle &amp; 4-digit PIN handoff</li>
                </>
              ) : (
                <>
                  <li>✦ Book home services, clinical visits &amp; tuition classes</li>
                  <li>✦ Wallet vouchers, Service Passport &amp; complaints desk</li>
                  <li>✦ 60-minute Emergency Dispatch &amp; 6-digit Demo OTP</li>
                </>
              )}
            </ul>
          </div>
        </div>
      </aside>

      {/* Right Form Area */}
      <section className="lg:col-span-3 grid place-items-center px-4 sm:px-6 py-10">
        {showChoiceHub ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-4xl"
          >
            <div className="text-center mb-8">
              <span className="text-xs font-bold tracking-widest uppercase text-wine">
                SAHULAT 3-PORTAL SIGNUP
              </span>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-ink mt-1">
                Choose your account type
              </h1>
              <p className="text-sm text-ink/65 mt-2">
                Select Customer, Service Provider, or Admin to create your role-protected Sahulat account.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {/* 1. User / Customer */}
              <button
                type="button"
                onClick={() => switchPortalAndMode('customer', 'register')}
                className="group text-left rounded-3xl bg-paper border-2 border-ink/10 hover:border-wine p-6 shadow-lg hover:shadow-xl transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-wine/10 text-wine grid place-items-center group-hover:bg-wine group-hover:text-cream transition">
                      <UserCheck className="w-6 h-6" />
                    </div>
                    <span className="font-mono text-xs font-bold text-wine/70">01 · USER</span>
                  </div>
                  <h2 className="font-display font-extrabold text-xl text-ink">Customer / User</h2>
                  <p className="text-xs sm:text-sm text-ink/65 mt-2 leading-relaxed">
                    Book plumbers, sanitization, beauticians, doctors, and home/online education &amp; Quran classes.
                  </p>
                </div>
                <div className="mt-6 inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-wine">
                  <span>Sign up as Customer</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                </div>
              </button>

              {/* 2. Service Provider */}
              <button
                type="button"
                onClick={() => switchPortalAndMode('provider', 'register')}
                className="group text-left rounded-3xl bg-wine text-cream border-2 border-wine hover:border-gold p-6 shadow-lg hover:shadow-xl transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-white/15 text-gold grid place-items-center group-hover:bg-gold group-hover:text-ink transition">
                      <Briefcase className="w-6 h-6" />
                    </div>
                    <span className="font-mono text-xs font-bold text-gold">02 · PROVIDER</span>
                  </div>
                  <h2 className="font-display font-extrabold text-xl text-cream">Service Provider</h2>
                  <p className="text-xs sm:text-sm text-cream/80 mt-2 leading-relaxed">
                    Apply as a CNIC-verified plumber, electrician, doctor, nurse, beautician, cleaner, or educator.
                  </p>
                </div>
                <div className="mt-6 inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gold">
                  <span>Sign up as Provider</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                </div>
              </button>

              {/* 3. Admin (Passcode / Setup Protected) */}
              <button
                type="button"
                onClick={() => switchPortalAndMode('admin', 'register')}
                className="group text-left rounded-3xl bg-ink text-cream border-2 border-white/15 hover:border-gold p-6 shadow-lg hover:shadow-xl transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-gold/20 text-gold grid place-items-center group-hover:bg-gold group-hover:text-ink transition">
                      <Lock className="w-6 h-6" />
                    </div>
                    <span className="font-mono text-xs font-bold text-gold">03 · ADMIN</span>
                  </div>
                  <h2 className="font-display font-extrabold text-xl text-cream">Admin</h2>
                  <p className="text-xs sm:text-sm text-cream/75 mt-2 leading-relaxed">
                    Create or sign in to an Administrator console (requires server ADMIN_PASSCODE or first-run claim).
                  </p>
                </div>
                <div className="mt-6 inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gold">
                  <span>Continue to Admin</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                </div>
              </button>
            </div>

            <div className="mt-8 text-center text-sm text-ink/65 space-y-2">
              <div className="flex flex-wrap items-center justify-center gap-4">
                <span>Already registered?</span>
                <button
                  type="button"
                  onClick={() => switchPortalAndMode('customer', 'login')}
                  className="font-bold text-wine hover:underline"
                >
                  Customer Login
                </button>
                <button
                  type="button"
                  onClick={() => switchPortalAndMode('provider', 'login')}
                  className="font-bold text-wine hover:underline"
                >
                  Service Provider Login
                </button>
                <button
                  type="button"
                  onClick={() => switchPortalAndMode('admin', 'login')}
                  className="font-bold text-ink hover:text-wine hover:underline"
                >
                  Admin Login
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          <div
            className={`w-full max-w-md rounded-3xl p-6 sm:p-8 ${
              isAdminPortal
                ? 'bg-[#171113] border border-white/15 shadow-2xl text-cream'
                : 'glass-surface-strong text-ink'
            }`}
          >
            {/* Portal Role Indicator & Switcher */}
            {!isAdminPortal ? (
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex gap-1 bg-wine/10 rounded-full p-1">
                  <button
                    type="button"
                    onClick={() => switchPortalAndMode('customer', mode === 'claim' ? 'login' : mode)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                      portalRole === 'customer' ? 'bg-wine text-cream shadow' : 'text-wine'
                    }`}
                  >
                    Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => switchPortalAndMode('provider', mode === 'claim' ? 'login' : mode)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                      portalRole === 'provider' ? 'bg-ink text-cream shadow' : 'text-ink/75'
                    }`}
                  >
                    Service Provider
                  </button>
                </div>

                <div className="flex gap-1 bg-ink/5 rounded-full p-1">
                  <button
                    type="button"
                    onClick={() => switchPortalAndMode(portalRole, 'login')}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                      mode === 'login' ? 'bg-paper text-ink shadow-sm' : 'text-ink/60'
                    }`}
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() => switchPortalAndMode(portalRole, 'register')}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                      mode === 'register' ? 'bg-paper text-ink shadow-sm' : 'text-ink/60'
                    }`}
                  >
                    Sign up
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-white/10">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold">
                  <Lock className="w-3.5 h-3.5" /> Admin Portal
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => switchPortalAndMode('admin', 'login')}
                    className={`text-[11px] font-bold px-3 py-1 rounded-full transition ${
                      mode === 'login' ? 'bg-gold text-ink' : 'bg-white/10 text-cream/80'
                    }`}
                  >
                    Admin Login
                  </button>
                  <button
                    type="button"
                    onClick={() => switchPortalAndMode('admin', 'register')}
                    className={`text-[11px] font-bold px-3 py-1 rounded-full transition ${
                      mode !== 'login' ? 'bg-gold text-ink' : 'bg-white/10 text-cream/80'
                    }`}
                  >
                    Admin Signup
                  </button>
                  <button
                    type="button"
                    onClick={() => switchPortalAndMode('customer', 'login')}
                    className="text-[11px] font-semibold text-cream/65 hover:text-cream ml-1"
                  >
                    User
                  </button>
                </div>
              </div>
            )}

            <h1 className={`font-display font-extrabold text-3xl ${isAdminPortal ? 'text-cream' : 'text-ink'}`}>
              {heading[0]}
            </h1>
            <p className={`mt-1 mb-5 text-sm ${isAdminPortal ? 'text-cream/65' : 'text-ink/60'}`}>
              {heading[1]}
            </p>

            {statusError && (
              <div
                className={`mb-4 rounded-xl text-xs font-semibold px-4 py-3 ${
                  isAdminPortal
                    ? 'bg-red-950/70 border border-red-400/30 text-red-200'
                    : 'bg-red-100 text-red-800'
                }`}
                role="alert"
              >
                {statusError}
              </div>
            )}

            {isAdminPortal && needsAdminSetup && mode !== 'claim' && (
              <div className="mb-4 rounded-xl bg-gold/15 border border-gold/30 px-4 py-3 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-cream">
                  First launch: no administrator claimed yet.
                </span>
                <button
                  type="button"
                  onClick={() => setMode('claim')}
                  className="text-xs font-bold bg-gold text-ink rounded-full px-3 py-1 shrink-0"
                >
                  Setup Admin
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {mode !== 'login' && (
                <Field
                  label="Full name"
                  value={name}
                  onChange={setName}
                  placeholder="e.g. Ayesha Khan"
                  error={fieldErrors.name}
                  dark={isAdminPortal}
                />
              )}

              <Field
                label="Email"
                type="email"
                value={email}
                onChange={(val) => {
                  setEmail(val);
                  if (otpChallengeId) resetOtpState();
                }}
                placeholder={isAdminPortal ? 'admin@sahulat.pk' : 'you@example.com'}
                error={fieldErrors.email}
                dark={isAdminPortal}
              />

              {mode === 'register' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Field
                      label="Phone"
                      value={phone}
                      onChange={setPhone}
                      placeholder="0300-1234567"
                      error={fieldErrors.phone}
                      dark={isAdminPortal}
                    />
                    <label className={`block mb-3 text-sm font-bold ${isAdminPortal ? 'text-cream' : 'text-ink'}`}>
                      City
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className={`mt-1 w-full rounded-xl border px-3 py-3 text-sm font-normal ${
                          isAdminPortal
                            ? 'border-white/20 bg-white/10 text-cream'
                            : 'border-ink/15 bg-paper text-ink'
                        }`}
                      >
                        {['Karachi', 'Lahore', 'Islamabad'].map((c) => (
                          <option key={c} value={c} className="text-ink">
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {isAdminPortal && (
                    <Field
                      label={
                        needsAdminSetup
                          ? 'Admin Passcode (optional for first admin claim)'
                          : 'Admin Passcode (from .env ADMIN_PASSCODE)'
                      }
                      type={showPassword ? 'text' : 'password'}
                      value={adminPasscode}
                      onChange={setAdminPasscode}
                      placeholder={
                        envPasscodeActive
                          ? 'Enter server ADMIN_PASSCODE'
                          : needsAdminSetup
                            ? 'Leave blank to claim initial Admin'
                            : 'Requires server ADMIN_PASSCODE in .env'
                      }
                      error={fieldErrors.adminPasscode}
                      dark
                    />
                  )}

                  {isProviderSignup && (
                    <>
                      <label className="block mb-3 text-sm font-bold text-ink">
                        Primary Trade / Teaching Field
                        <select
                          value={specialty}
                          onChange={(e) => setSpecialty(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-ink/15 bg-paper px-3 py-3 text-sm font-normal"
                        >
                          <optgroup label="Education, Tutors, Quran &amp; Madrasa">
                            {services
                              .filter((s) => s.category === 'Education & Tuition')
                              .map((s) => (
                                <option key={s.id} value={s.title}>
                                  {s.title}
                                </option>
                              ))}
                            <option value="Home Tutor (Math, Science & English)">
                              Home Tutor (Math, Science &amp; English)
                            </option>
                            <option value="Qari / Alima (Quran & Madrasa Hifz)">
                              Qari / Alima (Quran &amp; Madrasa Hifz)
                            </option>
                          </optgroup>
                          <optgroup label="Doctors &amp; Clinical Care">
                            {services
                              .filter(
                                (s) =>
                                  s.category === 'Clinical Health' &&
                                  !(s.title + ' ' + s.summary)
                                    .toLowerCase()
                                    .match(/beaut|facial|aesthetic|salon/)
                              )
                              .map((s) => (
                                <option key={s.id} value={s.title}>
                                  {s.title}
                                </option>
                              ))}
                          </optgroup>
                          <optgroup label="Beauticians &amp; Aesthetic Care">
                            {services
                              .filter((s) =>
                                (s.title + ' ' + s.summary)
                                  .toLowerCase()
                                  .match(/beaut|facial|aesthetic|salon/)
                              )
                              .map((s) => (
                                <option key={s.id} value={s.title}>
                                  {s.title}
                                </option>
                              ))}
                          </optgroup>
                          <optgroup label="Home Infrastructure &amp; Trades">
                            {services
                              .filter((s) => s.category === 'Home Care')
                              .map((s) => (
                                <option key={s.id} value={s.title}>
                                  {s.title}
                                </option>
                              ))}
                          </optgroup>
                          <optgroup label="Cleaning &amp; Sanitization">
                            {services
                              .filter((s) => s.category === 'Sanitization')
                              .map((s) => (
                                <option key={s.id} value={s.title}>
                                  {s.title}
                                </option>
                              ))}
                          </optgroup>
                        </select>
                      </label>

                      {isEducationSpecialty && (
                        <div className="mb-3 rounded-2xl border border-wine/20 bg-wine/5 p-3.5 space-y-3">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-wine">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Education &amp; Class Mode Preferences</span>
                          </div>
                          <div>
                            <div className="text-xs font-bold text-ink mb-1.5">Class Modes Offered</div>
                            <div className="grid grid-cols-2 gap-2">
                              {(
                                [
                                  ['physical', 'Physical / Home Tuition'],
                                  ['online', 'Online Video Class'],
                                ] as const
                              ).map(([m, label]) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => toggleClassMode(m)}
                                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                                    classModes.includes(m)
                                      ? 'bg-wine text-cream border-wine'
                                      : 'bg-white text-ink/70 border-ink/15'
                                  }`}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <Field
                            label="Subjects Taught (comma-separated)"
                            value={subjectsText}
                            onChange={setSubjectsText}
                            placeholder="Quran Tajweed, Mathematics, Science, English"
                          />
                        </div>
                      )}

                      <Field
                        label="CNIC number"
                        value={cnic}
                        onChange={(val) => setCnic(val.replace(/\D/g, '').slice(0, 13))}
                        placeholder="13 digits (no dashes)"
                        error={fieldErrors.cnic}
                      />
                    </>
                  )}
                </>
              )}

              <Field
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={setPassword}
                placeholder={mode === 'login' ? '••••••••' : 'Min 6–8 characters'}
                error={fieldErrors.password}
                right={toggleBtn}
                dark={isAdminPortal}
              />

              {mode === 'register' && (
                <>
                  <div className="flex gap-1 -mt-1 mb-3">
                    {[1, 2, 3, 4].map((level) => (
                      <span
                        key={level}
                        className={`h-1.5 flex-1 rounded ${
                          strengthScore >= level
                            ? strengthScore < 3
                              ? 'bg-amber-500'
                              : 'bg-emerald-600'
                            : 'bg-ink/15'
                        }`}
                      />
                    ))}
                  </div>

                  <Field
                    label="Confirm password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    placeholder="Re-enter password"
                    error={fieldErrors.confirmPassword}
                    dark={isAdminPortal}
                  />
                </>
              )}

              {/* 6-Digit Demo OTP Verification Flow */}
              {mode !== 'claim' && (
                <div
                  className={`my-3 rounded-2xl border p-3.5 space-y-2.5 ${
                    isAdminPortal
                      ? 'border-white/15 bg-white/5'
                      : 'border-wine/20 bg-cream/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        isAdminPortal ? 'text-gold' : 'text-wine'
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>6-Digit Demo OTP Verification</span>
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        isAdminPortal ? 'bg-gold/20 text-gold' : 'bg-wine/10 text-wine'
                      }`}
                    >
                      Demo Verification
                    </span>
                  </div>

                  {!otpChallengeId ? (
                    <button
                      type="button"
                      disabled={otpBusy}
                      onClick={handleRequestDemoOtp}
                      className={`w-full rounded-xl border font-bold text-xs py-2.5 transition ${
                        isAdminPortal
                          ? 'border-gold/40 bg-white/10 hover:bg-gold hover:text-ink text-gold'
                          : 'border-wine/30 bg-white/85 hover:bg-wine hover:text-cream text-wine'
                      }`}
                    >
                      {otpBusy ? 'Generating Demo Code...' : 'Generate 6-Digit Demo OTP'}
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <div
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                          isAdminPortal
                            ? 'bg-black/40 border-white/15'
                            : 'bg-white border-wine/20'
                        }`}
                      >
                        <div className="text-xs">
                          <span className={isAdminPortal ? 'text-cream/65 mr-1.5' : 'text-ink/60 mr-1.5'}>
                            Demo OTP Code:
                          </span>
                          <b
                            className={`font-mono text-sm tracking-widest ${
                              isAdminPortal ? 'text-gold' : 'text-wine'
                            }`}
                          >
                            {generatedDemoCode}
                          </b>
                        </div>
                        <button
                          type="button"
                          onClick={() => setOtpInput(generatedDemoCode)}
                          className={`text-[11px] font-bold hover:underline ${
                            isAdminPortal ? 'text-gold' : 'text-wine'
                          }`}
                        >
                          Autofill
                        </button>
                      </div>

                      <div className="flex gap-2">
                        <input
                          value={otpInput}
                          onChange={(e) => {
                            setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                            if (otpVerified) setOtpVerified(false);
                          }}
                          placeholder="Enter 6-digit OTP"
                          maxLength={6}
                          inputMode="numeric"
                          aria-label="6-digit Demo OTP"
                          className={`flex-1 rounded-xl border px-3 py-2 text-sm font-mono tracking-widest focus:outline-none ${
                            isAdminPortal
                              ? 'border-white/20 bg-black/50 text-cream focus:border-gold'
                              : 'border-ink/15 bg-white text-ink focus:border-wine'
                          }`}
                        />
                        <button
                          type="button"
                          disabled={otpBusy || otpInput.length !== 6 || otpVerified}
                          onClick={handleVerifyDemoOtp}
                          className={`rounded-xl px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1 transition ${
                            otpVerified
                              ? 'bg-emerald-700 text-white'
                              : isAdminPortal
                                ? 'bg-gold text-ink disabled:opacity-45'
                                : 'bg-ink text-cream disabled:opacity-45'
                          }`}
                        >
                          {otpVerified ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Verified</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Verify</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {fieldErrors.otp && (
                    <div className={`text-xs font-semibold ${isAdminPortal ? 'text-red-300' : 'text-red-700'}`}>
                      {fieldErrors.otp}
                    </div>
                  )}
                </div>
              )}

              {mode === 'register' && (
                <>
                  <label
                    className={`flex items-center gap-2 text-xs mb-2 cursor-pointer ${
                      isAdminPortal ? 'text-cream/85' : 'text-ink/80'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={terms}
                      onChange={(e) => setTerms(e.target.checked)}
                      className="accent-wine"
                    />
                    I agree to Sahulat verification, PIN handover, and privacy terms
                  </label>
                  {fieldErrors.terms && (
                    <div
                      className={`text-xs font-semibold mb-2 ${
                        isAdminPortal ? 'text-red-300' : 'text-red-700'
                      }`}
                    >
                      {fieldErrors.terms}
                    </div>
                  )}

                  {portalRole === 'provider' && (
                    <p className="text-xs text-ink/55 mb-3">
                      Service provider applications undergo administrator CNIC approval before accepting bookings.
                    </p>
                  )}
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full mt-2 disabled:opacity-50 font-bold rounded-xl py-3.5 text-sm transition ${
                  isAdminPortal
                    ? 'bg-gold hover:bg-cream text-ink'
                    : 'bg-wine hover:bg-wined text-cream'
                }`}
              >
                {loading
                  ? 'Authenticating...'
                  : mode === 'claim'
                    ? 'Initialize Admin Account'
                    : isAdminPortal
                      ? mode === 'register'
                        ? 'Create Admin Account'
                        : 'Verify & Enter Admin Console'
                      : mode === 'login'
                        ? `Sign in as ${portalRole === 'provider' ? 'Service Provider' : 'Customer'}`
                        : `Create ${portalRole === 'provider' ? 'Service Provider' : 'Customer'} Account`}
              </button>
            </form>

            {!isAdminPortal && (
              <div className="text-xs text-center mt-5 text-ink/60 space-y-2">
                <div>
                  {mode === 'register' ? 'Already have an account?' : 'New to Sahulat?'}{' '}
                  <button
                    type="button"
                    className="font-bold text-wine hover:underline"
                    onClick={() =>
                      switchPortalAndMode(portalRole, mode === 'register' ? 'login' : 'register')
                    }
                  >
                    {mode === 'register' ? 'Log in here' : 'Create account'}
                  </button>
                </div>
                <div className="text-[11px] text-ink/45">
                  Platform staff?{' '}
                  <button
                    type="button"
                    onClick={() => switchPortalAndMode('admin', 'login')}
                    className="underline hover:text-wine"
                  >
                    Admin Security Portal
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
