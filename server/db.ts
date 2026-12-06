import fs from 'fs';
import path from 'path';
import { MongoClient, type Db } from 'mongodb';
import type {
  AuditLogEntry,
  BookingRecord,
  NotificationItem,
  ServiceItem,
  UserRecord,
  WalletTransaction,
} from './types.js';

interface LocalStoreShape {
  users: UserRecord[];
  services: ServiceItem[];
  bookings: BookingRecord[];
  auditLogs: AuditLogEntry[];
  walletTransactions: WalletTransaction[];
  notifications: NotificationItem[];
}

const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'svc_plumbing_filtration',
    title: 'Master Plumbing, Geyser & RO Filtration',
    category: 'Home Care',
    basePrice: 2100,
    durationMins: 60,
    summary:
      'Acoustic leak diagnostics, concealed mixer valve servicing, water pressure pump tuning, and under-sink RO membrane replacement.',
    includedSteps: [
      'Acoustic leak & pressure drop check',
      'TDS water quality test & cartridge flush',
      'Fixture seal and trap inspection',
    ],
    imageUrl: '/src/assets/images/service_plumbing_repair_1796539765553.jpg',
    rating: 4.9,
    reviewCount: 248,
    active: true,
    featured: true,
  },
  {
    id: 'svc_clinical_nurse',
    title: 'In-Home Clinical Nursing & Vitals Check',
    category: 'Clinical Health',
    basePrice: 3200,
    durationMins: 60,
    summary:
      'Licensed RN visit for post-operative wound dressing, IV/IM administration, catheter care, blood pressure profiling, and vitals log.',
    includedSteps: [
      'Digital vitals & oxygen saturation check',
      'Sterile dressing or prescribed infusion care',
      'Written care summary for your physician',
    ],
    imageUrl: '/src/assets/images/service_health_visit_1796539763650.jpg',
    rating: 4.9,
    reviewCount: 192,
    active: true,
    featured: true,
  },
  {
    id: 'svc_electrical_hvac',
    title: 'Precision Electrical & Inverter HVAC Diagnostic',
    category: 'Home Care',
    basePrice: 2400,
    durationMins: 75,
    summary:
      'Certified engineer inspection for circuit breakers, UPS/solar hybrid load balancing, earthing audits, and split-inverter AC tune-ups.',
    includedSteps: [
      'Thermal load & voltage stability testing',
      'Breaker panel safety & earthing audit',
      'Filter & condenser coil performance tune-up',
    ],
    imageUrl: '/src/assets/images/service_electrical_hvac_1796539763164.jpg',
    rating: 4.8,
    reviewCount: 284,
    active: true,
    featured: true,
  },
  {
    id: 'svc_deep_sanitization',
    title: 'Hospital-Grade Steam & Kitchen Sanitization',
    category: 'Sanitization',
    basePrice: 3800,
    durationMins: 120,
    summary:
      'Chemical-safe 160°C dry-vapor decontamination for stone countertops, range hoods, nurseries, mattresses, and overhead water tanks.',
    includedSteps: [
      '160°C dry-vapor surface sterilization',
      'Food-safe degreasing of kitchen surfaces',
      'HEPA allergen extraction on upholstery',
    ],
    imageUrl: '/src/assets/images/service_deep_sanitization_1796539764001.jpg',
    rating: 4.9,
    reviewCount: 176,
    active: true,
    featured: true,
  },
  {
    id: 'svc_carpentry_craft',
    title: 'Master Carpentry, Smart Locks & Cabinetry',
    category: 'Home Care',
    basePrice: 2300,
    durationMins: 70,
    summary:
      'Biometric smart door lock installation, architectural hinge realignment, drawer runner replacement, and custom hardwood repair.',
    includedSteps: [
      'Precision mortise alignment & lock calibration',
      'Soft-close cabinet hardware adjustment',
      'Dust-contained finish cleanup',
    ],
    imageUrl: '/src/assets/images/service_carpentry_craft_1796540221859.jpg',
    rating: 4.8,
    reviewCount: 134,
    active: true,
    featured: false,
  },
  {
    id: 'svc_appliance_tech',
    title: 'Major Appliance, Washer & Cooling Repair',
    category: 'Home Care',
    basePrice: 2600,
    durationMins: 65,
    summary:
      'Component-level diagnostics for inverter refrigerators, front-load washing machines, dishwashers, and built-in ovens.',
    includedSteps: [
      'Inverter PCB & compressor amperage check',
      'Drum bearing, inlet valve & drain filter service',
      '30-day workmanship warranty slip',
    ],
    imageUrl: '/src/assets/images/service_appliance_tech_1796540222303.jpg',
    rating: 4.8,
    reviewCount: 165,
    active: true,
    featured: false,
  },
  {
    id: 'svc_physiotherapy',
    title: 'Home Orthopedic & Elder Physiotherapy',
    category: 'Clinical Health',
    basePrice: 3600,
    durationMins: 50,
    summary:
      'One-on-one rehabilitation session for joint replacement recovery, stroke mobility, back pain relief, and senior balance training.',
    includedSteps: [
      'Range-of-motion baseline assessment',
      'Guided manual therapy & resistance routine',
      '7-day home recovery exercise sheet',
    ],
    imageUrl: '/src/assets/images/service_elder_physio_1796540222324.jpg',
    rating: 4.9,
    reviewCount: 129,
    active: true,
    featured: false,
  },
  {
    id: 'svc_diagnostic_lab',
    title: 'Morning Home Lab Sample & Phlebotomy',
    category: 'Clinical Health',
    basePrice: 1500,
    durationMins: 25,
    summary:
      'Painless fasting blood draw, HbA1c, lipid profile, CBC, and culture collection from home with cold-chain lab transport.',
    includedSteps: [
      'Single-use sterile vacuum phlebotomy kit',
      'Temperature-controlled sample transit',
      'Same-evening digital report dispatch',
    ],
    imageUrl: '/src/assets/images/service_health_visit_1796539763650.jpg',
    rating: 4.9,
    reviewCount: 342,
    active: true,
    featured: false,
  },
  {
    id: 'svc_elder_attendant',
    title: '12-Hour Trained Elder Care Attendant',
    category: 'Clinical Health',
    basePrice: 4500,
    durationMins: 720,
    summary:
      'Background-verified caregiving shift covering medication reminders, assisted mobility, meal prep, and vital charting for seniors.',
    includedSteps: [
      'Hourly mobility & hydration log',
      'Timed prescription & glucose checks',
      'Family handoff summary at shift end',
    ],
    imageUrl: '/src/assets/images/service_elder_physio_1796540222324.jpg',
    rating: 4.9,
    reviewCount: 112,
    active: true,
    featured: false,
  },
  {
    id: 'svc_pest_shield',
    title: 'Odorless Termite & Household Pest Shield',
    category: 'Sanitization',
    basePrice: 3400,
    durationMins: 90,
    summary:
      'Child- and pet-safe gel baiting and perimeter barrier treatment targeting termites, roaches, and mosquitoes with 90-day coverage.',
    includedSteps: [
      'Moisture & entry-point thermal sweep',
      'Odorless botanical & gel micro-dosing',
      '90-day complimentary follow-up check',
    ],
    imageUrl: '/src/assets/images/service_deep_sanitization_1796539764001.jpg',
    rating: 4.8,
    reviewCount: 154,
    active: true,
    featured: false,
  },
];

function resolveLocalDbPath(): string {
  if (process.env.VERCEL === '1') {
    return '/tmp/sahulat-db.json';
  }
  return path.resolve(process.cwd(), 'data', 'sahulat-db.json');
}

function normalizeUser(user: UserRecord): UserRecord {
  return {
    ...user,
    walletBalance: typeof user.walletBalance === 'number' && Number.isFinite(user.walletBalance) ? user.walletBalance : 0,
    available: user.available !== undefined ? user.available : true,
  };
}

class SahulatRepository {
  private mongoDb: Db | null = null;
  private storageMode: 'mongodb' | 'local-store' = 'local-store';
  private localData: LocalStoreShape = {
    users: [],
    services: [...DEFAULT_SERVICES],
    bookings: [],
    auditLogs: [],
    walletTransactions: [],
    notifications: [],
  };
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;
    this.initPromise = this._doInit();
    return this.initPromise;
  }

  private async _doInit(): Promise<void> {
    const mongoUri = process.env.MONGO_URI?.trim();
    if (mongoUri && (mongoUri.startsWith('mongodb://') || mongoUri.startsWith('mongodb+srv://'))) {
      try {
        const client = new MongoClient(mongoUri, {
          serverSelectionTimeoutMS: 4000,
          connectTimeoutMS: 4000,
        });
        await client.connect();
        const db = client.db();
        await db.command({ ping: 1 });
        this.mongoDb = db;
        this.storageMode = 'mongodb';
        await this.ensureMongoSeed();
        this.initialized = true;
        return;
      } catch (err) {
        console.warn('MongoDB Atlas unavailable in current environment; using local persistent store.', (err as Error).message);
      }
    }

    this.loadLocalStore();
    this.initialized = true;
  }

  getStorageMode(): 'mongodb' | 'local-store' {
    return this.storageMode;
  }

  private async ensureMongoSeed(): Promise<void> {
    if (!this.mongoDb) return;
    const servicesCol = this.mongoDb.collection<ServiceItem>('services');
    for (const def of DEFAULT_SERVICES) {
      const exists = await servicesCol.findOne({ id: def.id });
      if (!exists) {
        await servicesCol.insertOne({ ...def });
      } else if (def.imageUrl && !exists.imageUrl) {
        await servicesCol.updateOne({ id: def.id }, { $set: { imageUrl: def.imageUrl } });
      }
    }
  }

  private loadLocalStore(): void {
    const filePath = resolveLocalDbPath();
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<LocalStoreShape>;
        const existingServices = Array.isArray(parsed.services) ? parsed.services : [];
        const byId = new Map(existingServices.map((s) => [s.id, s]));
        for (const def of DEFAULT_SERVICES) {
          const prev = byId.get(def.id);
          if (!prev) {
            existingServices.push({ ...def });
          } else if (def.imageUrl && !prev.imageUrl) {
            prev.imageUrl = def.imageUrl;
          }
        }
        this.localData = {
          users: Array.isArray(parsed.users) ? parsed.users.map(normalizeUser) : [],
          services: existingServices.length > 0 ? existingServices : [...DEFAULT_SERVICES],
          bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
          walletTransactions: Array.isArray(parsed.walletTransactions) ? parsed.walletTransactions : [],
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        };
        this.saveLocalStore();
      } else {
        this.saveLocalStore();
      }
    } catch {
      this.localData = {
        users: [],
        services: [...DEFAULT_SERVICES],
        bookings: [],
        auditLogs: [],
        walletTransactions: [],
        notifications: [],
      };
      this.saveLocalStore();
    }
  }

  private saveLocalStore(): void {
    const filePath = resolveLocalDbPath();
    try {
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tempPath = `${filePath}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.localData, null, 2), 'utf8');
      fs.renameSync(tempPath, filePath);
    } catch (err) {
      console.warn('Could not flush local store to disk:', (err as Error).message);
    }
  }

  // ---- Users ----
  async countAdmins(): Promise<number> {
    await this.init();
    if (this.mongoDb) {
      return this.mongoDb.collection<UserRecord>('users').countDocuments({ role: 'admin' });
    }
    return this.localData.users.filter((u) => u.role === 'admin').length;
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    await this.init();
    if (this.mongoDb) {
      const doc = await this.mongoDb.collection<UserRecord>('users').findOne({ email });
      return doc ? normalizeUser(doc) : null;
    }
    const found = this.localData.users.find((u) => u.email === email);
    return found ? normalizeUser(found) : null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    await this.init();
    if (this.mongoDb) {
      const doc = await this.mongoDb.collection<UserRecord>('users').findOne({ id });
      return doc ? normalizeUser(doc) : null;
    }
    const found = this.localData.users.find((u) => u.id === id);
    return found ? normalizeUser(found) : null;
  }

  async findFirstAdmin(): Promise<UserRecord | null> {
    await this.init();
    if (this.mongoDb) {
      const doc = await this.mongoDb.collection<UserRecord>('users').findOne({ role: 'admin' });
      return doc ? normalizeUser(doc) : null;
    }
    const found = this.localData.users.find((u) => u.role === 'admin');
    return found ? normalizeUser(found) : null;
  }

  async createUser(user: UserRecord): Promise<UserRecord> {
    await this.init();
    const normalized = normalizeUser(user);
    if (this.mongoDb) {
      await this.mongoDb.collection<UserRecord>('users').insertOne({ ...normalized });
      return normalized;
    }
    this.localData.users.push(normalized);
    this.saveLocalStore();
    return normalized;
  }

  async updateUser(id: string, patch: Partial<UserRecord>): Promise<UserRecord | null> {
    await this.init();
    if (this.mongoDb) {
      await this.mongoDb.collection<UserRecord>('users').updateOne({ id }, { $set: patch });
      return this.findUserById(id);
    }
    const idx = this.localData.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    this.localData.users[idx] = normalizeUser({ ...this.localData.users[idx], ...patch });
    this.saveLocalStore();
    return this.localData.users[idx];
  }

  async adjustWalletBalance(userId: string, delta: number): Promise<UserRecord | null> {
    await this.init();
    if (this.mongoDb) {
      const filter =
        delta < 0
          ? { id: userId, walletBalance: { $gte: Math.abs(delta) } }
          : { id: userId };
      const res = await this.mongoDb.collection<UserRecord>('users').findOneAndUpdate(
        filter,
        { $inc: { walletBalance: delta } },
        { returnDocument: 'after' }
      );
      return res ? normalizeUser(res) : null;
    }
    const idx = this.localData.users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    const current = normalizeUser(this.localData.users[idx]).walletBalance;
    if (delta < 0 && current < Math.abs(delta)) {
      return null;
    }
    this.localData.users[idx] = normalizeUser({
      ...this.localData.users[idx],
      walletBalance: current + delta,
    });
    this.saveLocalStore();
    return this.localData.users[idx];
  }

  async listProviders(): Promise<UserRecord[]> {
    await this.init();
    if (this.mongoDb) {
      const rows = await this.mongoDb
        .collection<UserRecord>('users')
        .find({ role: 'provider' })
        .sort({ createdAt: -1 })
        .toArray();
      return rows.map(normalizeUser);
    }
    return this.localData.users
      .filter((u) => u.role === 'provider')
      .map(normalizeUser)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listCustomers(): Promise<UserRecord[]> {
    await this.init();
    if (this.mongoDb) {
      const rows = await this.mongoDb
        .collection<UserRecord>('users')
        .find({ role: 'customer' })
        .sort({ createdAt: -1 })
        .toArray();
      return rows.map(normalizeUser);
    }
    return this.localData.users
      .filter((u) => u.role === 'customer')
      .map(normalizeUser)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  // ---- Wallet Transactions ----
  async listWalletTransactions(userId: string): Promise<WalletTransaction[]> {
    await this.init();
    if (this.mongoDb) {
      return this.mongoDb
        .collection<WalletTransaction>('wallet_transactions')
        .find({ userId })
        .sort({ createdAt: -1 })
        .limit(80)
        .toArray();
    }
    return this.localData.walletTransactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 80);
  }

  async listAllWalletTransactions(limit = 80): Promise<WalletTransaction[]> {
    await this.init();
    if (this.mongoDb) {
      return this.mongoDb
        .collection<WalletTransaction>('wallet_transactions')
        .find({})
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();
    }
    return [...this.localData.walletTransactions]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async addWalletTransaction(tx: WalletTransaction): Promise<WalletTransaction> {
    await this.init();
    if (this.mongoDb) {
      await this.mongoDb.collection<WalletTransaction>('wallet_transactions').insertOne({ ...tx });
      return tx;
    }
    this.localData.walletTransactions.unshift(tx);
    this.saveLocalStore();
    return tx;
  }

  // ---- Notifications ----
  async listNotifications(role: UserRecord['role'], userId: string): Promise<NotificationItem[]> {
    await this.init();
    if (this.mongoDb) {
      return this.mongoDb
        .collection<NotificationItem>('notifications')
        .find({
          targetRole: role,
          $or: [{ targetUserId: userId }, { targetUserId: { $exists: false } }, { targetUserId: '' }],
        })
        .sort({ createdAt: -1 })
        .limit(50)
        .toArray();
    }
    return this.localData.notifications
      .filter((n) => n.targetRole === role && (!n.targetUserId || n.targetUserId === userId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50);
  }

  async addNotification(item: NotificationItem): Promise<void> {
    await this.init();
    if (this.mongoDb) {
      await this.mongoDb.collection<NotificationItem>('notifications').insertOne({ ...item });
      return;
    }
    this.localData.notifications.unshift(item);
    if (this.localData.notifications.length > 300) {
      this.localData.notifications = this.localData.notifications.slice(0, 300);
    }
    this.saveLocalStore();
  }

  async markNotificationsRead(role: UserRecord['role'], userId: string): Promise<void> {
    await this.init();
    if (this.mongoDb) {
      await this.mongoDb.collection<NotificationItem>('notifications').updateMany(
        {
          targetRole: role,
          $or: [{ targetUserId: userId }, { targetUserId: { $exists: false } }, { targetUserId: '' }],
        },
        { $set: { read: true } }
      );
      return;
    }
    this.localData.notifications = this.localData.notifications.map((n) =>
      n.targetRole === role && (!n.targetUserId || n.targetUserId === userId)
        ? { ...n, read: true }
        : n
    );
    this.saveLocalStore();
  }

  // ---- Services ----
  async listServices(includeInactive = false): Promise<ServiceItem[]> {
    await this.init();
    if (this.mongoDb) {
      const filter = includeInactive ? {} : { active: true };
      return this.mongoDb.collection<ServiceItem>('services').find(filter).toArray();
    }
    return includeInactive
      ? [...this.localData.services]
      : this.localData.services.filter((s) => s.active);
  }

  async findServiceById(id: string): Promise<ServiceItem | null> {
    await this.init();
    if (this.mongoDb) {
      return this.mongoDb.collection<ServiceItem>('services').findOne({ id });
    }
    return this.localData.services.find((s) => s.id === id) ?? null;
  }

  async createService(service: ServiceItem): Promise<ServiceItem> {
    await this.init();
    if (this.mongoDb) {
      await this.mongoDb.collection<ServiceItem>('services').insertOne({ ...service });
      return service;
    }
    this.localData.services.unshift(service);
    this.saveLocalStore();
    return service;
  }

  async updateService(id: string, patch: Partial<ServiceItem>): Promise<ServiceItem | null> {
    await this.init();
    if (this.mongoDb) {
      await this.mongoDb.collection<ServiceItem>('services').updateOne({ id }, { $set: patch });
      return this.findServiceById(id);
    }
    const idx = this.localData.services.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    this.localData.services[idx] = { ...this.localData.services[idx], ...patch };
    this.saveLocalStore();
    return this.localData.services[idx];
  }

  async deleteService(id: string): Promise<boolean> {
    await this.init();
    if (this.mongoDb) {
      const res = await this.mongoDb.collection<ServiceItem>('services').deleteOne({ id });
      return res.deletedCount > 0;
    }
    const prevLen = this.localData.services.length;
    this.localData.services = this.localData.services.filter((s) => s.id !== id);
    if (this.localData.services.length === prevLen) return false;
    this.saveLocalStore();
    return true;
  }

  // ---- Bookings ----
  async listBookings(): Promise<BookingRecord[]> {
    await this.init();
    if (this.mongoDb) {
      return this.mongoDb
        .collection<BookingRecord>('bookings')
        .find({})
        .sort({ createdAt: -1 })
        .toArray();
    }
    return [...this.localData.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async findBookingById(id: string): Promise<BookingRecord | null> {
    await this.init();
    if (this.mongoDb) {
      return this.mongoDb.collection<BookingRecord>('bookings').findOne({ id });
    }
    return this.localData.bookings.find((b) => b.id === id) ?? null;
  }

  async createBooking(booking: BookingRecord): Promise<BookingRecord> {
    await this.init();
    if (this.mongoDb) {
      await this.mongoDb.collection<BookingRecord>('bookings').insertOne({ ...booking });
      return booking;
    }
    this.localData.bookings.unshift(booking);
    this.saveLocalStore();
    return booking;
  }

  async updateBooking(id: string, patch: Partial<BookingRecord>): Promise<BookingRecord | null> {
    await this.init();
    if (this.mongoDb) {
      await this.mongoDb.collection<BookingRecord>('bookings').updateOne({ id }, { $set: patch });
      return this.findBookingById(id);
    }
    const idx = this.localData.bookings.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    this.localData.bookings[idx] = { ...this.localData.bookings[idx], ...patch };
    this.saveLocalStore();
    return this.localData.bookings[idx];
  }

  async claimPendingBooking(
    bookingId: string,
    providerId: string,
    providerName: string,
    updatedAt: string
  ): Promise<BookingRecord | null> {
    await this.init();
    if (this.mongoDb) {
      const result = await this.mongoDb.collection<BookingRecord>('bookings').findOneAndUpdate(
        { id: bookingId, status: 'pending', $or: [{ providerId: { $exists: false } }, { providerId: '' }, { providerId: undefined }] },
        { $set: { providerId, providerName, status: 'confirmed', updatedAt } },
        { returnDocument: 'after' }
      );
      return result ?? null;
    }
    const idx = this.localData.bookings.findIndex(
      (b) => b.id === bookingId && b.status === 'pending' && !b.providerId
    );
    if (idx === -1) return null;
    this.localData.bookings[idx] = {
      ...this.localData.bookings[idx],
      providerId,
      providerName,
      status: 'confirmed',
      updatedAt,
    };
    this.saveLocalStore();
    return this.localData.bookings[idx];
  }

  // ---- Audit Logs ----
  async addAuditLog(entry: AuditLogEntry): Promise<void> {
    await this.init();
    if (this.mongoDb) {
      await this.mongoDb.collection<AuditLogEntry>('audit_logs').insertOne({ ...entry });
      return;
    }
    this.localData.auditLogs.unshift(entry);
    if (this.localData.auditLogs.length > 200) {
      this.localData.auditLogs = this.localData.auditLogs.slice(0, 200);
    }
    this.saveLocalStore();
  }

  async listAuditLogs(limit = 40): Promise<AuditLogEntry[]> {
    await this.init();
    if (this.mongoDb) {
      return this.mongoDb
        .collection<AuditLogEntry>('audit_logs')
        .find({})
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();
    }
    return this.localData.auditLogs.slice(0, limit);
  }
}

export const db = new SahulatRepository();

