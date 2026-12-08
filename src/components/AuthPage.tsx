import { useState, type FormEvent, type ReactNode } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import type { PublicUser, ServiceItem } from '../types/sahulat';
import { SAHULAT_IMAGES, SAHULAT_LOGO_PATH } from './SahulatDefs';

interface AuthPageProps {
  initialMode: 'login' | 'register';
  needsAdminSetup: boolean;
  services: ServiceItem[];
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
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  placeholder?: string;
  error?: string;
  right?: ReactNode;
}) {
  return (
    <label className="block mb-3 text-sm font-bold text-ink">
      {label}
      <div className="relative mt-1">
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-xl border bg-white/75 backdrop-blur-md px-4 py-3 font-normal text-sm focus:outline-none ${
            error ? 'border-red-600' : 'border-ink/15 focus:border-wine'
          }`}
        />
        {right}
      </div>
      {error && <span className="text-xs font-semibold text-red-700 mt-0.5 block">{error}</span>}
    </label>
  );
}

export function AuthPage({
  initialMode,
  needsAdminSetup,
  services,
  onAuthenticated,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'claim'>(initialMode);
  const [role, setRole] = useState<'customer' | 'provider'>('customer');
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Karachi');
  const [specialty, setSpecialty] = useState(
    services[0]?.title || 'Master Plumbing, Geyser & RO Filtration'
  );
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

  const strengthScore = getPasswordStrength(password);

  const resetOtpState = () => {
    setOtpChallengeId('');
    setGeneratedDemoCode('');
    setOtpInput('');
    setOtpVerified(false);
  };

  const switchMode = (next: 'login' | 'register' | 'claim') => {
    setMode(next);
    setFieldErrors({});
    setStatusError('');
    resetOtpState();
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

    if (mode === 'claim') {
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

    // Require 6-digit Demo OTP check on login & signup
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
        const res = await api.login({
          email: email.trim(),
          password,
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

    if (name.trim().length < 2) errs.name = 'Enter your full name';
    if (phone.trim().length < 7) errs.phone = 'Enter a valid phone number';
    if (password.length < 6) errs.password = 'Use at least 6 characters (8+ recommended)';
    if (password !== confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (role === 'provider' && !/^\d{13}$/.test(cnic.trim())) {
      errs.cnic = 'CNIC must be 13 digits (no dashes)';
    }
    if (!terms) errs.terms = 'Please accept the Terms and Privacy Policy';

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      const res = await api.register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role,
        city,
        specialty: role === 'provider' ? specialty : undefined,
        cnic: role === 'provider' ? cnic.trim() : undefined,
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
      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-wine"
      aria-label="Toggle password visibility"
    >
      {showPassword ? 'HIDE' : 'SHOW'}
    </button>
  );

  const heading =
    mode === 'login'
      ? ['Welcome back', 'Log in with 6-digit Demo OTP verification to manage bookings or jobs.']
      : mode === 'claim'
        ? ['Claim Marketplace Admin', 'First-run setup: initialize the root administrator account securely.']
        : ['Create your account', 'Join thousands booking verified home & healthcare visits across Pakistan.'];

  return (
    <main className="min-h-[85vh] grid lg:grid-cols-5 bg-cream">
      {/* Left Brand Showcase featuring Family Trust Photograph */}
      <aside className="hidden lg:block lg:col-span-2 relative bg-ink text-cream overflow-hidden">
        <img
          alt="Sahulat verified specialists visiting a family home"
          src={SAHULAT_IMAGES.family}
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-wined via-wine/55 to-ink/80" />
        <div className="relative h-full p-10 flex flex-col justify-between">
          <div className="inline-flex glass-surface-strong rounded-2xl px-5 py-3 w-fit shadow-2xl">
            <img
              src={SAHULAT_LOGO_PATH}
              alt="Sahulat Crest"
              className="h-16 w-auto object-contain mix-blend-multiply"
            />
          </div>

          <div>
            <div className="font-display font-extrabold text-5xl leading-[1.05]">
              Everyday help,
              <br />
              <span className="font-serif italic text-gold font-normal">verified.</span>
            </div>
            <ul className="mt-6 grid gap-2 text-cream/90 text-sm">
              <li>✦ 6-digit Demo OTP login &amp; signup verification</li>
              <li>✦ Sahulat Wallet, promo vouchers &amp; Service Passport history</li>
              <li>✦ 60-minute Emergency Dispatch &amp; 4-digit PIN handoff</li>
            </ul>
          </div>
        </div>
      </aside>

      {/* Right Auth Form */}
      <section className="lg:col-span-3 grid place-items-center px-5 py-10">
        <div className="w-full max-w-md glass-surface-strong rounded-3xl p-6 sm:p-8">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex gap-1.5 glass-pill-light rounded-full p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                  mode === 'login' ? 'bg-wine text-cream' : 'text-wine'
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                  mode === 'register' ? 'bg-wine text-cream' : 'text-wine'
                }`}
              >
                Create account
              </button>
              {needsAdminSetup && (
                <button
                  type="button"
                  onClick={() => switchMode('claim')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                    mode === 'claim' ? 'bg-ink text-cream' : 'text-ink/70'
                  }`}
                >
                  Claim Admin
                </button>
              )}
            </div>
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-ink">{heading[0]}</h1>
          <p className="text-ink/60 mt-1 mb-5 text-sm">{heading[1]}</p>

          {statusError && (
            <div className="mb-4 rounded-xl bg-red-100 text-red-800 text-xs font-semibold px-4 py-3" role="alert">
              {statusError}
            </div>
          )}

          {needsAdminSetup && mode !== 'claim' && (
            <div className="mb-4 rounded-xl bg-wine/10 border border-wine/20 px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-wine">
                First launch detected: no administrator claimed yet.
              </span>
              <button
                type="button"
                onClick={() => switchMode('claim')}
                className="text-xs font-bold bg-wine text-cream rounded-full px-3 py-1 shrink-0"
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
              placeholder="you@example.com"
              error={fieldErrors.email}
            />

            {mode === 'register' && (
              <>
                <div className="grid grid-cols-2 gap-1 bg-wine/10 rounded-xl p-1 mb-4">
                  {(['customer', 'provider'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`py-2.5 rounded-lg text-sm font-bold capitalize transition ${
                        role === r ? 'bg-wine text-cream' : 'text-wine'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Phone"
                    value={phone}
                    onChange={setPhone}
                    placeholder="0300-1234567"
                    error={fieldErrors.phone}
                  />
                  <label className="block mb-3 text-sm font-bold text-ink">
                    City
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-ink/15 bg-paper px-3 py-3 text-sm font-normal"
                    >
                      {['Karachi', 'Lahore', 'Islamabad'].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {role === 'provider' && (
                  <>
                    <label className="block mb-3 text-sm font-bold text-ink">
                      Primary Trade / Specialist Field
                      <select
                        value={specialty}
                        onChange={(e) => setSpecialty(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-ink/15 bg-paper px-3 py-3 text-sm font-normal"
                      >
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
                />
              </>
            )}

            {/* 6-Digit Demo OTP Verification Flow (Clearly labeled as Demo Verification) */}
            {mode !== 'claim' && (
              <div className="my-3 rounded-2xl border border-wine/20 bg-cream/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-wine">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>6-Digit Demo OTP Verification</span>
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-wine/10 text-wine px-2 py-0.5 rounded-full">
                    Demo Verification Only
                  </span>
                </div>

                <p className="text-[11px] text-ink/65 leading-snug">
                  Demo verification generated locally on the server — no SMS or email was sent.
                </p>

                {!otpChallengeId ? (
                  <button
                    type="button"
                    disabled={otpBusy}
                    onClick={handleRequestDemoOtp}
                    className="w-full rounded-xl border border-wine/30 bg-white/85 hover:bg-wine hover:text-cream text-wine font-bold text-xs py-2.5 transition"
                  >
                    {otpBusy ? 'Generating Demo Code...' : 'Generate 6-Digit Demo OTP'}
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-wine/20 px-3 py-2">
                      <div className="text-xs">
                        <span className="text-ink/60 mr-1.5">Demo OTP Code:</span>
                        <b className="font-mono text-sm tracking-widest text-wine">
                          {generatedDemoCode}
                        </b>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOtpInput(generatedDemoCode)}
                        className="text-[11px] font-bold text-wine hover:underline"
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
                        className="flex-1 rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm font-mono tracking-widest focus:outline-none focus:border-wine"
                      />
                      <button
                        type="button"
                        disabled={otpBusy || otpInput.length !== 6 || otpVerified}
                        onClick={handleVerifyDemoOtp}
                        className={`rounded-xl px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1 transition ${
                          otpVerified
                            ? 'bg-emerald-700 text-white'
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
                  <div className="text-xs font-semibold text-red-700">{fieldErrors.otp}</div>
                )}
              </div>
            )}

            {mode === 'register' && (
              <>
                <label className="flex items-center gap-2 text-xs text-ink/80 mb-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={terms}
                    onChange={(e) => setTerms(e.target.checked)}
                    className="accent-wine"
                  />
                  I agree to Sahulat verification, PIN handover, and privacy terms
                </label>
                {fieldErrors.terms && (
                  <div className="text-xs font-semibold text-red-700 mb-2">{fieldErrors.terms}</div>
                )}

                {role === 'provider' && (
                  <p className="text-xs text-ink/55 mb-3">
                    Provider accounts undergo administrator CNIC approval before claiming open jobs.
                  </p>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-wine disabled:opacity-50 text-cream font-bold rounded-xl py-3.5 text-sm"
            >
              {loading
                ? 'Authenticating...'
                : mode === 'login'
                  ? 'Log in with Demo OTP'
                  : mode === 'claim'
                    ? 'Initialize Admin Account'
                    : 'Create account'}
            </button>
          </form>

          <p className="text-sm text-center mt-6 text-ink/60">
            {mode === 'register' ? 'Already registered?' : 'New to Sahulat?'}{' '}
            <button
              type="button"
              className="font-bold text-wine"
              onClick={() => switchMode(mode === 'register' ? 'login' : 'register')}
            >
              {mode === 'register' ? 'Log in' : 'Create account'}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
