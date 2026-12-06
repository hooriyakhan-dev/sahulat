import { useState, type FormEvent, type ReactNode } from 'react';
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
  const [specialty, setSpecialty] = useState(services[0]?.title || 'Master Plumbing, Geyser & RO Filtration');
  const [cnic, setCnic] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [terms, setTerms] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusError, setStatusError] = useState('');
  const [loading, setLoading] = useState(false);

  const strengthScore = getPasswordStrength(password);
  const switchMode = (next: 'login' | 'register' | 'claim') => {
    setMode(next);
    setFieldErrors({});
    setStatusError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatusError('');
    const errs: Record<string, string> = {};
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

    if (!emailValid) errs.email = 'Enter a valid email address';

    if (mode === 'login') {
      if (!password) errs.password = 'Enter your password';
      setFieldErrors(errs);
      if (Object.keys(errs).length > 0) return;

      setLoading(true);
      try {
        const res = await api.login({ email: email.trim(), password });
        onAuthenticated(res.token, res.user);
      } catch (err) {
        setStatusError((err as Error).message || 'Sign in failed.');
      } finally {
        setLoading(false);
      }
      return;
    }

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
      ? ['Welcome back', 'Log in to book services, manage jobs, or govern the marketplace.']
      : mode === 'claim'
        ? ['Claim Marketplace Admin', 'First-run setup: initialize the root administrator account securely.']
        : ['Create your account', 'Join thousands booking verified home & healthcare visits.'];

  return (
    <main className="min-h-[85vh] grid lg:grid-cols-5 bg-cream">
      {/* Left Brand Showcase with Official Sahulat Crest */}
      <aside className="hidden lg:block lg:col-span-2 relative bg-ink text-cream overflow-hidden">
        <img
          alt=""
          src={SAHULAT_IMAGES.room}
          className="absolute inset-0 w-full h-full object-cover opacity-35"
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
            <ul className="mt-6 grid gap-2 text-cream/85 text-sm">
              <li>✦ Server-side scrypt & HMAC-SHA256 role authentication</li>
              <li>✦ Sahulat Wallet, promo vouchers & 30-day warranty receipts</li>
              <li>✦ Live HTTP polling & 4-digit customer PIN handoff</li>
            </ul>
          </div>
        </div>
      </aside>

      {/* Right Auth Form */}
      <section className="lg:col-span-3 grid place-items-center px-5 py-12">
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

          <h1 className="font-display font-extrabold text-4xl text-ink">{heading[0]}</h1>
          <p className="text-ink/60 mt-1 mb-6 text-sm">{heading[1]}</p>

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
              onChange={setEmail}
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
                      Primary Trade / Specialty
                      <select
                        value={specialty}
                        onChange={(e) => setSpecialty(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-ink/15 bg-paper px-3 py-3 text-sm font-normal"
                      >
                        {services.map((s) => (
                          <option key={s.id} value={s.title}>
                            {s.title}
                          </option>
                        ))}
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
                  ? 'Log in'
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
