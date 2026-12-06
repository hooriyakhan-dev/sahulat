import { useState } from 'react';
import { Check, Copy, Download, Loader2 } from 'lucide-react';
import { Logo } from './SahulatDefs';
import type { PublicRoute } from './Header';

export function Footer({ setPub }: { setPub: (route: PublicRoute) => void }) {
  const [dlState, setDlState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const go = (route: PublicRoute) => {
    setPub(route);
    window.scrollTo(0, 0);
  };

  const handleDownloadZip = async () => {
    if (dlState === 'loading') return;
    setDlState('loading');
    try {
      let res = await fetch('/api/project-zip');
      if (!res.ok) {
        res = await fetch('/sahulat-fullstack.zip');
      }
      if (!res.ok) {
        throw new Error('Archive unavailable');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sahulat-fullstack.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 4000);
      setDlState('done');
      window.setTimeout(() => setDlState('idle'), 3000);
    } catch {
      setDlState('error');
      window.setTimeout(() => setDlState('idle'), 3000);
    }
  };

  const handleCopyLink = () => {
    const directUrl = `${window.location.origin}/api/project-zip`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(directUrl).catch(() => {});
    }
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 2200);
  };

  const columns: Array<[string, Array<[PublicRoute, string]>]> = [
    [
      'Trade Studios',
      [
        ['cleaning', 'Cleaning & Brush Studio'],
        ['plumbing', 'Plumbing & Water Lab'],
        ['clinical', 'Doctor & Clinical Care'],
        ['services', 'All Services'],
      ],
    ],
    [
      'New Features',
      [
        ['packages', 'Smart Bundles (-15%)'],
        ['track', 'Live Order Tracker'],
        ['providers', 'Verified Providers'],
        ['pricing', 'Pricing & Vouchers'],
      ],
    ],
    [
      'Company & Access',
      [
        ['about', 'About Sahulat'],
        ['help', 'Help & AI Support'],
        ['login', 'Log in'],
        ['register', 'Sign up / Apply'],
      ],
    ],
  ];

  return (
    <footer className="bg-ink text-cream overflow-hidden">
      <div className="max-w-6xl mx-auto px-5 pt-14 grid md:grid-cols-4 gap-8">
        <div>
          <Logo surface="dark" size="lg" onClick={() => go('home')} />
          <p className="mt-4 text-sm text-cream/60 leading-relaxed">
            One platform for everyday home maintenance, brush steam cleaning, and in-home clinical care across Pakistan.
          </p>
          <div className="mt-5 glass-pill rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadZip}
                className="inline-flex items-center gap-2 text-xs font-bold bg-wine hover:bg-gold text-cream rounded-full px-4 py-2.5 shadow-lg transition"
              >
                {dlState === 'loading' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : dlState === 'done' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>
                  {dlState === 'loading'
                    ? 'Preparing ZIP...'
                    : dlState === 'done'
                      ? 'Downloaded ZIP!'
                      : dlState === 'error'
                        ? 'Retry ZIP Download'
                        : 'Download Full-Stack ZIP'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold border border-white/25 text-cream/90 hover:text-white rounded-full px-3 py-2 transition"
                title="Copy direct ZIP URL"
              >
                {copiedUrl ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedUrl ? 'URL Copied' : 'Copy ZIP URL'}</span>
              </button>
            </div>
            <div className="mt-2">
              <a
                href="/api/project-zip"
                download="sahulat-fullstack.zip"
                className="text-[11px] text-cream/65 hover:text-gold underline underline-offset-2 font-mono"
              >
                Direct link: /api/project-zip
              </a>
            </div>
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
        © {new Date().getFullYear()} Sahulat · Verified Home &amp; Health Services
      </div>
    </footer>
  );
}
