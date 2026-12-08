import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response } from 'express';
import { askSahulatConcierge, type ConciergeTurn } from './aiConcierge.js';
import { db } from './db.js';
import {
  cleanEmail,
  cleanPositiveNumber,
  cleanString,
  createAuthMiddleware,
  hashPassword,
  requireRole,
  signAuthToken,
  toPublicUser,
  verifyPassword,
  type AuthenticatedRequest,
} from './security.js';
import type {
  BookingRecord,
  BookingStatus,
  ComplaintCategory,
  ComplaintRecord,
  ComplaintStatus,
  MaintenanceReminder,
  PaymentMethod,
  PublicProvider,
  ReviewRecord,
  ServiceCategory,
  ServiceItem,
  ServicePassportRecord,
  UrgencyLevel,
  UserRecord,
  UserRole,
} from './types.js';

const URGENCY_MULTIPLIER: Record<UrgencyLevel, number> = {
  standard: 1,
  priority: 1.25,
  emergency: 1.5,
};

const ADDON_PRICES: Record<string, { label: string; price: number }> = {
  deep_inspection: { label: 'Diagnostic Report', price: 450 },
  eco_consumables: { label: 'Eco Consumables Kit', price: 600 },
  warranty_plus: { label: 'Extended 60-Day Cover', price: 500 },
  same_day_kit: { label: 'Sterile Shield Kit', price: 350 },
};

const VALID_SLOTS = new Set(['09:00', '11:00', '13:00', '15:00', '17:00', '19:00']);
const VALID_CATEGORIES = new Set<ServiceCategory>([
  'Home Care',
  'Clinical Health',
  'Sanitization',
  'Education & Tuition',
]);

const VALID_URGENCY = new Set<UrgencyLevel>(['standard', 'priority', 'emergency']);
const VALID_PAY_METHODS = new Set<PaymentMethod>(['wallet', 'jazzcash', 'easypaisa', 'cash']);
const VALID_TOPUP_METHODS = new Set(['JazzCash', 'Easypaisa', 'Debit Card', 'Bank Transfer']);

const PROVIDER_TRANSITIONS: Record<BookingStatus, BookingStatus | null> = {
  pending: null,
  confirmed: 'en_route',
  en_route: 'in_progress',
  in_progress: 'completed',
  completed: null,
  cancelled: null,
};

function generatePin(): string {
  return String(crypto.randomInt(1000, 10000));
}

function generateReferenceCode(): string {
  const num = crypto.randomInt(10000, 99999);
  return `SHL-${num}`;
}

function hashOtp(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

function sanitizePhotoUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\/[^\s<>"{}|\\^`]+$/i.test(trimmed) && trimmed.length <= 500) {
    return trimmed;
  }
  if (/^\/assets\/[a-zA-Z0-9/_.-]+\.(png|jpe?g|webp)$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) && trimmed.length <= 350000) {
    return trimmed;
  }
  return undefined;
}

function evaluateVoucher(
  codeRaw: unknown,
  subtotal: number,
  category: ServiceCategory
): { code?: string; discount: number; error?: string } {
  const code = cleanString(codeRaw, 30).toUpperCase();
  if (!code) return { discount: 0 };
  if (code === 'SAHULAT10') {
    return { code, discount: Math.round(subtotal * 0.1) };
  }
  if (code === 'FIRSTCARE') {
    if (category !== 'Clinical Health') {
      return { discount: 0, error: 'FIRSTCARE applies to Clinical Health bookings.' };
    }
    return { code, discount: Math.min(subtotal - 200, 300) };
  }
  if (code === 'CLEAN20') {
    if (category !== 'Sanitization') {
      return { discount: 0, error: 'CLEAN20 applies to Sanitization services.' };
    }
    return { code, discount: Math.round(subtotal * 0.2) };
  }
  if (code === 'EDU20') {
    if (category !== 'Education & Tuition') {
      return { discount: 0, error: 'EDU20 applies to Education & Tuition bookings.' };
    }
    return { code, discount: Math.round(subtotal * 0.2) };
  }
  return { discount: 0, error: 'Invalid promo code. Try SAHULAT10, FIRSTCARE, CLEAN20, or EDU20.' };
}

function computeBookingPricing(
  basePrice: number,
  urgency: UrgencyLevel,
  scopeUnitsRaw: unknown,
  addonsRaw: unknown,
  voucherCodeRaw: unknown,
  category: ServiceCategory
) {
  const unitsNum = Number(scopeUnitsRaw);
  const scopeUnits =
    Number.isFinite(unitsNum) && unitsNum >= 1 ? Math.min(5, Math.round(unitsNum)) : 1;
  // Base unit = 100%, each extra unit adds 65% of base price
  const scopeCost =
    scopeUnits === 1 ? basePrice : Math.round(basePrice * (1 + (scopeUnits - 1) * 0.65));

  const validAddons: string[] = Array.isArray(addonsRaw)
    ? Array.from(
        new Set(
          addonsRaw
            .filter((k): k is string => typeof k === 'string' && Boolean(ADDON_PRICES[k]))
            .slice(0, 4)
        )
      )
    : [];
  const addonsCost = validAddons.reduce((sum, key) => sum + (ADDON_PRICES[key]?.price || 0), 0);

  const urgencyMultiplier = URGENCY_MULTIPLIER[urgency] || 1;
  const urgencySurcharge = Math.round(scopeCost * (urgencyMultiplier - 1));
  const subtotal = scopeCost + urgencySurcharge + addonsCost;

  const voucher = evaluateVoucher(voucherCodeRaw, subtotal, category);
  const discountAmount = voucher.discount;
  const totalPrice = Math.max(200, subtotal - discountAmount);

  return {
    scopeUnits,
    scopeCost,
    addons: validAddons,
    addonsCost,
    urgencySurcharge,
    subtotal,
    voucherCode: voucher.code,
    discountAmount,
    totalPrice,
    voucherError: voucher.error,
  };
}

function buildRelevantMaintenanceReminder(booking: BookingRecord): MaintenanceReminder | null {
  const title = booking.serviceTitle.toLowerCase();
  const baseDate = new Date(booking.updatedAt || booking.createdAt || Date.now());

  const makeDue = (days: number) =>
    new Date(baseDate.getTime() + days * 86400000).toISOString().split('T')[0];

  if (title.includes('electrical') || title.includes('ac') || title.includes('hvac')) {
    return {
      dueDate: makeDue(90),
      title: '90-Day AC Filter & Breaker Load Check',
      reason: 'Keeps inverter efficiency high and prevents peak summer overload.',
      intervalDays: 90,
    };
  }
  if (title.includes('plumb') || title.includes('geyser') || title.includes('ro')) {
    return {
      dueDate: makeDue(180),
      title: '6-Month RO Cartridge & Geyser Valve Service',
      reason: 'Prevents mineral scaling and keeps drinking water TDS within safe levels.',
      intervalDays: 180,
    };
  }
  if (booking.serviceCategory === 'Sanitization' || title.includes('clean') || title.includes('pest')) {
    return {
      dueDate: makeDue(120),
      title: 'Quarterly Steam Sanitization & Surface Shield',
      reason: 'Refreshes allergen and bacterial protection for upholstery and kitchens.',
      intervalDays: 120,
    };
  }
  if (title.includes('appliance') || title.includes('fridge') || title.includes('washer')) {
    return {
      dueDate: makeDue(180),
      title: 'Semi-Annual Appliance Seal & Coil Service',
      reason: 'Maintains compressor health and motor alignment.',
      intervalDays: 180,
    };
  }
  // Carpentry, painting, lab phlebotomy, and one-off clinical visits do not trigger unnecessary reminders.
  return null;
}

async function ensurePassportForCompletedBooking(booking: BookingRecord): Promise<ServicePassportRecord> {
  const workSummary =
    booking.completionNotes?.trim() ||
    (booking.checklistCompleted && booking.checklistCompleted.length > 0
      ? `Verified completion: ${booking.checklistCompleted.join(' · ')}`
      : `${booking.serviceTitle} completed cleanly with 4-digit customer PIN sign-off.`);

  const record: ServicePassportRecord = {
    id: `psp_${booking.id}`,
    bookingId: booking.id,
    referenceCode: booking.referenceCode,
    customerId: booking.customerId,
    customerName: booking.customerName,
    providerId: booking.providerId,
    providerName: booking.providerName || 'Sahulat Verified Specialist',
    serviceId: booking.serviceId,
    serviceTitle: booking.serviceTitle,
    serviceCategory: booking.serviceCategory,
    bookingDate: booking.scheduledDate,
    completedAt: booking.updatedAt || new Date().toISOString(),
    finalPrice: booking.totalPrice,
    workSummary,
    checklistCompleted: booking.checklistCompleted,
    beforePhotoUrl: booking.beforePhotoUrl,
    afterPhotoUrl: booking.afterPhotoUrl,
    isEmergency: Boolean(booking.isEmergency || booking.urgency === 'emergency'),
    maintenanceReminder: buildRelevantMaintenanceReminder(booking),
    createdAt: new Date().toISOString(),
  };

  return db.upsertPassportRecord(record);
}

export function createApiRouter() {
  const router = express.Router();
  const requireAuth = createAuthMiddleware((id) => db.findUserById(id));

  // ---- Health & Public Config ----
  router.get('/health', async (_req: Request, res: Response) => {
    await db.init();
    const err = db.getConnectionError();
    res.json({
      ok: true,
      storage: db.getStorageMode(),
      storageError: err || undefined,
      atlasGuidance: err
        ? 'Check MongoDB Atlas Database Access credentials, URL-encode special password characters in MONGO_URI, and allow 0.0.0.0/0 under Atlas Network Access.'
        : undefined,
      realtime: 'http-polling',
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/config/public', (_req: Request, res: Response) => {
    let rawNumber = (process.env.WHATSAPP_NUMBER || '923001234567').replace(/\D/g, '');
    if (rawNumber.startsWith('00')) rawNumber = rawNumber.slice(2);
    if (/^03\d{9}$/.test(rawNumber)) rawNumber = `92${rawNumber.slice(1)}`;
    res.json({
      whatsappNumber: rawNumber || '923001234567',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  // ---- Project Source ZIP Download ----
  router.get('/project-zip', (_req: Request, res: Response) => {
    const candidates = [
      path.resolve(process.cwd(), 'public', 'sahulat-fullstack.zip'),
      path.resolve(process.cwd(), 'dist', 'sahulat-fullstack.zip'),
    ];
    const zipPath = candidates.find((p) => fs.existsSync(p));
    if (!zipPath) {
      return res.status(404).json({ error: 'Project archive is not generated yet.' });
    }
    return res.download(zipPath, 'sahulat-fullstack.zip');
  });

  // ---- Auth Bootstrap, Demo OTP & Setup ----
  router.get('/auth/bootstrap-status', async (_req: Request, res: Response) => {
    const adminCount = await db.countAdmins();
    const envPasscodeActive = Boolean(process.env.ADMIN_PASSCODE?.trim());
    res.json({
      needsAdminSetup: adminCount === 0 && !envPasscodeActive,
      envPasscodeActive,
    });
  });

  router.post('/auth/demo-otp/request', async (req: Request, res: Response) => {
    const email = cleanEmail(req.body?.email);
    const purpose = req.body?.purpose === 'register' ? 'register' : 'login';
    if (!email) {
      return res.status(400).json({ error: 'Enter a valid email address first to generate a Demo OTP.' });
    }

    const demoCode = String(crypto.randomInt(100000, 1000000));
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
    const challengeId = `otp_${crypto.randomUUID()}`;

    await db.createOtpChallenge({
      id: challengeId,
      email,
      purpose,
      codeHash: hashOtp(demoCode),
      expiresAt,
      verified: false,
      createdAt: now.toISOString(),
    });

    return res.status(201).json({
      challengeId,
      demoCode,
      expiresAt,
      isDemo: true,
      notice: 'Demo verification only — no SMS or email was sent.',
    });
  });

  router.post('/auth/demo-otp/verify', async (req: Request, res: Response) => {
    const challengeId = cleanString(req.body?.challengeId, 80);
    const code = cleanString(req.body?.code, 10);
    if (!challengeId || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Enter the 6-digit Demo OTP code.' });
    }

    const challenge = await db.findOtpChallenge(challengeId);
    if (!challenge) {
      return res.status(404).json({ error: 'Demo OTP challenge not found. Request a new code.' });
    }
    if (new Date(challenge.expiresAt).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Demo OTP expired. Please generate a fresh code.' });
    }
    if (hashOtp(code) !== challenge.codeHash) {
      return res.status(400).json({ error: 'Incorrect 6-digit Demo OTP code.' });
    }

    await db.markOtpVerified(challenge.id);
    return res.json({
      ok: true,
      verified: true,
      isDemo: true,
      notice: 'Demo OTP verified.',
    });
  });

  router.post('/auth/setup-admin', async (req: Request, res: Response) => {
    const envPasscodeActive = Boolean(process.env.ADMIN_PASSCODE?.trim());
    if (envPasscodeActive) {
      return res.status(403).json({
        error: 'Admin access is governed by the server ADMIN_PASSCODE configuration.',
      });
    }

    const existingAdmins = await db.countAdmins();
    if (existingAdmins > 0) {
      return res.status(409).json({
        error: 'An administrator account has already been claimed. Please sign in normally.',
      });
    }

    const name = cleanString(req.body?.name, 80);
    const email = cleanEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || !email || password.length < 8) {
      return res.status(400).json({
        error: 'Provide a valid name, email address, and a password of at least 8 characters.',
      });
    }

    const existingEmail = await db.findUserByEmail(email);
    if (existingEmail) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const adminUser: UserRecord = {
      id: `usr_${crypto.randomUUID()}`,
      name,
      email,
      phone: cleanString(req.body?.phone, 30) || '+92-300-0000000',
      role: 'admin',
      approvalStatus: 'approved',
      city: cleanString(req.body?.city, 60) || 'Karachi',
      walletBalance: 0,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    await db.createUser(adminUser);
    await db.addAuditLog({
      id: `aud_${crypto.randomUUID()}`,
      actorId: adminUser.id,
      actorName: adminUser.name,
      actorRole: 'admin',
      action: 'ADMIN_CLAIMED',
      targetType: 'auth',
      targetId: adminUser.id,
      details: `First-run administrator claimed by ${adminUser.email}`,
      createdAt: new Date().toISOString(),
    });

    const token = signAuthToken(adminUser.id, adminUser.role);
    return res.status(201).json({ token, user: toPublicUser(adminUser) });
  });

  // Protected Admin Signup: allowed ONLY on unclaimed first launch OR with exact server ADMIN_PASSCODE
  router.post('/auth/admin/register', async (req: Request, res: Response) => {
    const name = cleanString(req.body?.name, 80);
    const email = cleanEmail(req.body?.email);
    const phone = cleanString(req.body?.phone, 30) || '+92-300-0000000';
    const city = cleanString(req.body?.city, 60) || 'Islamabad';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const suppliedPasscode = typeof req.body?.adminPasscode === 'string' ? req.body.adminPasscode.trim() : '';

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const existingAdmins = await db.countAdmins();

    if (envPasscode) {
      if (!suppliedPasscode || suppliedPasscode !== envPasscode) {
        return res.status(403).json({
          error: 'Invalid or missing Admin Passcode. Check ADMIN_PASSCODE in your server .env file.',
        });
      }
    } else if (existingAdmins > 0) {
      return res.status(403).json({
        error: 'An administrator already exists and ADMIN_PASSCODE is not set in .env. Please sign in at Admin Login.',
      });
    }

    if (!name || !email || password.length < 8) {
      return res.status(400).json({
        error: 'Full name, valid email address, and a password of at least 8 characters are required.',
      });
    }

    const existingEmail = await db.findUserByEmail(email);
    if (existingEmail) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const otpChallengeId = cleanString(req.body?.otpChallengeId, 80);
    const demoOtp = cleanString(req.body?.demoOtp, 10);
    if (otpChallengeId) {
      const challenge = await db.findOtpChallenge(otpChallengeId);
      if (!challenge || challenge.email !== email) {
        return res.status(400).json({ error: 'Invalid Demo OTP session for this email.' });
      }
      if (new Date(challenge.expiresAt).getTime() < Date.now()) {
        return res.status(400).json({ error: 'Demo OTP expired. Request a new 6-digit code.' });
      }
      if (!challenge.verified && hashOtp(demoOtp) !== challenge.codeHash) {
        return res.status(400).json({ error: 'Enter the matching 6-digit Demo OTP code.' });
      }
      if (!challenge.verified) {
        await db.markOtpVerified(challenge.id);
      }
    }

    const now = new Date().toISOString();
    const adminUser: UserRecord = {
      id: `usr_${crypto.randomUUID()}`,
      name,
      email,
      phone,
      role: 'admin',
      approvalStatus: 'approved',
      city,
      walletBalance: 0,
      passwordHash: hashPassword(password),
      createdAt: now,
    };

    await db.createUser(adminUser);
    await db.addAuditLog({
      id: `aud_${crypto.randomUUID()}`,
      actorId: adminUser.id,
      actorName: adminUser.name,
      actorRole: 'admin',
      action: envPasscode ? 'ADMIN_PASSCODE_REGISTERED' : 'ADMIN_CLAIMED',
      targetType: 'auth',
      targetId: adminUser.id,
      details: `Admin account created for ${adminUser.email}`,
      createdAt: now,
    });

    const token = signAuthToken(adminUser.id, adminUser.role);
    return res.status(201).json({ token, user: toPublicUser(adminUser) });
  });

  router.post('/auth/register', async (req: Request, res: Response) => {
    const name = cleanString(req.body?.name, 80);
    const email = cleanEmail(req.body?.email);
    const phone = cleanString(req.body?.phone, 30);
    const city = cleanString(req.body?.city, 60) || 'Karachi';
    const specialty = cleanString(req.body?.specialty, 80);
    const cnic = cleanString(req.body?.cnic, 20);
    const requestedRole = req.body?.role;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const subjects = Array.isArray(req.body?.subjects)
      ? req.body.subjects.map((s: unknown) => cleanString(s, 60)).filter(Boolean).slice(0, 8)
      : undefined;
    const classModes = Array.isArray(req.body?.classModes)
      ? req.body.classModes.filter((m: unknown): m is 'online' | 'physical' => m === 'online' || m === 'physical')
      : undefined;

    if (requestedRole === 'admin') {
      return res.status(403).json({
        error: 'Administrator accounts cannot be created via public signup.',
      });
    }

    if (requestedRole !== 'customer' && requestedRole !== 'provider') {
      return res.status(403).json({
        error: 'Registration is strictly restricted to customer or provider accounts.',
      });
    }

    if (!name || !email || !phone || password.length < 6) {
      return res.status(400).json({
        error: 'Full name, valid email, phone number, and password (6+ chars) are required.',
      });
    }

    if (requestedRole === 'provider' && cnic && !/^\d{13}$/.test(cnic)) {
      return res.status(400).json({
        error: 'Provider CNIC must be exactly 13 digits without dashes.',
      });
    }

    const duplicate = await db.findUserByEmail(email);
    if (duplicate) {
      return res.status(409).json({ error: 'An account with this email is already registered.' });
    }

    const otpChallengeId = cleanString(req.body?.otpChallengeId, 80);
    const demoOtp = cleanString(req.body?.demoOtp, 10);
    if (otpChallengeId) {
      const challenge = await db.findOtpChallenge(otpChallengeId);
      if (!challenge || challenge.email !== email) {
        return res.status(400).json({ error: 'Invalid Demo OTP session for this email.' });
      }
      if (new Date(challenge.expiresAt).getTime() < Date.now()) {
        return res.status(400).json({ error: 'Demo OTP expired. Request a new 6-digit code.' });
      }
      if (!challenge.verified && hashOtp(demoOtp) !== challenge.codeHash) {
        return res.status(400).json({ error: 'Enter the matching 6-digit Demo OTP code.' });
      }
      if (!challenge.verified) {
        await db.markOtpVerified(challenge.id);
      }
    }

    const now = new Date().toISOString();
    const user: UserRecord = {
      id: `usr_${crypto.randomUUID()}`,
      name,
      email,
      phone,
      role: requestedRole,
      approvalStatus: requestedRole === 'provider' ? 'pending' : 'approved',
      specialty: requestedRole === 'provider' ? specialty || 'Multi-Trade Home & Care' : undefined,
      city,
      cnic: requestedRole === 'provider' ? cnic || undefined : undefined,
      subjects: requestedRole === 'provider' ? subjects : undefined,
      classModes: requestedRole === 'provider' ? classModes : undefined,
      walletBalance: 0,
      available: true,
      docsSubmitted: requestedRole === 'provider',
      passwordHash: hashPassword(password),
      createdAt: now,
    };

    await db.createUser(user);
    await db.addAuditLog({
      id: `aud_${crypto.randomUUID()}`,
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      targetType: 'user',
      targetId: user.id,
      details: `${user.role} account registered (${user.approvalStatus})`,
      createdAt: now,
    });

    if (requestedRole === 'provider') {
      await db.addNotification({
        id: `ntf_${crypto.randomUUID()}`,
        targetRole: 'admin',
        message: `New provider ${user.name} (${user.specialty}) awaits CNIC verification.`,
        read: false,
        createdAt: now,
      });
    } else {
      await db.addNotification({
        id: `ntf_${crypto.randomUUID()}`,
        targetRole: 'customer',
        targetUserId: user.id,
        message: `Welcome to Sahulat, ${user.name}! Explore verified home, clinical, and tuition services.`,
        read: false,
        createdAt: now,
      });
    }

    const token = signAuthToken(user.id, user.role);
    return res.status(201).json({ token, user: toPublicUser(user) });
  });

  const handlePortalLogin = async (req: Request, res: Response, forcedExpectedRole?: UserRole) => {
    const email = cleanEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const expectedRoleRaw = forcedExpectedRole || req.body?.expectedRole;
    const expectedRole: UserRole | undefined =
      expectedRoleRaw === 'customer' || expectedRoleRaw === 'provider' || expectedRoleRaw === 'admin'
        ? expectedRoleRaw
        : undefined;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const configuredAdminPasscode = process.env.ADMIN_PASSCODE?.trim();
    const user = await db.findUserByEmail(email);

    if (configuredAdminPasscode && password === configuredAdminPasscode) {
      if (expectedRole && expectedRole !== 'admin') {
        return res.status(403).json({
          error: `Admin credentials cannot be used inside the ${expectedRole} portal. Please sign in at /admin-login.`,
        });
      }
      if (user && user.role === 'admin') {
        const token = signAuthToken(user.id, 'admin');
        return res.json({ token, user: toPublicUser(user) });
      }
      if (!user) {
        const existingAdmin = await db.findFirstAdmin();
        if (!existingAdmin) {
          const envAdmin: UserRecord = {
            id: `usr_${crypto.randomUUID()}`,
            name: 'Marketplace Admin',
            email,
            phone: '+92-300-0000000',
            role: 'admin',
            approvalStatus: 'approved',
            city: 'Islamabad',
            walletBalance: 0,
            passwordHash: hashPassword(configuredAdminPasscode),
            createdAt: new Date().toISOString(),
          };
          await db.createUser(envAdmin);
          const token = signAuthToken(envAdmin.id, 'admin');
          return res.json({ token, user: toPublicUser(envAdmin) });
        }
      }
    }

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (expectedRole && user.role !== expectedRole) {
      const targetPortal =
        user.role === 'admin'
          ? 'Admin Portal'
          : user.role === 'provider'
            ? 'Provider Portal'
            : 'Customer Portal';
      return res.status(403).json({
        error: `This login form is restricted to ${expectedRole} accounts. Please use the ${targetPortal} instead.`,
      });
    }

    if (user.approvalStatus === 'suspended') {
      return res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
    }

    const otpChallengeId = cleanString(req.body?.otpChallengeId, 80);
    const demoOtp = cleanString(req.body?.demoOtp, 10);
    if (otpChallengeId) {
      const challenge = await db.findOtpChallenge(otpChallengeId);
      if (!challenge || challenge.email !== email) {
        return res.status(400).json({ error: 'Invalid Demo OTP session for this email.' });
      }
      if (new Date(challenge.expiresAt).getTime() < Date.now()) {
        return res.status(400).json({ error: 'Demo OTP expired. Request a new 6-digit code.' });
      }
      if (!challenge.verified && hashOtp(demoOtp) !== challenge.codeHash) {
        return res.status(400).json({ error: 'Enter the matching 6-digit Demo OTP code.' });
      }
      if (!challenge.verified) {
        await db.markOtpVerified(challenge.id);
      }
    }

    const token = signAuthToken(user.id, user.role);
    return res.json({ token, user: toPublicUser(user) });
  };

  router.post('/auth/login', (req: Request, res: Response) => handlePortalLogin(req, res));
  router.post('/auth/admin/login', (req: Request, res: Response) => handlePortalLogin(req, res, 'admin'));

  router.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  router.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const name = cleanString(req.body?.name, 80);
    const phone = cleanString(req.body?.phone, 30);
    const city = cleanString(req.body?.city, 60);
    const address = cleanString(req.body?.address, 220);
    const emergencyContact = cleanString(req.body?.emergencyContact, 80);

    if (!name || !phone || !city) {
      return res.status(400).json({ error: 'Name, phone, and city are required.' });
    }

    const updated = await db.updateUser(user.id, { name, phone, city, address, emergencyContact });
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: toPublicUser(updated) });
  });

  router.post('/profile/addresses', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = await db.findUserById(req.authUser!.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const label = cleanString(req.body?.label, 40) || 'Home';
    const city = cleanString(req.body?.city, 60) || user.city || 'Karachi';
    const address = cleanString(req.body?.address, 220);
    if (address.length < 5) {
      return res.status(400).json({ error: 'Enter a complete street address.' });
    }
    const existing = Array.isArray(user.savedAddresses) ? user.savedAddresses : [];
    const nextList = [{ id: `adr_${crypto.randomUUID().slice(0, 8)}`, label, city, address }, ...existing].slice(0, 6);
    const updated = await db.updateUser(user.id, { savedAddresses: nextList });
    return res.status(201).json({ user: updated ? toPublicUser(updated) : null });
  });

  router.delete('/profile/addresses/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = await db.findUserById(req.authUser!.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const targetId = cleanString(req.params.id, 64);
    const nextList = (user.savedAddresses || []).filter((a) => a.id !== targetId);
    const updated = await db.updateUser(user.id, { savedAddresses: nextList });
    return res.json({ user: updated ? toPublicUser(updated) : null });
  });

  router.post('/vouchers/validate', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const serviceId = cleanString(req.body?.serviceId, 64);
    const urgency = (req.body?.urgency || 'standard') as UrgencyLevel;
    const code = req.body?.code;
    const service = await db.findServiceById(serviceId);
    if (!service || !service.active || !VALID_URGENCY.has(urgency)) {
      return res.status(404).json({ error: 'Service not found.' });
    }
    const breakdown = computeBookingPricing(
      service.basePrice,
      urgency,
      req.body?.scopeUnits,
      req.body?.addons,
      code,
      service.category
    );
    if (breakdown.voucherError) {
      return res.status(400).json({ error: breakdown.voucherError });
    }
    return res.json({
      code: breakdown.voucherCode,
      discountAmount: breakdown.discountAmount,
      finalPrice: breakdown.totalPrice,
      breakdown,
    });
  });

  router.post('/auth/change-password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = await db.findUserById(req.authUser!.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!verifyPassword(currentPassword, user.passwordHash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }

    await db.updateUser(user.id, { passwordHash: hashPassword(newPassword) });
    return res.json({ ok: true });
  });

  // ---- Public Directory ----
  router.get('/providers/public', async (_req: Request, res: Response) => {
    const [providers, bookings, services] = await Promise.all([
      db.listProviders(),
      db.listBookings(),
      db.listServices(false),
    ]);

    const servicePriceMap = new Map<string, number>();
    for (const svc of services) {
      servicePriceMap.set(svc.title.toLowerCase(), svc.basePrice);
    }

    const approvedProviders: PublicProvider[] = providers
      .filter((p) => p.approvalStatus === 'approved')
      .map((p, idx) => {
        const myJobs = bookings.filter((b) => b.providerId === p.id && b.status === 'completed');
        const rated = myJobs.filter((b) => typeof b.rating === 'number');
        const avg =
          rated.length > 0
            ? Math.round((rated.reduce((s, b) => s + (b.rating || 5), 0) / rated.length) * 10) / 10
            : 4.9;
        const spec = p.specialty || 'Home & Clinical Care';
        const lowerSpec = spec.toLowerCase();
        const matchedPrice =
          Array.from(servicePriceMap.entries()).find(([title]) =>
            lowerSpec
              .split(/[\s,&/()-]+/)
              .filter((w) => w.length >= 3)
              .some((kw) => title.includes(kw))
          )?.[1] || 2200;

        const baseRosterJobs = p.id.startsWith('pro_roster_') ? 48 + ((idx * 17) % 95) : 0;

        return {
          id: p.id,
          name: p.name,
          specialty: spec,
          city: p.city || 'Karachi',
          approvalStatus: p.approvalStatus,
          rating: avg,
          jobsCompleted: myJobs.length + baseRosterJobs,
          basePrice: matchedPrice,
          experienceYears: p.id.startsWith('pro_roster_') ? 4 + (idx % 6) : 4,
          available: p.available !== false,
          subjects: p.subjects,
          classModes: p.classModes,
        };
      });

    return res.json({ providers: approvedProviders });
  });

  // ---- Services & Reviews ----
  router.get('/services', async (_req: AuthenticatedRequest, res: Response) => {
    const services = await db.listServices(false);
    return res.json({ services });
  });

  router.get('/services/:id/reviews', async (req: Request, res: Response) => {
    const serviceId = cleanString(req.params.id, 64);
    const reviews = await db.listReviewsByService(serviceId);
    return res.json({ reviews });
  });

  router.get(
    '/admin/services',
    requireAuth,
    requireRole('admin'),
    async (_req: AuthenticatedRequest, res: Response) => {
      const services = await db.listServices(true);
      res.json({ services });
    }
  );

  router.post(
    '/services',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const title = cleanString(req.body?.title, 100);
      const category = req.body?.category as ServiceCategory;
      const basePrice = cleanPositiveNumber(req.body?.basePrice, 200, 200000);
      const durationMins = cleanPositiveNumber(req.body?.durationMins, 15, 720);
      const summary = cleanString(req.body?.summary, 280);
      const rawSteps = Array.isArray(req.body?.includedSteps) ? req.body.includedSteps : [];
      const includedSteps = rawSteps
        .map((s: unknown) => cleanString(s, 120))
        .filter(Boolean)
        .slice(0, 5);

      if (!title || !VALID_CATEGORIES.has(category) || basePrice === null || durationMins === null || !summary) {
        return res.status(400).json({ error: 'Valid title, category, basePrice, durationMins, and summary are required.' });
      }

      const defaultImg =
        category === 'Education & Tuition'
          ? ''
          : category === 'Clinical Health'
            ? '/assets/aistudio/image_6d4e0aff.png'
            : category === 'Sanitization'
              ? '/assets/aistudio/image_9fe281c5.png'
              : '/assets/aistudio/image_d31ca918.png';

      const newService: ServiceItem = {
        id: `svc_${crypto.randomUUID().slice(0, 8)}`,
        title,
        category,
        basePrice,
        durationMins,
        summary,
        includedSteps:
          includedSteps.length > 0
            ? includedSteps
            : ['Certified specialist arrival', 'Diagnostic & transparent execution', 'Post-service checklist'],
        imageUrl: defaultImg,
        rating: 5.0,
        reviewCount: 0,
        active: true,
        featured: false,
      };

      await db.createService(newService);
      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: req.authUser!.id,
        actorName: req.authUser!.name,
        actorRole: 'admin',
        action: 'SERVICE_CREATED',
        targetType: 'service',
        targetId: newService.id,
        details: `Created service "${newService.title}" at PKR ${newService.basePrice}`,
        createdAt: new Date().toISOString(),
      });

      return res.status(201).json({ service: newService });
    }
  );

  router.patch(
    '/services/:id',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const id = cleanString(req.params.id, 64);
      const existing = await db.findServiceById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Service not found.' });
      }

      const patch: Partial<ServiceItem> = {};
      if (req.body?.title !== undefined) {
        const title = cleanString(req.body.title, 100);
        if (!title) return res.status(400).json({ error: 'Invalid service title.' });
        patch.title = title;
      }
      if (req.body?.category !== undefined) {
        const category = req.body.category as ServiceCategory;
        if (!VALID_CATEGORIES.has(category)) {
          return res.status(400).json({ error: 'Invalid service category.' });
        }
        patch.category = category;
      }
      if (req.body?.basePrice !== undefined) {
        const price = cleanPositiveNumber(req.body.basePrice, 200, 200000);
        if (price === null) return res.status(400).json({ error: 'Invalid base price.' });
        patch.basePrice = price;
      }
      if (req.body?.durationMins !== undefined) {
        const durationMins = cleanPositiveNumber(req.body.durationMins, 15, 720);
        if (durationMins === null) return res.status(400).json({ error: 'Invalid duration.' });
        patch.durationMins = durationMins;
      }
      if (req.body?.summary !== undefined) {
        const summary = cleanString(req.body.summary, 280);
        if (!summary) return res.status(400).json({ error: 'Invalid service summary.' });
        patch.summary = summary;
      }
      if (Array.isArray(req.body?.includedSteps)) {
        const steps = req.body.includedSteps
          .map((s: unknown) => cleanString(s, 120))
          .filter(Boolean)
          .slice(0, 5);
        if (steps.length > 0) patch.includedSteps = steps;
      }
      if (req.body?.active !== undefined && typeof req.body.active === 'boolean') {
        patch.active = req.body.active;
      }
      if (req.body?.featured !== undefined && typeof req.body.featured === 'boolean') {
        patch.featured = req.body.featured;
      }

      const updated = await db.updateService(id, patch);
      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: req.authUser!.id,
        actorName: req.authUser!.name,
        actorRole: 'admin',
        action: 'SERVICE_UPDATED',
        targetType: 'service',
        targetId: id,
        details: `Updated service "${updated?.title || existing.title}"`,
        createdAt: new Date().toISOString(),
      });

      return res.json({ service: updated });
    }
  );

  router.delete(
    '/services/:id',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const id = cleanString(req.params.id, 64);
      const existing = await db.findServiceById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Service not found.' });
      }
      const deleted = await db.deleteService(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Service could not be deleted.' });
      }
      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: req.authUser!.id,
        actorName: req.authUser!.name,
        actorRole: 'admin',
        action: 'SERVICE_DELETED',
        targetType: 'service',
        targetId: id,
        details: `Removed catalog service "${existing.title}"`,
        createdAt: new Date().toISOString(),
      });
      return res.json({ ok: true, id });
    }
  );

  // ---- Wallet (Customer Owned) ----
  router.get('/wallet', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const transactions = await db.listWalletTransactions(user.id);
    res.json({ balance: user.walletBalance ?? 0, transactions });
  });

  router.post(
    '/wallet/topup',
    requireAuth,
    requireRole('customer'),
    async (req: AuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const amount = cleanPositiveNumber(req.body?.amount, 100, 500000);
      const method = cleanString(req.body?.method, 40);

      if (amount === null || !VALID_TOPUP_METHODS.has(method)) {
        return res.status(400).json({
          error: 'Enter an amount between Rs 100 and Rs 500,000 and choose a valid funding method.',
        });
      }

      const rounded = Math.round(amount);
      const updatedUser = await db.adjustWalletBalance(user.id, rounded);
      if (!updatedUser) {
        return res.status(404).json({ error: 'Account not found.' });
      }

      const now = new Date().toISOString();
      const tx = await db.addWalletTransaction({
        id: `tx_${crypto.randomUUID()}`,
        userId: user.id,
        title: `Top up via ${method}`,
        amount: rounded,
        method,
        createdAt: now,
      });

      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: user.id,
        actorName: user.name,
        actorRole: 'customer',
        action: 'WALLET_TOPUP',
        targetType: 'wallet',
        targetId: tx.id,
        details: `Topped up PKR ${rounded} via ${method}`,
        createdAt: now,
      });

      const transactions = await db.listWalletTransactions(user.id);
      return res.status(201).json({
        balance: updatedUser.walletBalance,
        transactions,
      });
    }
  );

  // ---- Notifications ----
  router.get('/notifications', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const notifications = await db.listNotifications(user.role, user.id);
    res.json({ notifications });
  });

  router.post('/notifications/read', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    await db.markNotificationsRead(user.role, user.id);
    res.json({ ok: true });
  });

  // ---- Provider Availability & Docs ----
  router.patch(
    '/provider/availability',
    requireAuth,
    requireRole('provider'),
    async (req: AuthenticatedRequest, res: Response) => {
      const available = Boolean(req.body?.available);
      const updated = await db.updateUser(req.authUser!.id, { available });
      res.json({ user: updated ? toPublicUser(updated) : null });
    }
  );

  router.post(
    '/provider/submit-docs',
    requireAuth,
    requireRole('provider'),
    async (req: AuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const cnic = cleanString(req.body?.cnic, 20);
      if (cnic && !/^\d{13}$/.test(cnic)) {
        return res.status(400).json({ error: 'CNIC must be 13 digits without dashes.' });
      }
      const patch: Partial<UserRecord> = { docsSubmitted: true };
      if (cnic) patch.cnic = cnic;
      if (user.approvalStatus === 'suspended') {
        patch.approvalStatus = 'pending';
      }
      const updated = await db.updateUser(user.id, patch);
      const now = new Date().toISOString();
      await db.addNotification({
        id: `ntf_${crypto.randomUUID()}`,
        targetRole: 'admin',
        message: `Provider ${user.name} re-submitted verification documents for review.`,
        read: false,
        createdAt: now,
      });
      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: user.id,
        actorName: user.name,
        actorRole: 'provider',
        action: 'PROVIDER_DOCS_RESUBMITTED',
        targetType: 'user',
        targetId: user.id,
        details: `${user.name} submitted verification documents`,
        createdAt: now,
      });
      res.json({ user: updated ? toPublicUser(updated) : null });
    }
  );

  // ---- Public Anonymized Booking Tracker (Zero PII / PIN Exposure) ----
  router.get('/bookings/track/:refCode', async (req: Request, res: Response) => {
    const refCode = cleanString(req.params.refCode, 30).toUpperCase();
    if (!refCode || !refCode.startsWith('SHL-')) {
      return res.status(400).json({ error: 'Enter a valid Sahulat Reference Code (e.g. SHL-4092).' });
    }
    const allBookings = await db.listBookings();
    const match = allBookings.find((b) => b.referenceCode.toUpperCase() === refCode);
    if (!match) {
      return res.status(404).json({ error: `No dispatch record found for ${refCode}.` });
    }
    return res.json({
      tracking: {
        referenceCode: match.referenceCode,
        serviceTitle: match.serviceTitle,
        serviceCategory: match.serviceCategory,
        city: match.city,
        urgency: match.urgency,
        isEmergency: Boolean(match.isEmergency || match.urgency === 'emergency'),
        status: match.status,
        scheduledDate: match.scheduledDate,
        scheduledSlot: match.scheduledSlot,
        rescheduledAt: match.rescheduledAt,
        updatedAt: match.updatedAt,
        providerAssigned: Boolean(match.providerId),
        providerFirstName: match.providerName ? match.providerName.split(' ')[0] : undefined,
      },
    });
  });

  // ---- Bookings (Strict Role & Ownership Enforcement) ----
  router.get('/bookings', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const allBookings = await db.listBookings();

    if (user.role === 'admin') {
      return res.json({ bookings: allBookings });
    }

    if (user.role === 'customer') {
      const mine = allBookings.filter((b) => b.customerId === user.id);
      return res.json({ bookings: mine });
    }

    if (user.role === 'provider') {
      if (user.approvalStatus !== 'approved') {
        return res.json({ bookings: [], pendingApproval: true });
      }
      const scoped = allBookings
        .filter((b) => b.providerId === user.id || (b.status === 'pending' && !b.providerId))
        .map((b) => {
          const { verificationPin: _hiddenPin, ...withoutPin } = b;
          if (!b.providerId && b.status === 'pending') {
            return {
              ...withoutPin,
              address: `${b.city} · Full address revealed upon claim`,
            };
          }
          return withoutPin;
        });
      return res.json({ bookings: scoped, pendingApproval: false });
    }

    return res.status(403).json({ error: 'Unauthorized role.' });
  });

  router.post(
    '/bookings',
    requireAuth,
    requireRole('customer'),
    async (req: AuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const serviceId = cleanString(req.body?.serviceId, 64);
      const isEmergencyReq = Boolean(req.body?.isEmergency);
      const urgency: UrgencyLevel = isEmergencyReq
        ? 'emergency'
        : (req.body?.urgency as UrgencyLevel);
      const payMethodRaw = (req.body?.payMethod || 'cash') as PaymentMethod;
      const scheduledDate = cleanString(req.body?.scheduledDate, 30);
      const scheduledSlot = cleanString(req.body?.scheduledSlot, 40);
      const address = cleanString(req.body?.address, 220);
      const city = cleanString(req.body?.city, 60) || user.city || 'Karachi';
      const notes = cleanString(req.body?.notes, 400);

      if (
        !serviceId ||
        !VALID_URGENCY.has(urgency) ||
        !VALID_PAY_METHODS.has(payMethodRaw) ||
        !scheduledDate ||
        !scheduledSlot ||
        !address
      ) {
        return res.status(400).json({
          error: 'Service, urgency, payment method, date, time slot, and street address are required.',
        });
      }

      const service = await db.findServiceById(serviceId);
      if (!service || !service.active) {
        return res.status(404).json({ error: 'Selected service is currently unavailable.' });
      }

      const pricing = computeBookingPricing(
        service.basePrice,
        urgency,
        req.body?.scopeUnits,
        req.body?.addons,
        req.body?.voucherCode,
        service.category
      );
      if (pricing.voucherError) {
        return res.status(400).json({ error: pricing.voucherError });
      }

      const isEmergency = urgency === 'emergency' || isEmergencyReq;
      const discountAmount = pricing.discountAmount;
      const totalPrice = pricing.totalPrice;
      const now = new Date().toISOString();
      const refCode = generateReferenceCode();

      let updatedBalance: number | undefined;
      if (payMethodRaw === 'wallet') {
        const debited = await db.adjustWalletBalance(user.id, -totalPrice);
        if (!debited) {
          return res.status(400).json({
            error: `Insufficient Sahulat Wallet balance (need Rs ${totalPrice.toLocaleString()}). Please top up or choose JazzCash/Easypaisa/Cash.`,
          });
        }
        updatedBalance = debited.walletBalance;
        await db.addWalletTransaction({
          id: `tx_${crypto.randomUUID()}`,
          userId: user.id,
          title: `Payment – ${service.title} (${refCode})`,
          amount: -totalPrice,
          method: 'Sahulat Wallet',
          createdAt: now,
        });
      }

      const classModeRaw = req.body?.classMode;
      const classMode: 'online' | 'physical' | undefined =
        classModeRaw === 'online' || classModeRaw === 'physical' ? classModeRaw : undefined;
      const subjectFocus = cleanString(req.body?.subjectFocus, 100) || undefined;
      const schedulePreference = cleanString(req.body?.schedulePreference, 120) || undefined;
      const gradeOrLevel = cleanString(req.body?.gradeOrLevel, 80) || undefined;

      const booking: BookingRecord = {
        id: `bkg_${crypto.randomUUID()}`,
        referenceCode: refCode,
        serviceId: service.id,
        serviceTitle: service.title,
        serviceCategory: service.category,
        customerId: user.id,
        customerName: user.name,
        status: 'pending',
        urgency,
        isEmergency,
        scopeUnits: pricing.scopeUnits,
        addons: pricing.addons,
        classMode,
        subjectFocus,
        schedulePreference,
        gradeOrLevel,
        payMethod: payMethodRaw,
        scheduledDate,
        scheduledSlot,
        address,
        city,
        notes,
        totalPrice,
        voucherCode: pricing.voucherCode,
        discountAmount: discountAmount > 0 ? discountAmount : undefined,
        verificationPin: generatePin(),
        createdAt: now,
        updatedAt: now,
      };

      await db.createBooking(booking);
      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: user.id,
        actorName: user.name,
        actorRole: 'customer',
        action: isEmergency ? 'EMERGENCY_BOOKING_CREATED' : 'BOOKING_CREATED',
        targetType: 'booking',
        targetId: booking.id,
        details: `${booking.referenceCode} created for ${service.title} via ${payMethodRaw} (PKR ${totalPrice})${isEmergency ? ' [EMERGENCY 60M]' : ''}`,
        createdAt: now,
      });

      await db.addNotification({
        id: `ntf_${crypto.randomUUID()}`,
        targetRole: 'customer',
        targetUserId: user.id,
        message: `${isEmergency ? '[EMERGENCY] ' : ''}Booking ${booking.referenceCode} (${service.title}) placed. Your Verification PIN is ${booking.verificationPin}.`,
        read: false,
        createdAt: now,
      });

      await db.addNotification({
        id: `ntf_${crypto.randomUUID()}`,
        targetRole: 'provider',
        message: `${isEmergency ? '🚨 EMERGENCY 60m Dispatch ' : 'New open dispatch '}${booking.referenceCode} in ${city}: ${service.title}.`,
        read: false,
        createdAt: now,
      });

      return res.status(201).json({ booking, walletBalance: updatedBalance });
    }
  );

  router.patch(
    '/bookings/:id/reschedule',
    requireAuth,
    requireRole('customer'),
    async (req: AuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const bookingId = cleanString(req.params.id, 64);
      const scheduledDate = cleanString(req.body?.scheduledDate, 20);
      const scheduledSlot = cleanString(req.body?.scheduledSlot, 20);
      const reason = cleanString(req.body?.reason, 180);

      if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)) {
        return res.status(400).json({ error: 'Select a valid reschedule date (YYYY-MM-DD).' });
      }
      if (!VALID_SLOTS.has(scheduledSlot)) {
        return res.status(400).json({ error: 'Select a valid time slot.' });
      }
      const todayStr = new Date().toISOString().split('T')[0];
      if (scheduledDate < todayStr) {
        return res.status(400).json({ error: 'Cannot reschedule a booking to a past date.' });
      }

      const booking = await db.findBookingById(bookingId);
      if (!booking) {
        return res.status(404).json({ error: 'Booking not found.' });
      }
      if (booking.customerId !== user.id) {
        return res.status(403).json({ error: 'You can only reschedule your own bookings.' });
      }
      if (booking.status !== 'pending' && booking.status !== 'confirmed') {
        return res.status(400).json({
          error: 'Only Pending or Confirmed bookings can be rescheduled.',
        });
      }
      if (booking.scheduledDate === scheduledDate && booking.scheduledSlot === scheduledSlot) {
        return res.status(400).json({ error: 'Please pick a different date or time slot.' });
      }

      const now = new Date().toISOString();
      const updated = await db.updateBooking(booking.id, {
        scheduledDate,
        scheduledSlot,
        rescheduledAt: now,
        rescheduleCount: (booking.rescheduleCount || 0) + 1,
        rescheduleReason: reason || undefined,
        updatedAt: now,
      });

      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: user.id,
        actorName: user.name,
        actorRole: 'customer',
        action: 'BOOKING_RESCHEDULED',
        targetType: 'booking',
        targetId: booking.id,
        details: `${booking.referenceCode} rescheduled to ${scheduledDate} at ${scheduledSlot}`,
        createdAt: now,
      });

      if (booking.providerId) {
        await db.addNotification({
          id: `ntf_${crypto.randomUUID()}`,
          targetRole: 'provider',
          targetUserId: booking.providerId,
          message: `Booking ${booking.referenceCode} rescheduled by customer to ${scheduledDate} at ${scheduledSlot}.`,
          read: false,
          createdAt: now,
        });
      }

      return res.json({ booking: updated });
    }
  );

  router.post(
    '/bookings/:id/claim',
    requireAuth,
    requireRole('provider'),
    async (req: AuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      if (user.approvalStatus !== 'approved') {
        return res.status(403).json({
          error: 'Your provider profile must be approved by an administrator before claiming jobs.',
        });
      }

      const bookingId = cleanString(req.params.id, 64);
      const now = new Date().toISOString();
      const updated = await db.claimPendingBooking(bookingId, user.id, user.name, now);

      if (!updated) {
        return res.status(409).json({
          error: 'This booking has already been claimed or is no longer open.',
        });
      }

      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: user.id,
        actorName: user.name,
        actorRole: 'provider',
        action: 'BOOKING_CLAIMED',
        targetType: 'booking',
        targetId: updated.id,
        details: `Provider ${user.name} claimed ${updated.referenceCode}`,
        createdAt: now,
      });

      await db.addNotification({
        id: `ntf_${crypto.randomUUID()}`,
        targetRole: 'customer',
        targetUserId: updated.customerId,
        message: `${user.name} accepted your booking ${updated.referenceCode} (${updated.serviceTitle}).`,
        read: false,
        createdAt: now,
      });

      const { verificationPin: _hiddenPin, ...providerSafe } = updated;
      return res.json({ booking: providerSafe });
    }
  );

  router.patch('/bookings/:id/status', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const bookingId = cleanString(req.params.id, 64);
    const nextStatus = req.body?.status as BookingStatus;
    const submittedPin = cleanString(req.body?.verificationPin, 8);
    const completionNotes = cleanString(req.body?.completionNotes, 300);

    const booking = await db.findBookingById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const now = new Date().toISOString();

    if (user.role === 'customer') {
      if (booking.customerId !== user.id) {
        return res.status(403).json({ error: 'You can only manage your own bookings.' });
      }
      if (nextStatus !== 'cancelled' || (booking.status !== 'pending' && booking.status !== 'confirmed')) {
        return res.status(400).json({
          error: 'Customers can only cancel bookings before a specialist is en route.',
        });
      }

      const updated = await db.updateBooking(booking.id, { status: 'cancelled', updatedAt: now });

      let walletBalance: number | undefined;
      if (booking.payMethod === 'wallet') {
        const refunded = await db.adjustWalletBalance(user.id, booking.totalPrice);
        if (refunded) {
          walletBalance = refunded.walletBalance;
          await db.addWalletTransaction({
            id: `tx_${crypto.randomUUID()}`,
            userId: user.id,
            title: `Refund – Cancelled ${booking.referenceCode}`,
            amount: booking.totalPrice,
            method: 'Sahulat Wallet',
            createdAt: now,
          });
        }
      }

      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: user.id,
        actorName: user.name,
        actorRole: 'customer',
        action: 'BOOKING_CANCELLED',
        targetType: 'booking',
        targetId: booking.id,
        details: `${booking.referenceCode} cancelled by customer${booking.payMethod === 'wallet' ? ' (wallet refunded)' : ''}`,
        createdAt: now,
      });

      if (booking.providerId) {
        await db.addNotification({
          id: `ntf_${crypto.randomUUID()}`,
          targetRole: 'provider',
          targetUserId: booking.providerId,
          message: `Booking ${booking.referenceCode} was cancelled by the customer.`,
          read: false,
          createdAt: now,
        });
      }

      return res.json({ booking: updated, walletBalance });
    }

    if (user.role === 'provider') {
      if (user.approvalStatus !== 'approved') {
        return res.status(403).json({ error: 'Provider account is not approved.' });
      }
      if (booking.providerId !== user.id) {
        return res.status(403).json({ error: 'You can only update bookings assigned to you.' });
      }
      const expectedNext = PROVIDER_TRANSITIONS[booking.status];
      if (!expectedNext || nextStatus !== expectedNext) {
        return res.status(400).json({
          error: `Invalid transition from ${booking.status} to ${nextStatus}. Expected ${expectedNext ?? 'none'}.`,
        });
      }
      if (nextStatus === 'completed') {
        if (!submittedPin || submittedPin !== booking.verificationPin) {
          return res.status(400).json({
            error: 'Invalid 4-digit Customer Verification PIN. Ask the customer for their booking PIN to close this job.',
          });
        }
      }

      const patch: Partial<BookingRecord> = {
        status: nextStatus,
        updatedAt: now,
      };
      if (completionNotes) {
        patch.completionNotes = completionNotes;
      }
      if (nextStatus === 'completed') {
        const beforePhoto = sanitizePhotoUrl(req.body?.beforePhotoUrl);
        const afterPhoto = sanitizePhotoUrl(req.body?.afterPhotoUrl);
        if (beforePhoto) patch.beforePhotoUrl = beforePhoto;
        if (afterPhoto) patch.afterPhotoUrl = afterPhoto;
      }
      if (nextStatus === 'completed' && Array.isArray(req.body?.checklistCompleted)) {
        patch.checklistCompleted = req.body.checklistCompleted
          .map((item: unknown) => cleanString(item, 100))
          .filter(Boolean)
          .slice(0, 6);
      }

      const updated = await db.updateBooking(booking.id, patch);
      if (updated && nextStatus === 'completed') {
        await ensurePassportForCompletedBooking(updated);
      }

      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: user.id,
        actorName: user.name,
        actorRole: 'provider',
        action: 'BOOKING_STAGE_ADVANCED',
        targetType: 'booking',
        targetId: booking.id,
        details: `${booking.referenceCode} moved to ${nextStatus}`,
        createdAt: now,
      });

      await db.addNotification({
        id: `ntf_${crypto.randomUUID()}`,
        targetRole: 'customer',
        targetUserId: booking.customerId,
        message:
          nextStatus === 'completed'
            ? `Booking ${booking.referenceCode} is Completed & saved to your Sahulat Service Passport.`
            : `Booking ${booking.referenceCode} is now ${nextStatus.replace('_', ' ')}.`,
        read: false,
        createdAt: now,
      });

      if (!updated) return res.status(404).json({ error: 'Booking not found.' });
      const { verificationPin: _hiddenPin, ...providerSafe } = updated;
      return res.json({ booking: providerSafe });
    }

    if (user.role === 'admin') {
      const patch: Partial<BookingRecord> = { updatedAt: now };
      const allowedAdminStatuses = new Set<BookingStatus>([
        'pending',
        'confirmed',
        'en_route',
        'in_progress',
        'completed',
        'cancelled',
      ]);
      if (nextStatus && allowedAdminStatuses.has(nextStatus)) {
        patch.status = nextStatus;
      }
      if (typeof req.body?.providerId === 'string' && req.body.providerId.trim()) {
        const targetProvider = await db.findUserById(cleanString(req.body.providerId, 64));
        if (!targetProvider || targetProvider.role !== 'provider' || targetProvider.approvalStatus !== 'approved') {
          return res.status(400).json({ error: 'Selected specialist must be an approved provider.' });
        }
        patch.providerId = targetProvider.id;
        patch.providerName = targetProvider.name;
        if (!patch.status && booking.status === 'pending') {
          patch.status = 'confirmed';
        }
      }
      const updated = await db.updateBooking(booking.id, patch);
      if (updated && updated.status === 'completed') {
        await ensurePassportForCompletedBooking(updated);
      }

      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: user.id,
        actorName: user.name,
        actorRole: 'admin',
        action: 'ADMIN_BOOKING_OVERRIDE',
        targetType: 'booking',
        targetId: booking.id,
        details: `Admin updated ${booking.referenceCode} (${patch.status ?? booking.status})`,
        createdAt: now,
      });
      return res.json({ booking: updated });
    }

    return res.status(403).json({ error: 'Access denied.' });
  });

  router.post(
    '/bookings/:id/review',
    requireAuth,
    requireRole('customer'),
    async (req: AuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const bookingId = cleanString(req.params.id, 64);
      const rating = cleanPositiveNumber(req.body?.rating, 1, 5);
      const comment = cleanString(req.body?.comment, 260);

      if (rating === null || rating < 1 || rating > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      }

      const booking = await db.findBookingById(bookingId);
      if (!booking) {
        return res.status(404).json({ error: 'Booking not found.' });
      }
      if (booking.customerId !== user.id) {
        return res.status(403).json({ error: 'You can only review your own completed bookings.' });
      }
      if (booking.status !== 'completed') {
        return res.status(400).json({ error: 'Only completed bookings can be reviewed.' });
      }
      if (booking.rating !== undefined) {
        return res.status(409).json({ error: 'This booking has already been reviewed.' });
      }

      const roundedRating = Math.round(rating);
      const now = new Date().toISOString();
      const updated = await db.updateBooking(booking.id, {
        rating: roundedRating,
        reviewComment: comment || 'Verified Sahulat service visit.',
        updatedAt: now,
      });

      const reviewRecord: ReviewRecord = {
        id: `rev_${crypto.randomUUID()}`,
        bookingId: booking.id,
        serviceId: booking.serviceId,
        serviceTitle: booking.serviceTitle,
        customerId: user.id,
        customerName: user.name,
        providerId: booking.providerId,
        providerName: booking.providerName,
        rating: roundedRating,
        comment: comment || 'Verified Sahulat service visit.',
        createdAt: now,
      };
      await db.createReview(reviewRecord);

      const service = await db.findServiceById(booking.serviceId);
      if (service) {
        const nextCount = service.reviewCount + 1;
        const nextAvg = Math.round(((service.rating * service.reviewCount + roundedRating) / nextCount) * 10) / 10;
        await db.updateService(service.id, { rating: nextAvg, reviewCount: nextCount });
      }

      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: user.id,
        actorName: user.name,
        actorRole: 'customer',
        action: 'REVIEW_SUBMITTED',
        targetType: 'review',
        targetId: reviewRecord.id,
        details: `${booking.referenceCode} rated ${roundedRating}/5 stars`,
        createdAt: now,
      });

      return res.json({ booking: updated, review: reviewRecord });
    }
  );

  // ---- Sahulat Service Passport (Unique Feature) ----
  router.get('/passport', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const allBookings = await db.listBookings();

    // Ensure completed bookings automatically have passport records persisted
    const scopedCompleted = allBookings.filter((b) => {
      if (b.status !== 'completed') return false;
      if (user.role === 'admin') return true;
      if (user.role === 'customer') return b.customerId === user.id;
      return b.providerId === user.id;
    });

    for (const completedBooking of scopedCompleted) {
      await ensurePassportForCompletedBooking(completedBooking);
    }

    const records =
      user.role === 'admin'
        ? await db.listAllPassports()
        : user.role === 'provider'
          ? await db.listPassportsForProvider(user.id)
          : await db.listPassportsForCustomer(user.id);

    return res.json({ records });
  });

  router.patch('/passport/:id/photos', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const passportId = cleanString(req.params.id, 80);
    const existing = await db.findPassportById(passportId);
    if (!existing) {
      return res.status(404).json({ error: 'Service Passport record not found.' });
    }

    const allowed =
      user.role === 'admin' ||
      existing.customerId === user.id ||
      existing.providerId === user.id;
    if (!allowed) {
      return res.status(403).json({ error: 'Access denied to this Service Passport record.' });
    }

    const beforePhotoUrl =
      req.body?.beforePhotoUrl !== undefined
        ? sanitizePhotoUrl(req.body.beforePhotoUrl)
        : existing.beforePhotoUrl;
    const afterPhotoUrl =
      req.body?.afterPhotoUrl !== undefined
        ? sanitizePhotoUrl(req.body.afterPhotoUrl)
        : existing.afterPhotoUrl;

    if (req.body?.beforePhotoUrl && !beforePhotoUrl) {
      return res.status(400).json({ error: 'Invalid Before Photo URL or image format.' });
    }
    if (req.body?.afterPhotoUrl && !afterPhotoUrl) {
      return res.status(400).json({ error: 'Invalid After Photo URL or image format.' });
    }

    const updated = await db.updatePassportPhotos(existing.id, { beforePhotoUrl, afterPhotoUrl });
    return res.json({ record: updated });
  });

  // ---- Complaints (Customer Submission & Admin Resolution) ----
  router.get('/complaints', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    if (user.role === 'admin') {
      const complaints = await db.listComplaints();
      return res.json({ complaints });
    }
    if (user.role === 'customer') {
      const complaints = await db.listComplaints(user.id);
      return res.json({ complaints });
    }
    return res.status(403).json({ error: 'Only customers or administrators can access complaints.' });
  });

  router.post(
    '/complaints',
    requireAuth,
    requireRole('customer'),
    async (req: AuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const subject = cleanString(req.body?.subject, 120);
      const description = cleanString(req.body?.description, 600);
      const bookingId = cleanString(req.body?.bookingId, 64) || undefined;
      const catRaw = req.body?.category;
      const category: ComplaintCategory =
        catRaw === 'quality' ||
        catRaw === 'conduct' ||
        catRaw === 'billing' ||
        catRaw === 'tuition' ||
        catRaw === 'safety'
          ? catRaw
          : 'other';

      if (subject.length < 4 || description.length < 10) {
        return res.status(400).json({
          error: 'Provide a clear complaint subject (4+ chars) and description (10+ chars).',
        });
      }

      let bookingRef: string | undefined;
      let providerId: string | undefined;
      let providerName: string | undefined;
      if (bookingId) {
        const b = await db.findBookingById(bookingId);
        if (!b || b.customerId !== user.id) {
          return res.status(403).json({ error: 'You can only reference your own booking.' });
        }
        bookingRef = b.referenceCode;
        providerId = b.providerId;
        providerName = b.providerName;
      }

      const now = new Date().toISOString();
      const record: ComplaintRecord = {
        id: `cmp_${crypto.randomUUID()}`,
        referenceCode: `CMP-${crypto.randomInt(10000, 99999)}`,
        bookingId,
        bookingRef,
        customerId: user.id,
        customerName: user.name,
        providerId,
        providerName,
        subject,
        category,
        description,
        status: 'open',
        createdAt: now,
        updatedAt: now,
      };

      await db.createComplaint(record);
      await db.addNotification({
        id: `ntf_${crypto.randomUUID()}`,
        targetRole: 'admin',
        message: `New complaint ${record.referenceCode} (${record.category}) from ${user.name}: ${record.subject}`,
        read: false,
        createdAt: now,
      });
      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: user.id,
        actorName: user.name,
        actorRole: 'customer',
        action: 'COMPLAINT_FILED',
        targetType: 'complaint',
        targetId: record.id,
        details: `${record.referenceCode} filed: ${record.subject}`,
        createdAt: now,
      });

      return res.status(201).json({ complaint: record });
    }
  );

  // ---- Provider Scoped Reviews & Profile ----
  router.get(
    '/provider/reviews',
    requireAuth,
    requireRole('provider'),
    async (req: AuthenticatedRequest, res: Response) => {
      const all = await db.listAllReviews(100);
      const mine = all.filter((r) => r.providerId === req.authUser!.id);
      return res.json({ reviews: mine });
    }
  );

  // ---- Admin Governance ----
  router.get(
    '/admin/overview',
    requireAuth,
    requireRole('admin'),
    async (_req: AuthenticatedRequest, res: Response) => {
      const [providers, customers, bookings, services, auditLogs, walletTransactions, complaints, reviews] =
        await Promise.all([
          db.listProviders(),
          db.listCustomers(),
          db.listBookings(),
          db.listServices(true),
          db.listAuditLogs(80),
          db.listAllWalletTransactions(60),
          db.listComplaints(),
          db.listAllReviews(80),
        ]);

      const completedBookings = bookings.filter((b) => b.status === 'completed');
      const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;
      const grossVolume = completedBookings.reduce((sum, b) => sum + b.totalPrice, 0);
      const activeJobs = bookings.filter(
        (b) => b.status === 'pending' || b.status === 'confirmed' || b.status === 'en_route' || b.status === 'in_progress'
      ).length;
      const totalWalletLiability = customers.reduce((sum, c) => sum + (c.walletBalance || 0), 0);
      const avgOrderValue =
        completedBookings.length > 0 ? Math.round(grossVolume / completedBookings.length) : 0;
      const completionRate =
        bookings.length > 0 ? Math.round((completedBookings.length / bookings.length) * 100) : 100;

      const cities = ['Karachi', 'Lahore', 'Islamabad'];
      const cityBreakdown = cities.map((city) => {
        const cityBookings = bookings.filter((b) => (b.city || 'Karachi') === city);
        const cityCompleted = cityBookings.filter((b) => b.status === 'completed');
        return {
          city,
          bookings: cityBookings.length,
          revenue: cityCompleted.reduce((s, b) => s + b.totalPrice, 0),
          providers: providers.filter((p) => (p.city || 'Karachi') === city).length,
          customers: customers.filter((c) => (c.city || 'Karachi') === city).length,
        };
      });

      const categories: ServiceCategory[] = [
        'Home Care',
        'Clinical Health',
        'Sanitization',
        'Education & Tuition',
      ];
      const categoryBreakdown = categories.map((category) => {
        const catBookings = bookings.filter((b) => b.serviceCategory === category);
        const catCompleted = catBookings.filter((b) => b.status === 'completed');
        return {
          category,
          bookings: catBookings.length,
          revenue: catCompleted.reduce((s, b) => s + b.totalPrice, 0),
          activeServices: services.filter((s) => s.category === category && s.active).length,
        };
      });

      res.json({
        kpis: {
          grossVolume,
          commissionEarned: Math.round(grossVolume * 0.1),
          totalBookings: bookings.length,
          activeJobs,
          completedCount: completedBookings.length,
          cancelledCount,
          pendingProviders: providers.filter((p) => p.approvalStatus === 'pending').length,
          approvedProviders: providers.filter((p) => p.approvalStatus === 'approved').length,
          totalCustomers: customers.length,
          activeServices: services.filter((s) => s.active).length,
          totalWalletLiability,
          avgOrderValue,
          completionRate,
          openComplaints: complaints.filter((c) => c.status === 'open' || c.status === 'investigating').length,
          totalReviews: reviews.length,
        },
        cityBreakdown,
        categoryBreakdown,
        providers: providers.map(toPublicUser),
        customers: customers.map(toPublicUser),
        services,
        auditLogs,
        walletTransactions,
        complaints,
        reviews,
      });
    }
  );

  router.patch(
    '/admin/complaints/:id',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const id = cleanString(req.params.id, 64);
      const statusRaw = req.body?.status as ComplaintStatus;
      const adminResolution = cleanString(req.body?.adminResolution, 400);
      const allowedStatuses = new Set<ComplaintStatus>(['open', 'investigating', 'resolved', 'dismissed']);
      if (!allowedStatuses.has(statusRaw)) {
        return res.status(400).json({ error: 'Invalid complaint status.' });
      }
      const existing = await db.findComplaintById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Complaint not found.' });
      }
      const now = new Date().toISOString();
      const updated = await db.updateComplaint(id, {
        status: statusRaw,
        adminResolution: adminResolution || existing.adminResolution,
        updatedAt: now,
      });
      await db.addNotification({
        id: `ntf_${crypto.randomUUID()}`,
        targetRole: 'customer',
        targetUserId: existing.customerId,
        message: `Complaint ${existing.referenceCode} updated to "${statusRaw}"${adminResolution ? `: ${adminResolution}` : '.'}`,
        read: false,
        createdAt: now,
      });
      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: req.authUser!.id,
        actorName: req.authUser!.name,
        actorRole: 'admin',
        action: `COMPLAINT_${statusRaw.toUpperCase()}`,
        targetType: 'complaint',
        targetId: id,
        details: `${existing.referenceCode} marked ${statusRaw}`,
        createdAt: now,
      });
      return res.json({ complaint: updated });
    }
  );

  router.delete(
    '/admin/reviews/:id',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const id = cleanString(req.params.id, 64);
      const removed = await db.deleteReview(id);
      if (!removed) {
        return res.status(404).json({ error: 'Review not found.' });
      }
      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: req.authUser!.id,
        actorName: req.authUser!.name,
        actorRole: 'admin',
        action: 'REVIEW_MODERATED',
        targetType: 'review',
        targetId: id,
        details: `Removed customer review ${id}`,
        createdAt: new Date().toISOString(),
      });
      return res.json({ ok: true, id });
    }
  );

  router.patch(
    '/admin/providers/:id',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const providerId = cleanString(req.params.id, 64);
      const status = req.body?.approvalStatus;
      if (status !== undefined && status !== 'approved' && status !== 'suspended' && status !== 'pending') {
        return res.status(400).json({ error: 'Invalid approval status.' });
      }

      const target = await db.findUserById(providerId);
      if (!target || target.role !== 'provider') {
        return res.status(404).json({ error: 'Provider account not found.' });
      }

      const patch: Partial<UserRecord> = {};
      if (status) patch.approvalStatus = status;
      if (req.body?.specialty !== undefined) {
        const specialty = cleanString(req.body.specialty, 80);
        if (specialty) patch.specialty = specialty;
      }
      if (req.body?.city !== undefined) {
        const city = cleanString(req.body.city, 60);
        if (city) patch.city = city;
      }

      const now = new Date().toISOString();
      const updated = await db.updateUser(providerId, patch);
      const resolvedStatus = patch.approvalStatus || target.approvalStatus;
      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: req.authUser!.id,
        actorName: req.authUser!.name,
        actorRole: 'admin',
        action: `PROVIDER_${resolvedStatus.toUpperCase()}`,
        targetType: 'user',
        targetId: providerId,
        details: `${target.name} (${target.email}) updated (${resolvedStatus})`,
        createdAt: now,
      });

      if (status) {
        await db.addNotification({
          id: `ntf_${crypto.randomUUID()}`,
          targetRole: 'provider',
          targetUserId: providerId,
          message: `Your Sahulat verification status was updated to "${status}".`,
          read: false,
          createdAt: now,
        });
      }

      return res.json({ provider: updated ? toPublicUser(updated) : null });
    }
  );

  router.patch(
    '/admin/users/:id/block',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const targetId = cleanString(req.params.id, 64);
      if (targetId === req.authUser!.id) {
        return res.status(400).json({ error: 'Cannot change status of your own admin session.' });
      }
      const target = await db.findUserById(targetId);
      if (!target || target.role === 'admin') {
        return res.status(404).json({ error: 'User account not found.' });
      }

      const nextStatus = target.approvalStatus === 'suspended' ? 'approved' : 'suspended';
      const now = new Date().toISOString();
      const updated = await db.updateUser(targetId, { approvalStatus: nextStatus });

      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: req.authUser!.id,
        actorName: req.authUser!.name,
        actorRole: 'admin',
        action: nextStatus === 'suspended' ? 'USER_BLOCKED' : 'USER_UNBLOCKED',
        targetType: 'user',
        targetId,
        details: `${target.name} (${target.role}) status changed to ${nextStatus}`,
        createdAt: now,
      });

      return res.json({ user: updated ? toPublicUser(updated) : null });
    }
  );

  router.post(
    '/admin/users/:id/wallet',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const targetId = cleanString(req.params.id, 64);
      const rawAmount = Number(req.body?.amount);
      const reason = cleanString(req.body?.reason, 120) || 'Admin balance adjustment';

      if (!Number.isFinite(rawAmount) || Math.round(rawAmount) === 0 || Math.abs(rawAmount) > 500000) {
        return res.status(400).json({
          error: 'Enter a non-zero adjustment amount up to PKR 500,000.',
        });
      }

      const target = await db.findUserById(targetId);
      if (!target || target.role === 'admin') {
        return res.status(404).json({ error: 'Target account not found.' });
      }

      const rounded = Math.round(rawAmount);
      const updated = await db.adjustWalletBalance(targetId, rounded);
      if (!updated) {
        return res.status(400).json({
          error: 'Insufficient customer wallet balance for a debit adjustment.',
        });
      }

      const now = new Date().toISOString();
      const tx = await db.addWalletTransaction({
        id: `tx_${crypto.randomUUID()}`,
        userId: targetId,
        title: `Admin Adjustment · ${reason}`,
        amount: rounded,
        method: 'Admin Governance',
        createdAt: now,
      });

      await db.addNotification({
        id: `ntf_${crypto.randomUUID()}`,
        targetRole: target.role,
        targetUserId: targetId,
        message: `Sahulat Admin ${rounded > 0 ? 'credited' : 'adjusted'} Rs ${Math.abs(rounded).toLocaleString()} (${reason}).`,
        read: false,
        createdAt: now,
      });

      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: req.authUser!.id,
        actorName: req.authUser!.name,
        actorRole: 'admin',
        action: 'ADMIN_WALLET_ADJUST',
        targetType: 'wallet',
        targetId: tx.id,
        details: `${rounded > 0 ? '+' : ''}PKR ${rounded} for ${target.name} (${reason})`,
        createdAt: now,
      });

      return res.json({ user: toPublicUser(updated), transaction: tx });
    }
  );

  router.post(
    '/admin/bookings/:id/refund',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const bookingId = cleanString(req.params.id, 64);
      const booking = await db.findBookingById(bookingId);
      if (!booking) {
        return res.status(404).json({ error: 'Booking not found.' });
      }
      if (booking.status === 'cancelled') {
        return res.status(409).json({ error: 'Booking is already cancelled.' });
      }

      const creditWallet = Boolean(req.body?.creditWallet ?? true);
      const now = new Date().toISOString();
      const updated = await db.updateBooking(booking.id, {
        status: 'cancelled',
        updatedAt: now,
      });

      let refunded = false;
      if (creditWallet) {
        const creditedUser = await db.adjustWalletBalance(booking.customerId, booking.totalPrice);
        if (creditedUser) {
          refunded = true;
          await db.addWalletTransaction({
            id: `tx_${crypto.randomUUID()}`,
            userId: booking.customerId,
            title: `Admin Refund – ${booking.referenceCode}`,
            amount: booking.totalPrice,
            method: 'Sahulat Wallet',
            createdAt: now,
          });
        }
      }

      await db.addNotification({
        id: `ntf_${crypto.randomUUID()}`,
        targetRole: 'customer',
        targetUserId: booking.customerId,
        message: `Admin cancelled ${booking.referenceCode}${refunded ? ` and credited Rs ${booking.totalPrice.toLocaleString()} to your Wallet.` : '.'}`,
        read: false,
        createdAt: now,
      });

      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: req.authUser!.id,
        actorName: req.authUser!.name,
        actorRole: 'admin',
        action: 'ADMIN_BOOKING_REFUND',
        targetType: 'booking',
        targetId: booking.id,
        details: `${booking.referenceCode} cancelled${refunded ? ` + PKR ${booking.totalPrice} refunded to wallet` : ''}`,
        createdAt: now,
      });

      return res.json({ booking: updated, refunded });
    }
  );

  router.post(
    '/admin/broadcast',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const audience = req.body?.audience;
      const message = cleanString(req.body?.message, 260);
      if (audience !== 'all' && audience !== 'customer' && audience !== 'provider') {
        return res.status(400).json({ error: 'Audience must be all, customer, or provider.' });
      }
      if (message.length < 6) {
        return res.status(400).json({ error: 'Broadcast message must be at least 6 characters.' });
      }

      const now = new Date().toISOString();
      const targets: Array<'customer' | 'provider'> =
        audience === 'all' ? ['customer', 'provider'] : [audience];

      for (const targetRole of targets) {
        await db.addNotification({
          id: `ntf_${crypto.randomUUID()}`,
          targetRole,
          message: `[Announcement] ${message}`,
          read: false,
          createdAt: now,
        });
      }

      await db.addAuditLog({
        id: `aud_${crypto.randomUUID()}`,
        actorId: req.authUser!.id,
        actorName: req.authUser!.name,
        actorRole: 'admin',
        action: 'ADMIN_BROADCAST',
        targetType: 'auth',
        targetId: audience,
        details: `Sent announcement to ${audience}: "${message.slice(0, 80)}"`,
        createdAt: now,
      });

      return res.status(201).json({ ok: true, sentTo: targets });
    }
  );

  // ---- Website-Scoped Sahulat AI Concierge ----
  router.post('/ai/chat', async (req: Request, res: Response) => {
    const message = cleanString(req.body?.message, 600);
    if (!message) {
      return res.status(400).json({ error: 'Please type a question about Sahulat services.' });
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const history: ConciergeTurn[] = rawHistory
      .filter(
        (item: unknown): item is { role: 'user' | 'assistant'; text: string } =>
          typeof item === 'object' &&
          item !== null &&
          ((item as { role?: unknown }).role === 'user' || (item as { role?: unknown }).role === 'assistant') &&
          typeof (item as { text?: unknown }).text === 'string'
      )
      .slice(-6)
      .map((item: { role: 'user' | 'assistant'; text: string }) => ({
        role: item.role,
        text: cleanString(item.text, 400),
      }));

    try {
      const services = await db.listServices(false);
      const result = await askSahulatConcierge(message, history, services);
      return res.json(result);
    } catch (err) {
      const msg = (err as Error).message || 'Unable to reach Sahulat AI Concierge.';
      return res.status(502).json({ error: msg });
    }
  });

  return router;
}
