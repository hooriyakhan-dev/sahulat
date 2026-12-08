import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Logo } from './SahulatDefs';
import type { PublicRoute } from './Header';

export function Footer({ setPub }: { setPub: (route: PublicRoute) => void }) {
  const go = (route: PublicRoute) => {
    setPub(route);
    window.scrollTo(0, 0);
  };

  const columns: Array<[string, Array<[PublicRoute, string]>]> = [
    [
      'Trade & Learning Studios',
      [
        ['education', 'Education, Quran & Madrasa'],
        ['cleaning', 'Cleaning & Brush Studio'],
        ['plumbing', 'Plumbing & Water Lab'],
        ['clinical', 'Doctor, Physio & Beautician'],
        ['services', 'All Services'],
      ],
    ],
    [
      'Platform Tools',
      [
        ['packages', 'Smart Bundles (-15%)'],
        ['track', 'Live Order Tracker'],
        ['providers', 'Verified Specialists & Tutors'],
        ['pricing', 'Pricing & Vouchers'],
        ['help', 'Help & AI Support'],
      ],
    ],
    [
      'Separated Portals',
      [
        ['customer-login', 'Customer Login'],
        ['customer-register', 'Customer Sign Up'],
        ['provider-login', 'Service Provider Login'],
        ['provider-register', 'Join as Service Provider'],
        ['admin-login', 'Admin Security Portal'],
      ],
    ],
  ];

  return (
    <footer className="bg-ink text-cream overflow-hidden border-t border-white/10">
      <div className="max-w-6xl mx-auto px-5 pt-14 grid md:grid-cols-4 gap-8">
        <div>
          <Logo surface="dark" size="lg" onClick={() => go('home')} />
          <p className="mt-4 text-sm text-cream/65 leading-relaxed">
            One platform for home maintenance, steam sanitization, certified beauticians, in-home clinical care, and Online/Home Quran, Madrasa &amp; Academic Tuition across Pakistan.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="glass-pill inline-flex items-center gap-1.5 text-[11px] font-bold text-cream px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 text-gold" />
              <span>CNIC &amp; PMDC Verified</span>
            </span>
            <button
              type="button"
              onClick={() => go('services')}
              className="inline-flex items-center gap-1 text-[11px] font-bold bg-wine hover:bg-wined text-cream px-3.5 py-1.5 rounded-full transition"
            >
              <span>Book a Specialist</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {columns.map(([heading, links]) => (
          <div key={heading}>
            <div className="text-xs tracking-widest text-gold font-bold mb-3">{heading.toUpperCase()}</div>
            {links.map(([route, label]) => (
              <button
                key={label}
                type="button"
                onClick={() => go(route)}
                className="block text-sm py-1 text-cream/70 hover:text-white transition"
              >
                {label}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="font-display font-extrabold text-[22vw] leading-[.8] text-wine/60 select-none mt-8 -mb-[3vw] text-center">
        Sahulat
      </div>

      <div className="text-center text-xs text-cream/40 py-4 border-t border-white/10">
        © {new Date().getFullYear()} Sahulat · Verified Home, Beauty &amp; Healthcare Services
      </div>
    </footer>
  );
}
