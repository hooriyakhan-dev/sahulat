import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, Sparkles } from 'lucide-react';
import type { ServiceCategory } from '../types/sahulat';
import { TradeHeaderAnimation, type TradeTheme } from './TradeAnimations';

import heroCareImg from '../assets/images/hero_sahulat_care_1796539763040.jpg';
import specialistBannerImg from '../assets/images/specialist_team_banner_1796540223355.jpg';
import plumbingRepairImg from '../assets/images/service_plumbing_repair_1796539765553.jpg';
import plumbingGeyserImg from '../assets/images/division_plumbing_geyser_1796669831833.jpg';
import electricalHvacImg from '../assets/images/service_electrical_hvac_1796539763164.jpg';
import electricalSolarImg from '../assets/images/division_electrical_solar_1796669832842.jpg';
import applianceTechImg from '../assets/images/service_appliance_tech_1796540222303.jpg';
import deepSanitizationImg from '../assets/images/service_deep_sanitization_1796539764001.jpg';
import cleaningSofaImg from '../assets/images/division_cleaning_sofa_1796669833329.jpg';
import healthVisitImg from '../assets/images/service_health_visit_1796539763650.jpg';
import doctorVitalsImg from '../assets/images/division_doctor_vitals_1796669833461.jpg';
import clinicLabImg from '../assets/images/division_clinic_lab_1796669831599.jpg';
import elderPhysioImg from '../assets/images/service_elder_physio_1796540222324.jpg';
import beautyBridalImg from '../assets/images/division_beauty_bridal_1796669831160.jpg';
import carpentryCraftImg from '../assets/images/service_carpentry_craft_1796540221859.jpg';
import eduHomeTutorImg from '../assets/images/edu_home_tutor_1796671903197.jpg';
import eduQuranMadrasaImg from '../assets/images/edu_quran_madrasa_1796671903813.jpg';
import eduOnlineTuitionImg from '../assets/images/edu_online_tuition_1796671944666.jpg';
import eduSchoolScienceImg from '../assets/images/edu_school_science_1796671903220.jpg';
import eduIslamicStudiesImg from '../assets/images/edu_islamic_studies_1796671902335.jpg';

gsap.registerPlugin(ScrollTrigger);

export const SAHULAT_LOGO_PATH = '/assets/sahulat-logo-alpha.png';
export const SAHULAT_CREST_PATH = '/assets/sahulat-crest.png';
export const SAHULAT_WORDMARK_IMG = '/assets/sahulat-logo.png';

export const SAHULAT_IMAGES = {
  // Primary Brand & Crew Banners
  glassBanner: '/assets/aistudio/image_31db0af1.png',
  room: '/assets/aistudio/image_31db0af1.png',
  teamHero: '/assets/aistudio/image_6674ce56.png',
  team: '/assets/aistudio/image_6b3df58c.png',
  family: '/assets/aistudio/image_2be8345f.png',
  emblemBanner: '/assets/aistudio/image_1e31e2be.png',
  careHero: heroCareImg,
  specialistBanner: specialistBannerImg,

  // Clinic, Doctors, Nursing, Labs & Physiotherapy
  doc: '/assets/aistudio/image_6d4e0aff.png',
  doctorVitals: doctorVitalsImg,
  healthVisit: healthVisitImg,
  clinicLab: clinicLabImg,
  physio: elderPhysioImg,

  // Beauticians & Aesthetic Studio
  facial: '/assets/aistudio/image_8bc86937.png',
  beautyBridal: beautyBridalImg,

  // Plumbing, Geyser & RO Filtration
  plumb: '/assets/aistudio/image_3d8afc01.png',
  plumbingRepair: plumbingRepairImg,
  plumbingGeyser: plumbingGeyserImg,

  // Electrical, Solar Hybrid, HVAC & Appliances
  elec: '/assets/aistudio/image_d31ca918.png',
  electricalHvac: electricalHvacImg,
  electricalSolar: electricalSolarImg,
  appliance: applianceTechImg,

  // Deep Sanitization, Sofa Steam & Pest Control
  clean: '/assets/aistudio/image_9fe281c5.png',
  deepSanitization: deepSanitizationImg,
  cleaningSofa: cleaningSofaImg,

  // Carpentry, Smart Locks & Interior Painting
  carpenter: '/assets/aistudio/image_f5a58bbf.png',
  carpentryCraft: carpentryCraftImg,
  paint: '/assets/aistudio/image_8aa18152.png',

  // Education, Home Tutors, Online Tuition, Madrasa & Quran Teaching
  eduHomeTutor: eduHomeTutorImg,
  eduQuranMadrasa: eduQuranMadrasaImg,
  eduOnlineTuition: eduOnlineTuitionImg,
  eduSchoolScience: eduSchoolScienceImg,
  eduIslamicStudies: eduIslamicStudiesImg,
} as const;

export type SahulatDivisionGroup =
  | 'clinic'
  | 'beautician'
  | 'plumbing'
  | 'electrical'
  | 'cleaning'
  | 'craft'
  | 'education'
  | 'crew';

export interface DivisionPhotoEntry {
  id: string;
  src: string;
  label: string;
  role: string;
  group: SahulatDivisionGroup;
}

export const SAHULAT_GALLERY_CATALOG: DivisionPhotoEntry[] = [
  // Crew & Flagship Heroes
  { id: 'g_banner', src: SAHULAT_IMAGES.glassBanner, label: 'All-Division Glass Stage', role: 'Flagship Fleet', group: 'crew' },
  { id: 'g_crew5', src: SAHULAT_IMAGES.teamHero, label: 'Sahulat Dispatch Crew', role: 'Verified Rapid Team', group: 'crew' },
  { id: 'g_crew7', src: SAHULAT_IMAGES.team, label: '7-Division Specialists', role: 'Multi-Trade Pros', group: 'crew' },
  { id: 'g_family', src: SAHULAT_IMAGES.family, label: 'Family Home Care', role: 'Household Trust', group: 'crew' },
  { id: 'g_care', src: SAHULAT_IMAGES.careHero, label: 'Sahulat Home Care', role: 'On-Demand Support', group: 'crew' },
  { id: 'g_spec', src: SAHULAT_IMAGES.specialistBanner, label: 'Specialist Lineup', role: 'CNIC Checked', group: 'crew' },
  { id: 'g_emblem', src: SAHULAT_IMAGES.emblemBanner, label: 'Sahulat Official Seal', role: 'All Services · One App', group: 'crew' },

  // Clinic & Home Healthcare
  { id: 'g_doc_bp', src: SAHULAT_IMAGES.doc, label: 'Clinical BP & Vitals', role: 'Licensed RN & MD', group: 'clinic' },
  { id: 'g_doc_consult', src: SAHULAT_IMAGES.doctorVitals, label: 'PMDC Doctor Visit', role: 'Home Consultation', group: 'clinic' },
  { id: 'g_rn_visit', src: SAHULAT_IMAGES.healthVisit, label: 'Post-Op Nursing', role: 'IV & Wound Dressing', group: 'clinic' },
  { id: 'g_lab', src: SAHULAT_IMAGES.clinicLab, label: 'Home Lab Phlebotomy', role: 'Cold-Chain Blood Test', group: 'clinic' },
  { id: 'g_physio', src: SAHULAT_IMAGES.physio, label: 'Elder & DPT Physio', role: 'Rehab & Mobility', group: 'clinic' },

  // Beauticians & Aesthetics
  { id: 'g_facial', src: SAHULAT_IMAGES.facial, label: 'Clinical Glow Facial', role: 'Female Aesthetician', group: 'beautician' },
  { id: 'g_bridal', src: SAHULAT_IMAGES.beautyBridal, label: 'Bridal & Salon Suite', role: 'Makeup & Serum Ritual', group: 'beautician' },

  // Plumbing, Geyser & RO
  { id: 'g_plumb_sink', src: SAHULAT_IMAGES.plumb, label: 'Under-Sink Leak Fix', role: 'Master Plumber', group: 'plumbing' },
  { id: 'g_plumb_valve', src: SAHULAT_IMAGES.plumbingRepair, label: 'Pipe & Sanitary Pro', role: 'Acoustic Leak Check', group: 'plumbing' },
  { id: 'g_plumb_geyser', src: SAHULAT_IMAGES.plumbingGeyser, label: 'Geyser & RO Purifier', role: 'TDS & Pressure Test', group: 'plumbing' },

  // Electrical, Solar & HVAC
  { id: 'g_elec_main', src: SAHULAT_IMAGES.elec, label: 'HVAC & Breaker Pro', role: 'Electrical Engineer', group: 'electrical' },
  { id: 'g_elec_ac', src: SAHULAT_IMAGES.electricalHvac, label: 'Inverter AC Diagnostics', role: 'Cooling & Load Audit', group: 'electrical' },
  { id: 'g_elec_solar', src: SAHULAT_IMAGES.electricalSolar, label: 'Solar Hybrid & UPS', role: 'MPPT & DB Panel Care', group: 'electrical' },
  { id: 'g_appliance', src: SAHULAT_IMAGES.appliance, label: 'Washer & Fridge Tech', role: 'Appliance Overhaul', group: 'electrical' },

  // Cleaning & Sanitization
  { id: 'g_clean_marble', src: SAHULAT_IMAGES.clean, label: '160°C Kitchen Steam', role: 'Surface Sanitizer', group: 'cleaning' },
  { id: 'g_clean_deep', src: SAHULAT_IMAGES.deepSanitization, label: 'Home Deep Sanitize', role: 'Eco-Safe Protocol', group: 'cleaning' },
  { id: 'g_clean_sofa', src: SAHULAT_IMAGES.cleaningSofa, label: 'Sofa & Upholstery Steam', role: 'Dry-Vapor Extract', group: 'cleaning' },

  // Carpentry & Interior Painting
  { id: 'g_carp_work', src: SAHULAT_IMAGES.carpenter, label: 'Workshop & Cabinetry', role: 'Master Carpenter', group: 'craft' },
  { id: 'g_carp_lock', src: SAHULAT_IMAGES.carpentryCraft, label: 'Smart Locks & Joinery', role: 'Precision Woodwork', group: 'craft' },
  { id: 'g_paint', src: SAHULAT_IMAGES.paint, label: 'Interior Wall Finish', role: 'Low-VOC Painters', group: 'craft' },

  // Education, Tutors, Quran & Madrasa
  { id: 'g_edu_tutor', src: SAHULAT_IMAGES.eduHomeTutor, label: 'Home & Physical Tutors', role: 'Math & Science', group: 'education' },
  { id: 'g_edu_quran', src: SAHULAT_IMAGES.eduQuranMadrasa, label: 'Quran & Madrasa Hifz', role: 'Certified Qari & Alima', group: 'education' },
  { id: 'g_edu_online', src: SAHULAT_IMAGES.eduOnlineTuition, label: 'Live Online Tuition', role: '1-on-1 Digital Board', group: 'education' },
  { id: 'g_edu_school', src: SAHULAT_IMAGES.eduSchoolScience, label: 'O-Level, Matric & English', role: 'School Subjects', group: 'education' },
  { id: 'g_edu_islamic', src: SAHULAT_IMAGES.eduIslamicStudies, label: 'Islamic Studies & Seerah', role: 'Arabic & Tarbiyah', group: 'education' },
];

export function formatPKR(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-US')}`;
}

export function getServiceImage(title: string, category: ServiceCategory, explicitUrl?: string): string {
  const lower = title.toLowerCase();

  // Check exact multi-photo division matches first so every service & roster specialist gets its own photo
  if (lower.includes('bridal') || lower.includes('makeup') || lower.includes('hair') || lower.includes('salon')) {
    return SAHULAT_IMAGES.beautyBridal;
  }
  if (lower.includes('beaut') || lower.includes('facial') || lower.includes('aesthetic') || lower.includes('skin')) {
    return SAHULAT_IMAGES.facial;
  }
  if (lower.includes('lab') || lower.includes('phlebot') || lower.includes('blood')) {
    return SAHULAT_IMAGES.clinicLab;
  }
  if (lower.includes('physio') || lower.includes('elder') || lower.includes('rehab') || lower.includes('attendant')) {
    return SAHULAT_IMAGES.physio;
  }
  if (lower.includes('doctor home') || lower.includes('pmdc') || lower.includes('gp')) {
    return SAHULAT_IMAGES.doctorVitals;
  }
  if (lower.includes('post-op') || lower.includes('clinical nursing')) {
    return SAHULAT_IMAGES.healthVisit;
  }
  if (lower.includes('nurs') || lower.includes('rn') || lower.includes('medical') || lower.includes('vitals')) {
    return SAHULAT_IMAGES.doc;
  }
  if (lower.includes('geyser') || lower.includes('tankless') || lower.includes('overhaul')) {
    return SAHULAT_IMAGES.plumbingGeyser;
  }
  if (lower.includes('acoustic leak') || lower.includes('leak tech') || lower.includes('sanitary')) {
    return SAHULAT_IMAGES.plumbingRepair;
  }
  if (lower.includes('plumb') || lower.includes('ro') || lower.includes('water')) {
    return SAHULAT_IMAGES.plumb;
  }
  if (lower.includes('solar') || lower.includes('ups') || lower.includes('earthing')) {
    return SAHULAT_IMAGES.electricalSolar;
  }
  if (lower.includes('inverter ac') || lower.includes('diagnostic') || lower.includes('hvac')) {
    return SAHULAT_IMAGES.electricalHvac;
  }
  if (lower.includes('appliance') || lower.includes('washer') || lower.includes('fridge')) {
    return SAHULAT_IMAGES.appliance;
  }
  if (lower.includes('electr')) {
    return SAHULAT_IMAGES.elec;
  }
  if (lower.includes('sofa') || lower.includes('carpet') || lower.includes('upholstery') || lower.includes('tank deep')) {
    return SAHULAT_IMAGES.cleaningSofa;
  }
  if (lower.includes('pest') || lower.includes('termite')) {
    return SAHULAT_IMAGES.deepSanitization;
  }
  if (lower.includes('clean') || lower.includes('sanitiz') || lower.includes('steam')) {
    return SAHULAT_IMAGES.clean;
  }
  if (lower.includes('paint') || lower.includes('wall')) {
    return SAHULAT_IMAGES.paint;
  }
  if (lower.includes('lock') || lower.includes('joinery')) {
    return SAHULAT_IMAGES.carpentryCraft;
  }
  if (lower.includes('carpent') || lower.includes('cabinet') || lower.includes('wood')) {
    return SAHULAT_IMAGES.carpenter;
  }

  // Education, Quran, Madrasa & Tuition matches
  if (lower.includes('quran') || lower.includes('tajweed') || lower.includes('nazra') || lower.includes('madrasa') || lower.includes('hifz') || lower.includes('qari')) {
    return SAHULAT_IMAGES.eduQuranMadrasa;
  }
  if (lower.includes('islamic') || lower.includes('arabic') || lower.includes('seerah') || lower.includes('alima') || lower.includes('fiqh')) {
    return SAHULAT_IMAGES.eduIslamicStudies;
  }
  if (lower.includes('online')) {
    return SAHULAT_IMAGES.eduOnlineTuition;
  }
  if (lower.includes('school') || lower.includes('biology') || lower.includes('chemistry') || lower.includes('english') || lower.includes('matric') || lower.includes('o-level')) {
    return SAHULAT_IMAGES.eduSchoolScience;
  }
  if (lower.includes('tutor') || lower.includes('tuition') || lower.includes('math') || lower.includes('physics') || lower.includes('education')) {
    return SAHULAT_IMAGES.eduHomeTutor;
  }

  if (explicitUrl && !explicitUrl.startsWith('/src/assets/images/')) return explicitUrl;
  if (category === 'Education & Tuition') return SAHULAT_IMAGES.eduHomeTutor;
  if (category === 'Clinical Health') return SAHULAT_IMAGES.doc;
  if (category === 'Sanitization') return SAHULAT_IMAGES.clean;
  return SAHULAT_IMAGES.teamHero;
}

export function SvgDefs() {
  return (
    <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
      <filter id="rough" x="-5%" y="-15%" width="110%" height="130%">
        <feTurbulence type="fractalNoise" baseFrequency=".02 .08" numOctaves={2} seed={7} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={8} />
      </filter>
      <filter id="rough2">
        <feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves={2} seed={3} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={5} />
      </filter>
    </svg>
  );
}

/**
 * Seamless Sahulat Crest + Brand Lockup without heavy rectangular chrome.
 */
export function Logo({
  onClick,
  surface = 'light',
  size = 'sm',
}: {
  onClick: () => void;
  surface?: 'light' | 'dark';
  size?: 'sm' | 'lg';
}) {
  if (surface === 'dark') {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group flex items-center gap-3 text-left shrink-0"
        aria-label="Sahulat home"
      >
        <span className="bg-cream rounded-2xl px-4 py-2.5 shadow-xl inline-block transition-transform duration-300 group-hover:scale-105">
          <img
            src={SAHULAT_LOGO_PATH}
            alt="Sahulat — All Services. One Platform."
            className="h-14 w-auto object-contain mix-blend-multiply"
          />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-2.5 text-left shrink-0"
      aria-label="Sahulat home"
    >
      <img
        src={SAHULAT_CREST_PATH}
        alt="Sahulat emblem"
        className={`w-auto object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105 ${
          size === 'lg' ? 'h-12' : 'h-10'
        }`}
      />
      <div className="leading-none">
        <span
          className={`font-display font-extrabold tracking-tight text-ink whitespace-nowrap ${
            size === 'lg' ? 'text-2xl' : 'text-[22px]'
          }`}
        >
          <span className="text-wine">S</span>ahulat
        </span>
      </div>
    </button>
  );
}

const TRADE_PATHS: Record<string, string> = {
  electrician: 'M13 2L4 14h7l-1 8 9-12h-7z',
  plumber: 'M12 2.7S5 10 5 14.5a7 7 0 0014 0C19 10 12 2.7 12 2.7z',
  ac: 'M12 2v20M4.9 7l14.2 10M4.9 17L19.1 7',
  cleaning: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16v4M17 18h4',
  carpenter: 'M3 17L17 3l4 4L7 21zM8 12l2 2M11 9l2 2',
  gp: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  heart: 'M12 21s-8-5.5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.5-8 11-8 11z',
  education: 'M2 7l10-4 10 4-10 4-10-4zM6 10.5V16c0 1.8 2.7 3 6 3s6-1.2 6-3v-5.5',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
};

export function TradeIcon({
  categoryOrTitle,
  className = 'w-6 h-6',
}: {
  categoryOrTitle: string;
  className?: string;
}) {
  const lower = categoryOrTitle.toLowerCase();
  let key = 'shield';
  if (
    lower.includes('educat') ||
    lower.includes('tuition') ||
    lower.includes('tutor') ||
    lower.includes('quran') ||
    lower.includes('madrasa') ||
    lower.includes('islamic') ||
    lower.includes('school')
  ) {
    key = 'education';
  } else if (lower.includes('electr') || lower.includes('hvac') || lower.includes('appliance') || lower.includes('solar')) {
    key = 'electrician';
  } else if (lower.includes('plumb') || lower.includes('geyser') || lower.includes('ro')) {
    key = 'plumber';
  } else if (lower.includes('clean') || lower.includes('sanitiz') || lower.includes('pest') || lower.includes('beaut')) {
    key = 'cleaning';
  } else if (lower.includes('carpent') || lower.includes('lock') || lower.includes('paint')) {
    key = 'carpenter';
  } else if (lower.includes('nurs') || lower.includes('lab') || lower.includes('clinical') || lower.includes('doctor')) {
    key = 'gp';
  } else if (lower.includes('physio') || lower.includes('elder')) {
    key = 'heart';
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={TRADE_PATHS[key]} />
    </svg>
  );
}

export function CursorAndCurtain() {
  return (
    <div
      className="curtain fixed inset-0 z-[70] pointer-events-none bg-wine/90"
      style={{ transform: 'scaleX(0)' }}
    />
  );
}

const THEME_BADGE_LABELS: Record<TradeTheme, string> = {
  cleaning: 'Brush & 160°C Steam Clean Active',
  plumbing: 'Pressurized Pipe, Geyser & RO Check',
  doctor: 'Live Clinical ECG & Licensed Care',
  beauty: 'Certified Female Beautician & Glow Suite',
  electrical: 'Circuit Arc, Solar & HVAC Diagnostics',
  carpentry: 'Precision Joinery, Locks & Interiors',
  education: 'Verified Tutors, Quran & Madrasa Academy',
  default: 'Verified Marketplace Platform',
};

export function PageHero({
  title,
  sub,
  img,
  compact = false,
  theme = 'default',
  replayKey = 0,
  onReplay,
  gallery,
}: {
  title: string;
  sub: string;
  img: string;
  compact?: boolean;
  theme?: TradeTheme;
  replayKey?: number;
  onReplay?: () => void;
  gallery?: Array<{ src: string; label: string; role?: string }>;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const previewThumbs = gallery?.length
    ? gallery
    : [
        { src: img, label: 'Lead Specialist', role: 'Verified Pro' },
        { src: SAHULAT_IMAGES.teamHero, label: 'Rapid Crew', role: '60m Arrival' },
        { src: SAHULAT_IMAGES.doctorVitals, label: 'Clinical Care', role: 'PMDC & RN' },
        { src: SAHULAT_IMAGES.beautyBridal, label: 'Beauticians', role: 'Home Salon' },
      ];

  useEffect(() => {
    setActiveIdx(0);
  }, [img, title]);

  const activeBackdrop = previewThumbs[activeIdx]?.src || img;

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap
        .timeline()
        .fromTo('.pb', { scaleX: 0 }, { scaleX: 1, duration: 0.85, ease: 'power3.inOut' })
        .from('.pw', { yPercent: 100, opacity: 0, duration: 0.65, ease: 'power3.out' }, 0.12)
        .from('.ps', { y: 16, opacity: 0, duration: 0.55 }, '-=.32');

      gsap.to('.pimg', {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          scrub: true,
          start: 'top top',
          end: 'bottom top',
        },
      });
    }, rootRef);

    return () => ctx.revert();
  }, [title, theme, replayKey]);

  return (
    <div className="px-3 sm:px-5 pt-2 pb-1">
      <section
        ref={rootRef}
        className="relative max-w-7xl mx-auto rounded-[2rem] md:rounded-[2.5rem] bg-ink text-cream overflow-hidden select-none border border-white/15 shadow-[0_24px_60px_-14px_rgba(42,7,16,0.45)]"
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={activeBackdrop}
            src={activeBackdrop}
            alt=""
            referrerPolicy="no-referrer"
            initial={{ opacity: 0.25, scale: 1.04 }}
            animate={{ opacity: 0.48, scale: 1 }}
            exit={{ opacity: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="pimg absolute inset-0 w-full h-[130%] object-cover pointer-events-none"
          />
        </AnimatePresence>

        {/* Rich Multi-Layer Burgundy/Obsidian Split-Glass Scrim */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0708]/95 via-[#2A0710]/82 to-[#0B0708]/55" />
        <div className="glass-sweep absolute inset-0 pointer-events-none" />

        {/* Live Trade Physics & Canvas Animation Stage */}
        <TradeHeaderAnimation theme={theme} replayKey={replayKey} />

        {/* Animated Split Glass Content + Floating Photo Gallery */}
        <div
          className={`relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 grid lg:grid-cols-12 gap-6 lg:gap-8 items-center ${
            compact ? 'py-7 md:py-8' : 'py-9 md:py-11'
          }`}
        >
          {/* Left Editorial Split Column */}
          <div className="lg:col-span-6 space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-cream/90 text-[11px] font-bold tracking-[0.14em] uppercase">
                <Sparkles className="w-3.5 h-3.5 text-gold" />
                <span>{THEME_BADGE_LABELS[theme]}</span>
              </span>
              {onReplay && (
                <button
                  type="button"
                  onClick={onReplay}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-cream bg-wine/85 hover:bg-wine border border-white/20 px-3.5 py-1.5 rounded-full transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay animation</span>
                </button>
              )}
            </div>

            <div className="relative inline-block pb-1.5 max-w-full">
              <div className="overflow-hidden">
                <h1
                  style={{ textWrap: 'balance' }}
                  className={`pw font-display font-extrabold leading-[1.03] tracking-tight ${
                    compact ? 'text-[clamp(2rem,4vw,3.1rem)]' : 'text-[clamp(2.35rem,4.7vw,3.9rem)]'
                  }`}
                >
                  {title}
                </h1>
              </div>
              <div className="pb mt-2.5 h-1.5 w-full rounded-full bg-gradient-to-r from-gold via-wine to-transparent origin-left" />
            </div>

            <p className="ps max-w-xl text-sm md:text-[15px] text-cream/85 font-medium leading-relaxed">
              {sub}
            </p>

            {/* Quick Interactive Gallery Selector Labels on Mobile / Tablet */}
            {previewThumbs.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-cream/75">
                {previewThumbs.slice(0, 4).map((thumb, idx) => (
                  <button
                    key={`${thumb.label}-${idx}`}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition whitespace-nowrap ${
                      activeIdx === idx
                        ? 'bg-cream text-ink shadow-md'
                        : 'bg-white/10 hover:bg-white/20 text-cream border border-white/15'
                    }`}
                  >
                    {thumb.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Split Column: Animated Floating Glass Photo Gallery */}
          {previewThumbs.length > 0 && (
            <div className="lg:col-span-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 max-w-xl lg:ml-auto">
                {previewThumbs.slice(0, 4).map((thumb, idx) => {
                  const isActive = activeIdx === idx;
                  const floatOffset = idx % 2 === 1 ? 'lg:translate-y-2.5' : 'lg:-translate-y-1';
                  return (
                    <motion.button
                      key={`${thumb.label}-${idx}`}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      initial={{ opacity: 0, y: 18, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        duration: 0.45,
                        delay: 0.08 * idx,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      whileHover={{ y: -4, scale: 1.02 }}
                      className={`group relative rounded-2xl overflow-hidden text-left border transition backdrop-blur-xl shadow-xl ${
                        compact ? 'h-28 sm:h-32' : 'h-32 sm:h-36'
                      } ${floatOffset} ${
                        isActive
                          ? 'border-gold ring-2 ring-gold/60 bg-ink/80'
                          : 'border-white/20 bg-ink/60 hover:border-cream/55'
                      }`}
                    >
                      <img
                        src={thumb.src}
                        alt={thumb.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0708]/92 via-[#0B0708]/25 to-transparent" />
                      <div className="absolute bottom-2.5 left-3 right-3">
                        <div className="text-[11px] font-bold text-cream leading-tight truncate">
                          {thumb.label}
                        </div>
                        {thumb.role && (
                          <div className="text-[10px] text-cream/70 truncate mt-0.5">{thumb.role}</div>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
