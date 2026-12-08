export type UserRole = 'customer' | 'provider' | 'admin';

export type ApprovalStatus = 'approved' | 'pending' | 'suspended';

export type ServiceCategory =
  | 'Home Care'
  | 'Clinical Health'
  | 'Sanitization'
  | 'Education & Tuition';

export type UrgencyLevel = 'standard' | 'priority' | 'emergency';

export type PaymentMethod = 'wallet' | 'jazzcash' | 'easypaisa' | 'cash';

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'en_route'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface SavedAddress {
  id: string;
  label: string;
  city: string;
  address: string;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  specialty?: string;
  city?: string;
  address?: string;
  emergencyContact?: string;
  savedAddresses?: SavedAddress[];
  cnic?: string;
  walletBalance: number;
  available?: boolean;
  docsSubmitted?: boolean;
  subjects?: string[];
  classModes?: Array<'online' | 'physical'>;
  passwordHash: string;
  createdAt: string;
}

export type PublicUser = Omit<UserRecord, 'passwordHash'>;

export interface PublicProvider {
  id: string;
  name: string;
  specialty: string;
  city: string;
  approvalStatus: ApprovalStatus;
  rating: number;
  jobsCompleted: number;
  basePrice: number;
  experienceYears: number;
  available: boolean;
  subjects?: string[];
  classModes?: Array<'online' | 'physical'>;
}

export interface ServiceItem {
  id: string;
  title: string;
  category: ServiceCategory;
  basePrice: number;
  durationMins: number;
  summary: string;
  includedSteps: string[];
  imageUrl?: string;
  rating: number;
  reviewCount: number;
  active: boolean;
  featured: boolean;
}

export interface BookingRecord {
  id: string;
  referenceCode: string;
  serviceId: string;
  serviceTitle: string;
  serviceCategory: ServiceCategory;
  customerId: string;
  customerName: string;
  providerId?: string;
  providerName?: string;
  status: BookingStatus;
  urgency: UrgencyLevel;
  isEmergency?: boolean;
  scopeUnits?: number;
  addons?: string[];
  classMode?: 'online' | 'physical';
  subjectFocus?: string;
  schedulePreference?: string;
  gradeOrLevel?: string;
  payMethod: PaymentMethod;
  scheduledDate: string;
  scheduledSlot: string;
  address: string;
  city: string;
  notes: string;
  totalPrice: number;
  voucherCode?: string;
  discountAmount?: number;
  verificationPin: string;
  completionNotes?: string;
  checklistCompleted?: string[];
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  rescheduledAt?: string;
  rescheduleCount?: number;
  rescheduleReason?: string;
  rating?: number;
  reviewComment?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRecord {
  id: string;
  bookingId: string;
  serviceId: string;
  serviceTitle: string;
  customerId: string;
  customerName: string;
  providerId?: string;
  providerName?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type ComplaintStatus = 'open' | 'investigating' | 'resolved' | 'dismissed';

export type ComplaintCategory = 'quality' | 'conduct' | 'billing' | 'tuition' | 'safety' | 'other';

export interface ComplaintRecord {
  id: string;
  referenceCode: string;
  bookingId?: string;
  bookingRef?: string;
  customerId: string;
  customerName: string;
  providerId?: string;
  providerName?: string;
  subject: string;
  category: ComplaintCategory;
  description: string;
  status: ComplaintStatus;
  adminResolution?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceReminder {
  dueDate: string;
  title: string;
  reason: string;
  intervalDays: number;
}

export interface ServicePassportRecord {
  id: string;
  bookingId: string;
  referenceCode: string;
  customerId: string;
  customerName: string;
  providerId?: string;
  providerName?: string;
  serviceId: string;
  serviceTitle: string;
  serviceCategory: ServiceCategory;
  bookingDate: string;
  completedAt: string;
  finalPrice: number;
  workSummary: string;
  checklistCompleted?: string[];
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  isEmergency?: boolean;
  maintenanceReminder?: MaintenanceReminder | null;
  createdAt: string;
}

export interface DemoOtpChallenge {
  id: string;
  email: string;
  purpose: 'login' | 'register';
  codeHash: string;
  expiresAt: string;
  verified: boolean;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  title: string;
  amount: number;
  method: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  targetRole: UserRole;
  targetUserId?: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType:
    | 'booking'
    | 'service'
    | 'user'
    | 'auth'
    | 'wallet'
    | 'passport'
    | 'review'
    | 'complaint'
    | 'category';
  targetId: string;
  details: string;
  createdAt: string;
}
