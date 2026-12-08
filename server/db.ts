import fs from 'fs';
import path from 'path';
import mongoose, { type Model, Schema } from 'mongoose';
import type {
  AuditLogEntry,
  BookingRecord,
  ComplaintRecord,
  DemoOtpChallenge,
  NotificationItem,
  ReviewRecord,
  ServiceItem,
  ServicePassportRecord,
  UserRecord,
  WalletTransaction,
} from './types';

interface LocalStoreShape {
  users: UserRecord[];
  services: ServiceItem[];
  bookings: BookingRecord[];
  reviews: ReviewRecord[];
  complaints: ComplaintRecord[];
  passports: ServicePassportRecord[];
  otpChallenges: DemoOtpChallenge[];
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
    imageUrl: '/assets/aistudio/image_3d8afc01.png',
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
      'Licensed RN or physician visit for blood pressure profiling, post-operative wound dressing, IV/IM administration, and vitals log.',
    includedSteps: [
      'Digital vitals & blood pressure check',
      'Sterile dressing or prescribed infusion care',
      'Written care summary for your physician',
    ],
    imageUrl: '/assets/aistudio/image_6d4e0aff.png',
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
      'Certified engineer inspection for circuit breakers, wall outlets, UPS/solar hybrid load balancing, and split-inverter AC tune-ups.',
    includedSteps: [
      'Thermal load & voltage stability testing',
      'Breaker panel, switch & earthing audit',
      'Filter & condenser coil performance tune-up',
    ],
    imageUrl: '/assets/aistudio/image_d31ca918.png',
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
      'Food-safe degreasing of kitchen & marble surfaces',
      'HEPA allergen extraction on upholstery',
    ],
    imageUrl: '/assets/aistudio/image_9fe281c5.png',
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
      'Biometric smart door lock installation, architectural hinge realignment, wood sanding & refinishing, and custom cabinetry repair.',
    includedSteps: [
      'Precision mortise alignment & wood joinery',
      'Soft-close cabinet hardware adjustment',
      'Dust-contained finish cleanup',
    ],
    imageUrl: '/assets/aistudio/image_f5a58bbf.png',
    rating: 4.8,
    reviewCount: 134,
    active: true,
    featured: false,
  },
  {
    id: 'svc_wall_painting',
    title: 'Interior Wall Painting & Accent Finishing',
    category: 'Home Care',
    basePrice: 3500,
    durationMins: 180,
    summary:
      'Low-VOC matte & silk emulsion painting, damp-wall primer sealing, accent walls, and dust-free furniture masking.',
    includedSteps: [
      'Surface sanding & damp-seal primer prep',
      'Even dual-coat roller & trim precision finish',
      'Floor drop-cloth & site cleanup',
    ],
    imageUrl: '/assets/aistudio/image_8aa18152.png',
    rating: 4.9,
    reviewCount: 118,
    active: true,
    featured: true,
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
    imageUrl: '/assets/aistudio/image_6b3df58c.png',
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
    imageUrl: '/assets/aistudio/image_2be8345f.png',
    rating: 4.9,
    reviewCount: 129,
    active: true,
    featured: false,
  },
  {
    id: 'svc_salon_aesthetic',
    title: 'At-Home Clinical Facial & Aesthetic Care',
    category: 'Clinical Health',
    basePrice: 3900,
    durationMins: 75,
    summary:
      'Dermatologist-aligned hydration facial, sterile glow ritual, and soothing home spa visit by female certified aestheticians.',
    includedSteps: [
      'Sterile single-use applicator & serum prep',
      'Gentle barrier cleanse & soothing mask',
      'Post-care SPF & hydration guide',
    ],
    imageUrl: '/assets/aistudio/image_8bc86937.png',
    rating: 4.9,
    reviewCount: 147,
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
    imageUrl: '/assets/aistudio/image_6d4e0aff.png',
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
    imageUrl: '/assets/aistudio/image_2be8345f.png',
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
    imageUrl: '/assets/aistudio/image_9fe281c5.png',
    rating: 4.8,
    reviewCount: 154,
    active: true,
    featured: false,
  },
  {
    id: 'svc_geyser_ro_tune',
    title: 'Gas & Instant Geyser + RO Filter Overhaul',
    category: 'Home Care',
    basePrice: 1950,
    durationMins: 55,
    summary:
      'Full thermostat descaling, pilot ignition tuning, and 5-stage RO sediment & carbon cartridge swap for clean hot and drinking water.',
    includedSteps: [
      'Burner & safety thermocouple calibration',
      'RO TDS mineral balance & membrane check',
      'Pressure relief valve leak test',
    ],
    imageUrl: '/assets/aistudio/image_3d8afc01.png',
    rating: 4.9,
    reviewCount: 138,
    active: true,
    featured: false,
  },
  {
    id: 'svc_solar_ups_hybrid',
    title: 'Solar Hybrid Inverter, UPS & Earthing Care',
    category: 'Home Care',
    basePrice: 2800,
    durationMins: 80,
    summary:
      'Clean wiring audit, solar panel string testing, lithium/tubular UPS battery gravity check, and surge arrester balancing.',
    includedSteps: [
      'MPPT & inverter efficiency load check',
      'DC/AC breaker torque & earthing ohms test',
      'Battery terminal anti-corrosion coat',
    ],
    imageUrl: '/assets/aistudio/image_d31ca918.png',
    rating: 4.9,
    reviewCount: 121,
    active: true,
    featured: false,
  },
  {
    id: 'svc_doctor_home_visit',
    title: 'PMDC Doctor Home Consultation & Vitals',
    category: 'Clinical Health',
    basePrice: 3500,
    durationMins: 45,
    summary:
      'Senior family physician home visit for respiratory checks, fever/infection management, ECG screening, and digital prescription.',
    includedSteps: [
      'Full cardiopulmonary & vitals assessment',
      'Digital prescription & medication plan',
      '48-hour follow-up guidance',
    ],
    imageUrl: '/assets/aistudio/image_6d4e0aff.png',
    rating: 5.0,
    reviewCount: 214,
    active: true,
    featured: true,
  },
  {
    id: 'svc_bridal_salon_studio',
    title: 'At-Home Bridal, Party Makeup & Hair Studio',
    category: 'Clinical Health',
    basePrice: 4800,
    durationMins: 110,
    summary:
      'Senior female beautician and makeup artist bringing sanitized brush kits, keratin blowouts, and occasion glow styling to your home.',
    includedSteps: [
      'Skin barrier prep & sterile brush kit',
      'Customized HD makeup or keratin styling',
      'Setting mist & home touch-up notes',
    ],
    imageUrl: '/assets/aistudio/image_8bc86937.png',
    rating: 4.9,
    reviewCount: 168,
    active: true,
    featured: true,
  },
  {
    id: 'svc_sofa_carpet_steam',
    title: 'Sofa, Carpet & Overhead Tank Deep Steam',
    category: 'Sanitization',
    basePrice: 3200,
    durationMins: 105,
    summary:
      'Dual-action injection-extraction upholstery shampooing paired with safe water-tank bio-scrubbing and UV rinse.',
    includedSteps: [
      '160°C stain & allergen fiber extraction',
      'Food-grade sanitizer rinse',
      'Rapid air-dry fabric protection',
    ],
    imageUrl: '/assets/aistudio/image_9fe281c5.png',
    rating: 4.9,
    reviewCount: 141,
    active: true,
    featured: false,
  },
  {
    id: 'svc_edu_home_tutor',
    title: 'Home Tutors: Mathematics, Science & English',
    category: 'Education & Tuition',
    basePrice: 2200,
    durationMins: 90,
    summary:
      'CNIC-verified male and female home tutors for Matric, FSc, O-Levels, A-Levels, and primary school subjects at home or online.',
    includedSteps: [
      'Diagnostic concept check & study roadmap',
      'Past-paper drills for Math, Science & English',
      'Weekly parent progress check-in',
    ],
    rating: 4.9,
    reviewCount: 235,
    active: true,
    featured: true,
  },
  {
    id: 'svc_edu_online_tuition',
    title: 'Live Online Tuition: O/A-Levels & School Subjects',
    category: 'Education & Tuition',
    basePrice: 1800,
    durationMins: 75,
    summary:
      'One-on-one interactive stylus whiteboard tuition via Zoom or Google Meet with flexible evening and weekend schedules.',
    includedSteps: [
      'Interactive tablet whiteboard & recorded notes',
      'Targeted Physics, Chemistry, Math & English drills',
      'Monthly parent assessment report',
    ],
    rating: 4.9,
    reviewCount: 184,
    active: true,
    featured: true,
  },
  {
    id: 'svc_edu_quran_teaching',
    title: 'Quran Teaching: Nazra, Tajweed & Makharij',
    category: 'Education & Tuition',
    basePrice: 1600,
    durationMins: 60,
    summary:
      'Certified Qari and Qariah teachers guiding Noorani Qaida, proper Makharij articulation, and fluent Nazra Quran at home or online.',
    includedSteps: [
      'Tajweed & Makharij pronunciation correction',
      'Structured Noorani Qaida or Para progression',
      'Daily Masnoon Duas & Salah revision',
    ],
    rating: 5.0,
    reviewCount: 312,
    active: true,
    featured: true,
  },
  {
    id: 'svc_edu_madrasa_hifz',
    title: 'Madrasa Education & Structured Hifz-ul-Quran',
    category: 'Education & Tuition',
    basePrice: 2000,
    durationMins: 75,
    summary:
      'Dedicated Hafiz & Alima mentors for structured Hifz memorization, Sabak-Para-Manzil revision, and Madrasa foundational curriculum.',
    includedSteps: [
      'Daily Sabak, Sabqi & Manzil retention log',
      'Memorization pacing tailored to student age',
      'Islamic etiquette & Madrasa curriculum coaching',
    ],
    rating: 5.0,
    reviewCount: 196,
    active: true,
    featured: false,
  },
  {
    id: 'svc_edu_islamic_studies',
    title: 'Islamic Studies, Seerah & Arabic Basics',
    category: 'Education & Tuition',
    basePrice: 1700,
    durationMins: 60,
    summary:
      'Respectful scholarship in Seerah-un-Nabi, Fiqh fundamentals, Hadith stories, and foundational Arabic reading (Online or Physical).',
    includedSteps: [
      'Age-tailored Seerah & Islamiat exam support',
      'Arabic vocabulary & short Surah meanings',
      'Weekly character & Adab milestones',
    ],
    rating: 4.9,
    reviewCount: 148,
    active: true,
    featured: false,
  },
  {
    id: 'svc_edu_school_foundation',
    title: 'Physical Home Tuition: School Homework & Exam Prep',
    category: 'Education & Tuition',
    basePrice: 1900,
    durationMins: 75,
    summary:
      'In-person neighborhood tutors for Grade 1–10 daily homework supervision, Urdu/English reading, Science concepts, and weekly mock tests.',
    includedSteps: [
      'Verified neighborhood tutor home visit',
      'Daily school diary & assignment completion',
      'Bi-weekly Science & English test review',
    ],
    rating: 4.9,
    reviewCount: 162,
    active: true,
    featured: false,
  },
];

const DEFAULT_ROSTER_PROVIDERS: Array<{
  id: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  city: string;
  subjects?: string[];
  classModes?: Array<'online' | 'physical'>;
}> = [
  {
    id: 'pro_roster_gp',
    name: 'Dr. Ayesha Siddiqui',
    email: 'dr.ayesha.roster@sahulat.local',
    phone: '+92-300-1100101',
    specialty: 'PMDC Doctor & GP Consult',
    city: 'Karachi',
  },
  {
    id: 'pro_roster_rn',
    name: 'Nurse Fatima Noor',
    email: 'rn.fatima.roster@sahulat.local',
    phone: '+92-300-1100102',
    specialty: 'Clinical Nursing & Vitals (RN)',
    city: 'Lahore',
  },
  {
    id: 'pro_roster_lab',
    name: 'Zara Khalid',
    email: 'lab.zara.roster@sahulat.local',
    phone: '+92-300-1100103',
    specialty: 'Lab Phlebotomy & Diagnostics',
    city: 'Islamabad',
  },
  {
    id: 'pro_roster_physio',
    name: 'Dr. Hamza Tariq (DPT)',
    email: 'physio.hamza.roster@sahulat.local',
    phone: '+92-300-1100104',
    specialty: 'Physiotherapy & Elder Care',
    city: 'Karachi',
  },
  {
    id: 'pro_roster_facial',
    name: 'Hina Mansoor',
    email: 'beauty.hina.roster@sahulat.local',
    phone: '+92-300-1100105',
    specialty: 'Beautician & Clinical Facial',
    city: 'Lahore',
  },
  {
    id: 'pro_roster_bridal',
    name: 'Sana Javed',
    email: 'bridal.sana.roster@sahulat.local',
    phone: '+92-300-1100106',
    specialty: 'Bridal Makeup & Hair Aesthetician',
    city: 'Karachi',
  },
  {
    id: 'pro_roster_plumb',
    name: 'Ustad Usman Ali',
    email: 'plumb.usman.roster@sahulat.local',
    phone: '+92-300-1100107',
    specialty: 'Master Plumber & Leak Tech',
    city: 'Karachi',
  },
  {
    id: 'pro_roster_geyser',
    name: 'Tariq Mahmood',
    email: 'geyser.tariq.roster@sahulat.local',
    phone: '+92-300-1100108',
    specialty: 'Geyser & RO Filtration Specialist',
    city: 'Islamabad',
  },
  {
    id: 'pro_roster_elec',
    name: 'Bilal Ahmed',
    email: 'elec.bilal.roster@sahulat.local',
    phone: '+92-300-1100109',
    specialty: 'Master Electrician & HVAC',
    city: 'Lahore',
  },
  {
    id: 'pro_roster_solar',
    name: 'Komal Raza',
    email: 'solar.komal.roster@sahulat.local',
    phone: '+92-300-1100110',
    specialty: 'Solar Hybrid & UPS Engineer',
    city: 'Islamabad',
  },
  {
    id: 'pro_roster_clean',
    name: 'Nasir Hussain',
    email: 'clean.nasir.roster@sahulat.local',
    phone: '+92-300-1100111',
    specialty: '160°C Steam & Sofa Sanitization',
    city: 'Karachi',
  },
  {
    id: 'pro_roster_carp',
    name: 'Waqas Saleem',
    email: 'carp.waqas.roster@sahulat.local',
    phone: '+92-300-1100112',
    specialty: 'Carpentry, Smart Locks & Paint',
    city: 'Lahore',
  },
  {
    id: 'pro_roster_qari',
    name: 'Qari Muhammad Bilal',
    email: 'qari.bilal.roster@sahulat.local',
    phone: '+92-300-1100113',
    specialty: 'Quran Teaching, Tajweed & Madrasa Hifz',
    city: 'Karachi',
    subjects: ['Quran Nazra', 'Tajweed & Makharij', 'Hifz-ul-Quran', 'Madrasa Adab'],
    classModes: ['online', 'physical'],
  },
  {
    id: 'pro_roster_alima',
    name: 'Ustadha Fatima Zahra',
    email: 'alima.fatima.roster@sahulat.local',
    phone: '+92-300-1100114',
    specialty: 'Female Quran, Madrasa & Islamic Studies Tutor',
    city: 'Lahore',
    subjects: ['Quran Tajweed', 'Islamic Studies', 'Seerah & Fiqh', 'Arabic Basics'],
    classModes: ['online', 'physical'],
  },
  {
    id: 'pro_roster_math_tutor',
    name: 'Prof. Salman Haider',
    email: 'tutor.salman.roster@sahulat.local',
    phone: '+92-300-1100115',
    specialty: 'Home Tutor: Mathematics, Physics & O/A-Levels',
    city: 'Islamabad',
    subjects: ['Mathematics', 'Physics', 'Additional Math', 'Matric Science'],
    classModes: ['physical', 'online'],
  },
  {
    id: 'pro_roster_online_stem',
    name: 'Ms. Sana Tariq',
    email: 'online.sana.roster@sahulat.local',
    phone: '+92-300-1100116',
    specialty: 'Online Tuition: Chemistry, Biology & School Subjects',
    city: 'Karachi',
    subjects: ['Online Tuition', 'Chemistry', 'Biology', 'School Science'],
    classModes: ['online'],
  },
  {
    id: 'pro_roster_english',
    name: 'Mrs. Nida Kamran',
    email: 'tutor.nida.roster@sahulat.local',
    phone: '+92-300-1100117',
    specialty: 'Home Tutor: English, Writing & Foundation School',
    city: 'Lahore',
    subjects: ['English', 'Essay & Grammar', 'Primary Subjects', 'Homework Prep'],
    classModes: ['online', 'physical'],
  },
  {
    id: 'pro_roster_madrasa',
    name: 'Hafiz Abdul Rehman',
    email: 'madrasa.rehman.roster@sahulat.local',
    phone: '+92-300-1100118',
    specialty: 'Madrasa Education, Nazra Quran & Islamic Studies',
    city: 'Islamabad',
    subjects: ['Madrasa Education', 'Nazra Quran', 'Hifz Revision', 'Namaz & Duas'],
    classModes: ['physical', 'online'],
  },
];

// ---- Mongoose Schemas (Compatible with existing collections & documents) ----
const UserSchema = new Schema<UserRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    phone: { type: String, default: '' },
    role: { type: String, enum: ['customer', 'provider', 'admin'], required: true, index: true },
    approvalStatus: { type: String, enum: ['approved', 'pending', 'suspended'], default: 'approved' },
    specialty: String,
    city: String,
    address: String,
    emergencyContact: String,
    savedAddresses: { type: [Schema.Types.Mixed], default: [] },
    cnic: String,
    walletBalance: { type: Number, default: 0 },
    available: { type: Boolean, default: true },
    docsSubmitted: Boolean,
    subjects: { type: [String], default: [] },
    classModes: { type: [String], default: [] },
    passwordHash: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { collection: 'users', strict: false, versionKey: false }
);

const ServiceSchema = new Schema<ServiceItem>(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['Home Care', 'Clinical Health', 'Sanitization', 'Education & Tuition'],
      required: true,
    },
    basePrice: { type: Number, required: true },
    durationMins: { type: Number, required: true },
    summary: { type: String, required: true },
    includedSteps: { type: [String], default: [] },
    imageUrl: String,
    rating: { type: Number, default: 5 },
    reviewCount: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
  },
  { collection: 'services', strict: false, versionKey: false }
);

const BookingSchema = new Schema<BookingRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    referenceCode: { type: String, required: true, index: true },
    serviceId: { type: String, required: true, index: true },
    serviceTitle: { type: String, required: true },
    serviceCategory: { type: String, required: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    providerId: { type: String, index: true },
    providerName: String,
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'en_route', 'in_progress', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    urgency: { type: String, enum: ['standard', 'priority', 'emergency'], default: 'standard' },
    isEmergency: { type: Boolean, default: false },
    scopeUnits: { type: Number, default: 1 },
    addons: { type: [String], default: [] },
    classMode: { type: String, enum: ['online', 'physical'] },
    subjectFocus: String,
    schedulePreference: String,
    gradeOrLevel: String,
    payMethod: { type: String, enum: ['wallet', 'jazzcash', 'easypaisa', 'cash'], required: true },
    scheduledDate: { type: String, required: true },
    scheduledSlot: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    notes: { type: String, default: '' },
    totalPrice: { type: Number, required: true },
    voucherCode: String,
    discountAmount: Number,
    verificationPin: { type: String, required: true },
    completionNotes: String,
    checklistCompleted: { type: [String], default: [] },
    beforePhotoUrl: String,
    afterPhotoUrl: String,
    rescheduledAt: String,
    rescheduleCount: { type: Number, default: 0 },
    rescheduleReason: String,
    rating: Number,
    reviewComment: String,
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { collection: 'bookings', strict: false, versionKey: false }
);

const ReviewSchema = new Schema<ReviewRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    bookingId: { type: String, required: true, unique: true, index: true },
    serviceId: { type: String, required: true, index: true },
    serviceTitle: { type: String, required: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    providerId: String,
    providerName: String,
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' },
    createdAt: { type: String, required: true },
  },
  { collection: 'reviews', strict: false, versionKey: false }
);

const ComplaintSchema = new Schema<ComplaintRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    referenceCode: { type: String, required: true, index: true },
    bookingId: String,
    bookingRef: String,
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    providerId: String,
    providerName: String,
    subject: { type: String, required: true },
    category: { type: String, default: 'other' },
    description: { type: String, required: true },
    status: {
      type: String,
      enum: ['open', 'investigating', 'resolved', 'dismissed'],
      default: 'open',
      index: true,
    },
    adminResolution: String,
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { collection: 'complaints', strict: false, versionKey: false }
);

const ServicePassportSchema = new Schema<ServicePassportRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    bookingId: { type: String, required: true, unique: true, index: true },
    referenceCode: { type: String, required: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    providerId: String,
    providerName: String,
    serviceId: { type: String, required: true },
    serviceTitle: { type: String, required: true },
    serviceCategory: { type: String, required: true },
    bookingDate: { type: String, required: true },
    completedAt: { type: String, required: true },
    finalPrice: { type: Number, required: true },
    workSummary: { type: String, required: true },
    checklistCompleted: { type: [String], default: [] },
    beforePhotoUrl: String,
    afterPhotoUrl: String,
    isEmergency: { type: Boolean, default: false },
    maintenanceReminder: { type: Schema.Types.Mixed, default: null },
    createdAt: { type: String, required: true },
  },
  { collection: 'service_passports', strict: false, versionKey: false }
);

const OtpChallengeSchema = new Schema<DemoOtpChallenge>(
  {
    id: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, index: true },
    purpose: { type: String, enum: ['login', 'register'], required: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: String, required: true },
    verified: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
  },
  { collection: 'otp_challenges', strict: false, versionKey: false }
);

const WalletTransactionSchema = new Schema<WalletTransaction>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    amount: { type: Number, required: true },
    method: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { collection: 'wallet_transactions', strict: false, versionKey: false }
);

const NotificationSchema = new Schema<NotificationItem>(
  {
    id: { type: String, required: true, unique: true, index: true },
    targetRole: { type: String, enum: ['customer', 'provider', 'admin'], required: true, index: true },
    targetUserId: { type: String, index: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
  },
  { collection: 'notifications', strict: false, versionKey: false }
);

const AuditLogSchema = new Schema<AuditLogEntry>(
  {
    id: { type: String, required: true, unique: true, index: true },
    actorId: { type: String, required: true },
    actorName: { type: String, required: true },
    actorRole: { type: String, enum: ['customer', 'provider', 'admin'], required: true },
    action: { type: String, required: true },
    targetType: { type: String, required: true },
    targetId: { type: String, required: true },
    details: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { collection: 'audit_logs', strict: false, versionKey: false }
);

function getModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}

const UserModel = getModel<UserRecord>('SahulatUser', UserSchema);
const ServiceModel = getModel<ServiceItem>('SahulatService', ServiceSchema);
const BookingModel = getModel<BookingRecord>('SahulatBooking', BookingSchema);
const ReviewModel = getModel<ReviewRecord>('SahulatReview', ReviewSchema);
const ComplaintModel = getModel<ComplaintRecord>('SahulatComplaint', ComplaintSchema);
const ServicePassportModel = getModel<ServicePassportRecord>('SahulatServicePassport', ServicePassportSchema);
const OtpChallengeModel = getModel<DemoOtpChallenge>('SahulatOtpChallenge', OtpChallengeSchema);
const WalletTxModel = getModel<WalletTransaction>('SahulatWalletTx', WalletTransactionSchema);
const NotificationModel = getModel<NotificationItem>('SahulatNotification', NotificationSchema);
const AuditLogModel = getModel<AuditLogEntry>('SahulatAuditLog', AuditLogSchema);

function stripMongoDoc<T>(doc: unknown): T {
  if (!doc || typeof doc !== 'object') return doc as T;
  const copy = { ...(doc as Record<string, unknown>) };
  delete copy._id;
  delete copy.__v;
  return copy as T;
}

function resolveLocalDbPath(): string {
  if (process.env.VERCEL === '1') {
    return '/tmp/sahulat-db.json';
  }
  return path.resolve(process.cwd(), 'data', 'sahulat-db.json');
}

function normalizeUser(user: UserRecord): UserRecord {
  return {
    ...user,
    walletBalance:
      typeof user.walletBalance === 'number' && Number.isFinite(user.walletBalance)
        ? user.walletBalance
        : 0,
    available: user.available !== undefined ? user.available : true,
  };
}

declare global {
  // eslint-disable-next-line no-var
  var __sahulatMongoosePromise: Promise<typeof mongoose> | undefined;
}

class SahulatRepository {
  private useMongoose = false;
  private storageMode: 'mongodb' | 'local-store' = 'local-store';
  private connectionError: string | null = null;
  private localData: LocalStoreShape = {
    users: [],
    services: [...DEFAULT_SERVICES],
    bookings: [],
    reviews: [],
    complaints: [],
    passports: [],
    otpChallenges: [],
    auditLogs: [],
    walletTransactions: [],
    notifications: [],
  };
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.initialized && (!this.useMongoose || mongoose.connection.readyState === 1)) {
      return;
    }
    if (this.initPromise) return this.initPromise;
    this.initPromise = this._doInit().finally(() => {
      this.initPromise = null;
    });
    return this.initPromise;
  }

  private async _doInit(): Promise<void> {
    const mongoUri = process.env.MONGO_URI?.trim();
    if (mongoUri && (mongoUri.startsWith('mongodb://') || mongoUri.startsWith('mongodb+srv://'))) {
      try {
        if (mongoose.connection.readyState !== 1) {
          if (!globalThis.__sahulatMongoosePromise) {
            globalThis.__sahulatMongoosePromise = mongoose.connect(mongoUri, {
              serverSelectionTimeoutMS: 5000,
              connectTimeoutMS: 5000,
            });
          }
          await globalThis.__sahulatMongoosePromise;
        }
        if (mongoose.connection.db) {
          await mongoose.connection.db.command({ ping: 1 });
        }
        this.useMongoose = true;
        this.storageMode = 'mongodb';
        this.connectionError = null;
        await this.ensureMongoSeed();
        this.initialized = true;
        return;
      } catch (err) {
        globalThis.__sahulatMongoosePromise = undefined;
        const rawMsg = (err as Error).message || 'Unable to connect';
        const isAuthFailure = /bad auth|authentication failed/i.test(rawMsg);
        this.connectionError = isAuthFailure
          ? 'MongoDB Atlas authentication failed. Verify the Database Access username/password in MONGO_URI (URL-encode special characters like @ or #) and allow 0.0.0.0/0 in Atlas Network Access.'
          : rawMsg;
        console.info(`[Sahulat DB] Using local store fallback (${isAuthFailure ? 'awaiting valid Atlas credentials' : 'Atlas offline'}).`);
      }
    }

    this.useMongoose = false;
    this.storageMode = 'local-store';
    this.loadLocalStore();
    this.initialized = true;
  }

  getStorageMode(): 'mongodb' | 'local-store' {
    return this.storageMode;
  }

  getConnectionError(): string | null {
    return this.connectionError;
  }

  private buildSeedProviderRecord(item: (typeof DEFAULT_ROSTER_PROVIDERS)[number]): UserRecord {
    return normalizeUser({
      id: item.id,
      name: item.name,
      email: item.email,
      phone: item.phone,
      role: 'provider',
      approvalStatus: 'approved',
      specialty: item.specialty,
      city: item.city,
      subjects: item.subjects,
      classModes: item.classModes,
      walletBalance: 0,
      available: true,
      docsSubmitted: true,
      cnic: '42101-9988776-1',
      passwordHash: '!roster_profile_locked!',
      createdAt: '2026-01-15T09:00:00.000Z',
    });
  }

  private async ensureMongoSeed(): Promise<void> {
    for (const def of DEFAULT_SERVICES) {
      const exists = await ServiceModel.findOne({ id: def.id }).lean();
      if (!exists) {
        await ServiceModel.create({ ...def });
      } else if (
        def.imageUrl &&
        (!exists.imageUrl || exists.imageUrl.startsWith('/src/assets/images/'))
      ) {
        await ServiceModel.updateOne({ id: def.id }, { $set: { imageUrl: def.imageUrl } });
      }
    }
    for (const pro of DEFAULT_ROSTER_PROVIDERS) {
      const exists = await UserModel.findOne({ id: pro.id }).lean();
      if (!exists) {
        await UserModel.create(this.buildSeedProviderRecord(pro));
      } else if (pro.subjects && (!exists.subjects || exists.subjects.length === 0)) {
        await UserModel.updateOne(
          { id: pro.id },
          { $set: { subjects: pro.subjects, classModes: pro.classModes || ['online', 'physical'] } }
        );
      }
    }
  }

  private loadLocalStore(): void {
    const filePath = resolveLocalDbPath();
    try {
      let existingUsers: UserRecord[] = [];
      let existingServices: ServiceItem[] = [];
      let parsed: Partial<LocalStoreShape> = {};

      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        parsed = JSON.parse(raw) as Partial<LocalStoreShape>;
        existingUsers = Array.isArray(parsed.users) ? parsed.users.map(normalizeUser) : [];
        existingServices = Array.isArray(parsed.services) ? parsed.services : [];
      }

      const svcById = new Map(existingServices.map((s) => [s.id, s]));
      for (const def of DEFAULT_SERVICES) {
        const prev = svcById.get(def.id);
        if (!prev) {
          existingServices.push({ ...def });
        } else if (
          def.imageUrl &&
          (!prev.imageUrl || prev.imageUrl.startsWith('/src/assets/images/'))
        ) {
          prev.imageUrl = def.imageUrl;
        }
      }

      const usrById = new Map(existingUsers.map((u) => [u.id, u]));
      for (const pro of DEFAULT_ROSTER_PROVIDERS) {
        const existing = usrById.get(pro.id);
        if (!existing) {
          existingUsers.push(this.buildSeedProviderRecord(pro));
        } else if (pro.subjects && (!existing.subjects || existing.subjects.length === 0)) {
          existing.subjects = pro.subjects;
          existing.classModes = pro.classModes;
        }
      }

      this.localData = {
        users: existingUsers,
        services: existingServices.length > 0 ? existingServices : [...DEFAULT_SERVICES],
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
        complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
        passports: Array.isArray(parsed.passports) ? parsed.passports : [],
        otpChallenges: Array.isArray(parsed.otpChallenges) ? parsed.otpChallenges : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        walletTransactions: Array.isArray(parsed.walletTransactions) ? parsed.walletTransactions : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      };
      this.saveLocalStore();
    } catch {
      this.localData = {
        users: DEFAULT_ROSTER_PROVIDERS.map((p) => this.buildSeedProviderRecord(p)),
        services: [...DEFAULT_SERVICES],
        bookings: [],
        reviews: [],
        complaints: [],
        passports: [],
        otpChallenges: [],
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
    if (this.useMongoose) {
      return UserModel.countDocuments({ role: 'admin' });
    }
    return this.localData.users.filter((u) => u.role === 'admin').length;
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    await this.init();
    if (this.useMongoose) {
      const doc = await UserModel.findOne({ email }).lean();
      return doc ? normalizeUser(stripMongoDoc<UserRecord>(doc)) : null;
    }
    const found = this.localData.users.find((u) => u.email === email);
    return found ? normalizeUser(found) : null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    await this.init();
    if (this.useMongoose) {
      const doc = await UserModel.findOne({ id }).lean();
      return doc ? normalizeUser(stripMongoDoc<UserRecord>(doc)) : null;
    }
    const found = this.localData.users.find((u) => u.id === id);
    return found ? normalizeUser(found) : null;
  }

  async findFirstAdmin(): Promise<UserRecord | null> {
    await this.init();
    if (this.useMongoose) {
      const doc = await UserModel.findOne({ role: 'admin' }).lean();
      return doc ? normalizeUser(stripMongoDoc<UserRecord>(doc)) : null;
    }
    const found = this.localData.users.find((u) => u.role === 'admin');
    return found ? normalizeUser(found) : null;
  }

  async createUser(user: UserRecord): Promise<UserRecord> {
    await this.init();
    const normalized = normalizeUser(user);
    if (this.useMongoose) {
      await UserModel.create({ ...normalized });
      return normalized;
    }
    this.localData.users.push(normalized);
    this.saveLocalStore();
    return normalized;
  }

  async updateUser(id: string, patch: Partial<UserRecord>): Promise<UserRecord | null> {
    await this.init();
    if (this.useMongoose) {
      await UserModel.updateOne({ id }, { $set: patch });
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
    if (this.useMongoose) {
      const filter =
        delta < 0
          ? { id: userId, walletBalance: { $gte: Math.abs(delta) } }
          : { id: userId };
      const res = await UserModel.findOneAndUpdate(
        filter,
        { $inc: { walletBalance: delta } },
        { returnDocument: 'after' }
      ).lean();
      return res ? normalizeUser(stripMongoDoc<UserRecord>(res)) : null;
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
    if (this.useMongoose) {
      const rows = await UserModel.find({ role: 'provider' }).sort({ createdAt: -1 }).lean();
      return rows.map((r) => normalizeUser(stripMongoDoc<UserRecord>(r)));
    }
    return this.localData.users
      .filter((u) => u.role === 'provider')
      .map(normalizeUser)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listCustomers(): Promise<UserRecord[]> {
    await this.init();
    if (this.useMongoose) {
      const rows = await UserModel.find({ role: 'customer' }).sort({ createdAt: -1 }).lean();
      return rows.map((r) => normalizeUser(stripMongoDoc<UserRecord>(r)));
    }
    return this.localData.users
      .filter((u) => u.role === 'customer')
      .map(normalizeUser)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  // ---- Demo OTP Challenges ----
  async createOtpChallenge(challenge: DemoOtpChallenge): Promise<void> {
    await this.init();
    if (this.useMongoose) {
      await OtpChallengeModel.create({ ...challenge });
      return;
    }
    this.localData.otpChallenges.unshift(challenge);
    if (this.localData.otpChallenges.length > 200) {
      this.localData.otpChallenges = this.localData.otpChallenges.slice(0, 200);
    }
    this.saveLocalStore();
  }

  async findOtpChallenge(id: string): Promise<DemoOtpChallenge | null> {
    await this.init();
    if (this.useMongoose) {
      const doc = await OtpChallengeModel.findOne({ id }).lean();
      return doc ? stripMongoDoc<DemoOtpChallenge>(doc) : null;
    }
    return this.localData.otpChallenges.find((c) => c.id === id) ?? null;
  }

  async markOtpVerified(id: string): Promise<void> {
    await this.init();
    if (this.useMongoose) {
      await OtpChallengeModel.updateOne({ id }, { $set: { verified: true } });
      return;
    }
    const idx = this.localData.otpChallenges.findIndex((c) => c.id === id);
    if (idx !== -1) {
      this.localData.otpChallenges[idx] = { ...this.localData.otpChallenges[idx], verified: true };
      this.saveLocalStore();
    }
  }

  // ---- Wallet Transactions ----
  async listWalletTransactions(userId: string): Promise<WalletTransaction[]> {
    await this.init();
    if (this.useMongoose) {
      const rows = await WalletTxModel.find({ userId }).sort({ createdAt: -1 }).limit(80).lean();
      return rows.map((r) => stripMongoDoc<WalletTransaction>(r));
    }
    return this.localData.walletTransactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 80);
  }

  async listAllWalletTransactions(limit = 80): Promise<WalletTransaction[]> {
    await this.init();
    if (this.useMongoose) {
      const rows = await WalletTxModel.find({}).sort({ createdAt: -1 }).limit(limit).lean();
      return rows.map((r) => stripMongoDoc<WalletTransaction>(r));
    }
    return [...this.localData.walletTransactions]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async addWalletTransaction(tx: WalletTransaction): Promise<WalletTransaction> {
    await this.init();
    if (this.useMongoose) {
      await WalletTxModel.create({ ...tx });
      return tx;
    }
    this.localData.walletTransactions.unshift(tx);
    this.saveLocalStore();
    return tx;
  }

  // ---- Notifications ----
  async listNotifications(role: UserRecord['role'], userId: string): Promise<NotificationItem[]> {
    await this.init();
    if (this.useMongoose) {
      const rows = await NotificationModel.find({
        targetRole: role,
        $or: [{ targetUserId: userId }, { targetUserId: { $exists: false } }, { targetUserId: '' }],
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      return rows.map((r) => stripMongoDoc<NotificationItem>(r));
    }
    return this.localData.notifications
      .filter((n) => n.targetRole === role && (!n.targetUserId || n.targetUserId === userId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50);
  }

  async addNotification(item: NotificationItem): Promise<void> {
    await this.init();
    if (this.useMongoose) {
      await NotificationModel.create({ ...item });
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
    if (this.useMongoose) {
      await NotificationModel.updateMany(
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
    if (this.useMongoose) {
      const filter = includeInactive ? {} : { active: true };
      const rows = await ServiceModel.find(filter).lean();
      return rows.map((r) => stripMongoDoc<ServiceItem>(r));
    }
    return includeInactive
      ? [...this.localData.services]
      : this.localData.services.filter((s) => s.active);
  }

  async findServiceById(id: string): Promise<ServiceItem | null> {
    await this.init();
    if (this.useMongoose) {
      const doc = await ServiceModel.findOne({ id }).lean();
      return doc ? stripMongoDoc<ServiceItem>(doc) : null;
    }
    return this.localData.services.find((s) => s.id === id) ?? null;
  }

  async createService(service: ServiceItem): Promise<ServiceItem> {
    await this.init();
    if (this.useMongoose) {
      await ServiceModel.create({ ...service });
      return service;
    }
    this.localData.services.unshift(service);
    this.saveLocalStore();
    return service;
  }

  async updateService(id: string, patch: Partial<ServiceItem>): Promise<ServiceItem | null> {
    await this.init();
    if (this.useMongoose) {
      await ServiceModel.updateOne({ id }, { $set: patch });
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
    if (this.useMongoose) {
      const res = await ServiceModel.deleteOne({ id });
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
    if (this.useMongoose) {
      const rows = await BookingModel.find({}).sort({ createdAt: -1 }).lean();
      return rows.map((r) => stripMongoDoc<BookingRecord>(r));
    }
    return [...this.localData.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async findBookingById(id: string): Promise<BookingRecord | null> {
    await this.init();
    if (this.useMongoose) {
      const doc = await BookingModel.findOne({ id }).lean();
      return doc ? stripMongoDoc<BookingRecord>(doc) : null;
    }
    return this.localData.bookings.find((b) => b.id === id) ?? null;
  }

  async createBooking(booking: BookingRecord): Promise<BookingRecord> {
    await this.init();
    if (this.useMongoose) {
      await BookingModel.create({ ...booking });
      return booking;
    }
    this.localData.bookings.unshift(booking);
    this.saveLocalStore();
    return booking;
  }

  async updateBooking(id: string, patch: Partial<BookingRecord>): Promise<BookingRecord | null> {
    await this.init();
    if (this.useMongoose) {
      await BookingModel.updateOne({ id }, { $set: patch });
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
    if (this.useMongoose) {
      const result = await BookingModel.findOneAndUpdate(
        {
          id: bookingId,
          status: 'pending',
          $or: [{ providerId: { $exists: false } }, { providerId: '' }, { providerId: null }],
        },
        { $set: { providerId, providerName, status: 'confirmed', updatedAt } },
        { returnDocument: 'after' }
      ).lean();
      return result ? stripMongoDoc<BookingRecord>(result) : null;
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

  // ---- Reviews ----
  async createReview(review: ReviewRecord): Promise<ReviewRecord> {
    await this.init();
    if (this.useMongoose) {
      await ReviewModel.create({ ...review });
      return review;
    }
    this.localData.reviews.unshift(review);
    this.saveLocalStore();
    return review;
  }

  async listReviewsByService(serviceId: string): Promise<ReviewRecord[]> {
    await this.init();
    if (this.useMongoose) {
      const rows = await ReviewModel.find({ serviceId }).sort({ createdAt: -1 }).limit(30).lean();
      return rows.map((r) => stripMongoDoc<ReviewRecord>(r));
    }
    return this.localData.reviews
      .filter((r) => r.serviceId === serviceId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 30);
  }

  async listAllReviews(limit = 80): Promise<ReviewRecord[]> {
    await this.init();
    if (this.useMongoose) {
      const rows = await ReviewModel.find({}).sort({ createdAt: -1 }).limit(limit).lean();
      return rows.map((r) => stripMongoDoc<ReviewRecord>(r));
    }
    return [...this.localData.reviews]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async deleteReview(id: string): Promise<boolean> {
    await this.init();
    if (this.useMongoose) {
      const res = await ReviewModel.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const prev = this.localData.reviews.length;
    this.localData.reviews = this.localData.reviews.filter((r) => r.id !== id);
    if (this.localData.reviews.length === prev) return false;
    this.saveLocalStore();
    return true;
  }

  // ---- Complaints ----
  async createComplaint(complaint: ComplaintRecord): Promise<ComplaintRecord> {
    await this.init();
    if (this.useMongoose) {
      await ComplaintModel.create({ ...complaint });
      return complaint;
    }
    this.localData.complaints.unshift(complaint);
    this.saveLocalStore();
    return complaint;
  }

  async listComplaints(customerId?: string): Promise<ComplaintRecord[]> {
    await this.init();
    if (this.useMongoose) {
      const filter = customerId ? { customerId } : {};
      const rows = await ComplaintModel.find(filter).sort({ createdAt: -1 }).limit(100).lean();
      return rows.map((r) => stripMongoDoc<ComplaintRecord>(r));
    }
    return this.localData.complaints
      .filter((c) => !customerId || c.customerId === customerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 100);
  }

  async findComplaintById(id: string): Promise<ComplaintRecord | null> {
    await this.init();
    if (this.useMongoose) {
      const doc = await ComplaintModel.findOne({ id }).lean();
      return doc ? stripMongoDoc<ComplaintRecord>(doc) : null;
    }
    return this.localData.complaints.find((c) => c.id === id) ?? null;
  }

  async updateComplaint(
    id: string,
    patch: Partial<ComplaintRecord>
  ): Promise<ComplaintRecord | null> {
    await this.init();
    if (this.useMongoose) {
      await ComplaintModel.updateOne({ id }, { $set: patch });
      return this.findComplaintById(id);
    }
    const idx = this.localData.complaints.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    this.localData.complaints[idx] = { ...this.localData.complaints[idx], ...patch };
    this.saveLocalStore();
    return this.localData.complaints[idx];
  }

  // ---- Sahulat Service Passport ----
  async upsertPassportRecord(record: ServicePassportRecord): Promise<ServicePassportRecord> {
    await this.init();
    if (this.useMongoose) {
      const existing = await ServicePassportModel.findOne({ bookingId: record.bookingId }).lean();
      if (existing) {
        return stripMongoDoc<ServicePassportRecord>(existing);
      }
      await ServicePassportModel.create({ ...record });
      return record;
    }
    const existing = this.localData.passports.find((p) => p.bookingId === record.bookingId);
    if (existing) return existing;
    this.localData.passports.unshift(record);
    this.saveLocalStore();
    return record;
  }

  async findPassportById(id: string): Promise<ServicePassportRecord | null> {
    await this.init();
    if (this.useMongoose) {
      const doc = await ServicePassportModel.findOne({ id }).lean();
      return doc ? stripMongoDoc<ServicePassportRecord>(doc) : null;
    }
    return this.localData.passports.find((p) => p.id === id) ?? null;
  }

  async updatePassportPhotos(
    id: string,
    patch: { beforePhotoUrl?: string; afterPhotoUrl?: string }
  ): Promise<ServicePassportRecord | null> {
    await this.init();
    if (this.useMongoose) {
      await ServicePassportModel.updateOne({ id }, { $set: patch });
      return this.findPassportById(id);
    }
    const idx = this.localData.passports.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    this.localData.passports[idx] = { ...this.localData.passports[idx], ...patch };
    this.saveLocalStore();
    return this.localData.passports[idx];
  }

  async listPassportsForCustomer(customerId: string): Promise<ServicePassportRecord[]> {
    await this.init();
    if (this.useMongoose) {
      const rows = await ServicePassportModel.find({ customerId })
        .sort({ completedAt: -1 })
        .lean();
      return rows.map((r) => stripMongoDoc<ServicePassportRecord>(r));
    }
    return this.localData.passports
      .filter((p) => p.customerId === customerId)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }

  async listPassportsForProvider(providerId: string): Promise<ServicePassportRecord[]> {
    await this.init();
    if (this.useMongoose) {
      const rows = await ServicePassportModel.find({ providerId })
        .sort({ completedAt: -1 })
        .lean();
      return rows.map((r) => stripMongoDoc<ServicePassportRecord>(r));
    }
    return this.localData.passports
      .filter((p) => p.providerId === providerId)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }

  async listAllPassports(): Promise<ServicePassportRecord[]> {
    await this.init();
    if (this.useMongoose) {
      const rows = await ServicePassportModel.find({}).sort({ completedAt: -1 }).lean();
      return rows.map((r) => stripMongoDoc<ServicePassportRecord>(r));
    }
    return [...this.localData.passports].sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }

  // ---- Audit Logs ----
  async addAuditLog(entry: AuditLogEntry): Promise<void> {
    await this.init();
    if (this.useMongoose) {
      await AuditLogModel.create({ ...entry });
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
    if (this.useMongoose) {
      const rows = await AuditLogModel.find({}).sort({ createdAt: -1 }).limit(limit).lean();
      return rows.map((r) => stripMongoDoc<AuditLogEntry>(r));
    }
    return this.localData.auditLogs.slice(0, limit);
  }
}

export const db = new SahulatRepository();
