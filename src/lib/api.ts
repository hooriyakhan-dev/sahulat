import type {
  AdminOverviewData,
  ApprovalStatus,
  BookingRecord,
  BookingStatus,
  ComplaintCategory,
  ComplaintRecord,
  ComplaintStatus,
  ConciergeResponse,
  EducationClassMode,
  NotificationItem,
  PaymentMethod,
  PublicProvider,
  PublicUser,
  ReviewRecord,
  ServiceCategory,
  ServiceItem,
  ServicePassportRecord,
  UrgencyLevel,
  UserRole,
  WalletTransaction,
} from '../types/sahulat';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getHealth: () =>
    request<{ ok: boolean; storage: string; storageError?: string; realtime: string }>('/health'),

  getPublicConfig: () => request<{ whatsappNumber: string }>('/config/public'),

  getBootstrapStatus: () =>
    request<{ needsAdminSetup: boolean; envPasscodeActive: boolean }>('/auth/bootstrap-status'),

  requestDemoOtp: (payload: { email: string; purpose: 'login' | 'register' }) =>
    request<{
      challengeId: string;
      demoCode: string;
      expiresAt: string;
      isDemo: true;
      notice: string;
    }>('/auth/demo-otp/request', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyDemoOtp: (payload: { challengeId: string; code: string }) =>
    request<{ ok: boolean; verified: boolean; isDemo: true; notice: string }>(
      '/auth/demo-otp/verify',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  setupAdmin: (payload: { name: string; email: string; password: string; city?: string }) =>
    request<{ token: string; user: PublicUser }>('/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  registerAdmin: (payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    city?: string;
    adminPasscode?: string;
    otpChallengeId?: string;
    demoOtp?: string;
  }) =>
    request<{ token: string; user: PublicUser }>('/auth/admin/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: 'customer' | 'provider';
    city: string;
    specialty?: string;
    subjects?: string[];
    classModes?: EducationClassMode[];
    cnic?: string;
    otpChallengeId?: string;
    demoOtp?: string;
  }) =>
    request<{ token: string; user: PublicUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: {
    email: string;
    password: string;
    expectedRole?: UserRole;
    otpChallengeId?: string;
    demoOtp?: string;
  }) =>
    request<{ token: string; user: PublicUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminLogin: (payload: {
    email: string;
    password: string;
    otpChallengeId?: string;
    demoOtp?: string;
  }) =>
    request<{ token: string; user: PublicUser }>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: (token: string) => request<{ user: PublicUser }>('/auth/me', {}, token),

  updateProfile: (
    token: string,
    payload: { name: string; phone: string; city: string; address: string; emergencyContact?: string }
  ) =>
    request<{ user: PublicUser }>(
      '/profile',
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),

  addSavedAddress: (
    token: string,
    payload: { label: string; city: string; address: string }
  ) =>
    request<{ user: PublicUser }>(
      '/profile/addresses',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  removeSavedAddress: (token: string, id: string) =>
    request<{ user: PublicUser }>(
      `/profile/addresses/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  validateVoucher: (
    token: string,
    payload: {
      serviceId: string;
      urgency: UrgencyLevel;
      scopeUnits?: number;
      addons?: string[];
      code: string;
    }
  ) =>
    request<{
      code?: string;
      discountAmount: number;
      finalPrice: number;
      breakdown?: {
        scopeUnits: number;
        scopeCost: number;
        addonsCost: number;
        urgencySurcharge: number;
        subtotal: number;
        discountAmount: number;
        totalPrice: number;
      };
    }>('/vouchers/validate', { method: 'POST', body: JSON.stringify(payload) }, token),

  changePassword: (token: string, payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>(
      '/auth/change-password',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  listServices: () => request<{ services: ServiceItem[] }>('/services'),

  listServiceReviews: (serviceId: string) =>
    request<{ reviews: ReviewRecord[] }>(`/services/${encodeURIComponent(serviceId)}/reviews`),

  listPublicProviders: () => request<{ providers: PublicProvider[] }>('/providers/public'),

  createService: (
    token: string,
    payload: {
      title: string;
      category: ServiceCategory;
      basePrice: number;
      durationMins: number;
      summary: string;
      includedSteps?: string[];
    }
  ) =>
    request<{ service: ServiceItem }>(
      '/services',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  updateService: (
    token: string,
    id: string,
    payload: {
      title?: string;
      category?: ServiceCategory;
      basePrice?: number;
      durationMins?: number;
      summary?: string;
      includedSteps?: string[];
      active?: boolean;
      featured?: boolean;
    }
  ) =>
    request<{ service: ServiceItem }>(
      `/services/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),

  deleteService: (token: string, id: string) =>
    request<{ ok: boolean; id: string }>(
      `/services/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  getWallet: (token: string) =>
    request<{ balance: number; transactions: WalletTransaction[] }>('/wallet', {}, token),

  topupWallet: (token: string, payload: { amount: number; method: string }) =>
    request<{ balance: number; transactions: WalletTransaction[] }>(
      '/wallet/topup',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  getNotifications: (token: string) =>
    request<{ notifications: NotificationItem[] }>('/notifications', {}, token),

  markNotificationsRead: (token: string) =>
    request<{ ok: boolean }>('/notifications/read', { method: 'POST' }, token),

  setProviderAvailability: (token: string, available: boolean) =>
    request<{ user: PublicUser }>(
      '/provider/availability',
      { method: 'PATCH', body: JSON.stringify({ available }) },
      token
    ),

  resubmitProviderDocs: (token: string, cnic?: string) =>
    request<{ user: PublicUser }>(
      '/provider/submit-docs',
      { method: 'POST', body: JSON.stringify({ cnic }) },
      token
    ),

  listBookings: (token: string) =>
    request<{ bookings: BookingRecord[]; pendingApproval?: boolean }>('/bookings', {}, token),

  trackBooking: (refCode: string) =>
    request<{
      tracking: {
        referenceCode: string;
        serviceTitle: string;
        serviceCategory: ServiceCategory;
        city: string;
        urgency: UrgencyLevel;
        isEmergency?: boolean;
        status: BookingStatus;
        scheduledDate: string;
        scheduledSlot: string;
        rescheduledAt?: string;
        updatedAt: string;
        providerAssigned: boolean;
        providerFirstName?: string;
      };
    }>(`/bookings/track/${encodeURIComponent(refCode)}`),

  createBooking: (
    token: string,
    payload: {
      serviceId: string;
      urgency: UrgencyLevel;
      isEmergency?: boolean;
      scopeUnits?: number;
      addons?: string[];
      classMode?: EducationClassMode;
      subjectFocus?: string;
      schedulePreference?: string;
      gradeOrLevel?: string;
      payMethod: PaymentMethod;
      scheduledDate: string;
      scheduledSlot: string;
      address: string;
      city: string;
      notes: string;
      voucherCode?: string;
    }
  ) =>
    request<{ booking: BookingRecord; walletBalance?: number }>(
      '/bookings',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  rescheduleBooking: (
    token: string,
    id: string,
    payload: { scheduledDate: string; scheduledSlot: string; reason?: string }
  ) =>
    request<{ booking: BookingRecord }>(
      `/bookings/${encodeURIComponent(id)}/reschedule`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),

  claimBooking: (token: string, id: string) =>
    request<{ booking: BookingRecord }>(
      `/bookings/${encodeURIComponent(id)}/claim`,
      { method: 'POST' },
      token
    ),

  updateBookingStatus: (
    token: string,
    id: string,
    payload: {
      status?: BookingStatus;
      verificationPin?: string;
      completionNotes?: string;
      checklistCompleted?: string[];
      beforePhotoUrl?: string;
      afterPhotoUrl?: string;
      providerId?: string;
    }
  ) =>
    request<{ booking: BookingRecord; walletBalance?: number }>(
      `/bookings/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),

  reviewBooking: (token: string, id: string, payload: { rating: number; comment: string }) =>
    request<{ booking: BookingRecord; review?: ReviewRecord }>(
      `/bookings/${encodeURIComponent(id)}/review`,
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  listPassportRecords: (token: string) =>
    request<{ records: ServicePassportRecord[] }>('/passport', {}, token),

  updatePassportPhotos: (
    token: string,
    passportId: string,
    payload: { beforePhotoUrl?: string; afterPhotoUrl?: string }
  ) =>
    request<{ record: ServicePassportRecord }>(
      `/passport/${encodeURIComponent(passportId)}/photos`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),

  getAdminOverview: (token: string) => request<AdminOverviewData>('/admin/overview', {}, token),

  updateProviderApproval: (
    token: string,
    providerId: string,
    approvalStatus: ApprovalStatus,
    extra?: { specialty?: string; city?: string }
  ) =>
    request<{ provider: PublicUser }>(
      `/admin/providers/${encodeURIComponent(providerId)}`,
      { method: 'PATCH', body: JSON.stringify({ approvalStatus, ...extra }) },
      token
    ),

  toggleUserBlock: (token: string, userId: string) =>
    request<{ user: PublicUser }>(
      `/admin/users/${encodeURIComponent(userId)}/block`,
      { method: 'PATCH' },
      token
    ),

  adjustUserWallet: (token: string, userId: string, payload: { amount: number; reason: string }) =>
    request<{ user: PublicUser; transaction: WalletTransaction }>(
      `/admin/users/${encodeURIComponent(userId)}/wallet`,
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  refundBooking: (token: string, bookingId: string, creditWallet = true) =>
    request<{ booking: BookingRecord; refunded: boolean }>(
      `/admin/bookings/${encodeURIComponent(bookingId)}/refund`,
      { method: 'POST', body: JSON.stringify({ creditWallet }) },
      token
    ),

  sendAdminBroadcast: (
    token: string,
    payload: { audience: 'all' | 'customer' | 'provider'; message: string }
  ) =>
    request<{ ok: boolean; sentTo: string[] }>(
      '/admin/broadcast',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  listComplaints: (token: string) =>
    request<{ complaints: ComplaintRecord[] }>('/complaints', {}, token),

  createComplaint: (
    token: string,
    payload: {
      category: ComplaintCategory;
      subject: string;
      description: string;
      bookingId?: string;
    }
  ) =>
    request<{ complaint: ComplaintRecord }>(
      '/complaints',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  updateAdminComplaint: (
    token: string,
    id: string,
    payload: { status: ComplaintStatus; adminResolution?: string }
  ) =>
    request<{ complaint: ComplaintRecord }>(
      `/admin/complaints/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),

  deleteAdminReview: (token: string, id: string) =>
    request<{ ok: boolean; id: string }>(
      `/admin/reviews/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  listProviderReviews: (token: string) =>
    request<{ reviews: ReviewRecord[] }>('/provider/reviews', {}, token),

  askConcierge: (message: string, history: Array<{ role: 'user' | 'assistant'; text: string }>) =>
    request<ConciergeResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    }),
};
