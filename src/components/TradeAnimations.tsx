import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { RotateCcw, Sparkles } from 'lucide-react';

export type TradeTheme =
  | 'cleaning'
  | 'plumbing'
  | 'doctor'
  | 'beauty'
  | 'electrical'
  | 'carpentry'
  | 'education'
  | 'default';

export function resolveTradeTheme(categoryOrQuery: string): TradeTheme {
  const lower = categoryOrQuery.toLowerCase();
  if (
    lower.includes('educat') ||
    lower.includes('tuition') ||
    lower.includes('tutor') ||
    lower.includes('quran') ||
    lower.includes('madrasa') ||
    lower.includes('islamic') ||
    lower.includes('math') ||
    lower.includes('science') ||
    lower.includes('english') ||
    lower.includes('school')
  ) {
    return 'education';
  }
  if (
    lower.includes('beaut') ||
    lower.includes('facial') ||
    lower.includes('aesthetic') ||
    lower.includes('salon') ||
    lower.includes('skin') ||
    lower.includes('spa')
  ) {
    return 'beauty';
  }
  if (lower.includes('clean') || lower.includes('sanitiz') || lower.includes('pest')) {
    return 'cleaning';
  }
  if (lower.includes('plumb') || lower.includes('geyser') || lower.includes('water') || lower.includes('ro')) {
    return 'plumbing';
  }
  if (
    lower.includes('clinical') ||
    lower.includes('health') ||
    lower.includes('doctor') ||
    lower.includes('nurs') ||
    lower.includes('physio') ||
    lower.includes('lab') ||
    lower.includes('elder')
  ) {
    return 'doctor';
  }
  if (lower.includes('electr') || lower.includes('hvac') || lower.includes('ac') || lower.includes('appliance')) {
    return 'electrical';
  }
  if (lower.includes('carpent') || lower.includes('lock') || lower.includes('paint')) {
    return 'carpentry';
  }
  return 'default';
}

export function TradeHeaderAnimation({
  theme,
  replayKey = 0,
}: {
  theme: TradeTheme;
  replayKey?: number;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cleanPct, setCleanPct] = useState(0);
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number } | null>(null);

  // Interactive Canvas Dust-Eraser Brush for Cleaning Mode
  useEffect(() => {
    if (theme !== 'cleaning') return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const parent = stage?.parentElement;
    if (!canvas || !stage || !parent) return;

    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const paintInitialDust = () => {
      const rect = stage.getBoundingClientRect();
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(180, Math.round(rect.height));
      canvas.width = width;
      canvas.height = height;

      ctx2d.globalCompositeOperation = 'source-over';
      const grad = ctx2d.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, 'rgba(26, 12, 16, 0.80)');
      grad.addColorStop(0.5, 'rgba(66, 36, 44, 0.72)');
      grad.addColorStop(1, 'rgba(16, 8, 10, 0.84)');
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, width, height);

      for (let i = 0; i < 220; i++) {
        const px = Math.random() * width;
        const py = Math.random() * height;
        const r = 1 + Math.random() * 4;
        ctx2d.fillStyle = i % 3 === 0 ? 'rgba(242, 236, 226, 0.24)' : 'rgba(194, 58, 82, 0.14)';
        ctx2d.beginPath();
        ctx2d.arc(px, py, r, 0, Math.PI * 2);
        ctx2d.fill();
      }
    };

    paintInitialDust();

    const brushErase = (cx: number, cy: number, radius = 58) => {
      ctx2d.save();
      ctx2d.globalCompositeOperation = 'destination-out';
      const radGrad = ctx2d.createRadialGradient(cx, cy, radius * 0.25, cx, cy, radius);
      radGrad.addColorStop(0, 'rgba(0,0,0,1)');
      radGrad.addColorStop(0.75, 'rgba(0,0,0,0.85)');
      radGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx2d.fillStyle = radGrad;
      ctx2d.beginPath();
      ctx2d.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx2d.fill();
      ctx2d.restore();
    };

    const estimateClean = () => {
      if (!width || !height) return;
      try {
        const sample = ctx2d.getImageData(0, 0, width, height).data;
        let cleared = 0;
        let total = 0;
        for (let i = 3; i < sample.length; i += 64) {
          total++;
          if (sample[i] < 60) cleared++;
        }
        setCleanPct(Math.min(100, Math.round((cleared / Math.max(1, total)) * 100)));
      } catch {
        // Ignore readback issue
      }
    };

    let sweepT = 0;
    const autoSweep = () => {
      sweepT += 0.025;
      if (sweepT <= 1.15) {
        const x = width * (sweepT * 0.9);
        const y = height * (0.48 + Math.sin(sweepT * Math.PI * 3.5) * 0.24);
        brushErase(x, y, Math.max(64, height * 0.34));
        if (Math.random() > 0.7) estimateClean();
        rafId = window.requestAnimationFrame(autoSweep);
      } else {
        estimateClean();
      }
    };
    rafId = window.requestAnimationFrame(autoSweep);

    let tick = 0;
    const onPointerMove = (ev: MouseEvent) => {
      const rect = stage.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        brushErase(x, y, 60);
        tick++;
        if (tick % 6 === 0) estimateClean();
      }
    };

    parent.addEventListener('mousemove', onPointerMove);
    window.addEventListener('resize', paintInitialDust);
    return () => {
      window.cancelAnimationFrame(rafId);
      parent.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('resize', paintInitialDust);
    };
  }, [theme, replayKey]);

  // Interactive Water Ripple on Plumbing Header Hover
  useEffect(() => {
    if (theme !== 'plumbing') return;
    const stage = stageRef.current;
    const parent = stage?.parentElement;
    if (!stage || !parent) return;
    let lastTs = 0;
    const onMove = (ev: MouseEvent) => {
      const now = Date.now();
      if (now - lastTs < 180) return;
      lastTs = now;
      const rect = stage.getBoundingClientRect();
      setRipple({ x: ev.clientX - rect.left, y: ev.clientY - rect.top, id: now });
    };
    parent.addEventListener('mousemove', onMove);
    return () => parent.removeEventListener('mousemove', onMove);
  }, [theme]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      if (theme === 'cleaning') {
        gsap.fromTo(
          '.clean-brush-arm',
          { x: '-12%', y: 12, rotate: -10, opacity: 1 },
          {
            x: '98%',
            y: -14,
            rotate: 8,
            opacity: 0.85,
            duration: 1.9,
            ease: 'power2.inOut',
            repeat: 1,
            yoyo: true,
          }
        );
        gsap.fromTo(
          '.clean-spark',
          { scale: 0, opacity: 0 },
          {
            scale: 1.1,
            opacity: 1,
            duration: 0.6,
            stagger: 0.14,
            delay: 0.45,
            ease: 'back.out(2)',
          }
        );
      } else if (theme === 'plumbing') {
        gsap.fromTo(
          '.plumb-drop',
          { y: -35, opacity: 0 },
          {
            y: 70,
            opacity: 0.95,
            duration: 1.25,
            stagger: 0.16,
            repeat: -1,
            ease: 'power1.in',
          }
        );
        gsap.to('.plumb-wrench', {
          rotate: 26,
          repeat: -1,
          yoyo: true,
          duration: 1.05,
          ease: 'power1.inOut',
        });
      } else if (theme === 'doctor' || theme === 'beauty') {
        gsap.fromTo(
          '.doc-ring',
          { scale: 0.65, opacity: 0.9 },
          { scale: 1.95, opacity: 0, duration: 1.7, stagger: 0.4, repeat: -1, ease: 'power2.out' }
        );
      } else if (theme === 'electrical') {
        gsap.fromTo(
          '.elec-bolt',
          { opacity: 0.25 },
          { opacity: 1, duration: 0.22, repeat: -1, yoyo: true, repeatDelay: 0.7 }
        );
      } else if (theme === 'carpentry') {
        gsap.fromTo(
          '.carp-plane',
          { x: '-6%' },
          { x: '104%', duration: 2.2, ease: 'power2.inOut', repeat: -1, repeatDelay: 0.4 }
        );
      } else if (theme === 'education') {
        gsap.fromTo(
          '.edu-arc',
          { strokeDashoffset: 380, opacity: 0.4 },
          { strokeDashoffset: 0, opacity: 0.9, duration: 2.1, ease: 'power2.out', stagger: 0.25 }
        );
        gsap.to('.edu-star', {
          rotate: 360,
          duration: 18,
          repeat: -1,
          ease: 'none',
        });
      } else {
        gsap.fromTo(
          '.def-brush',
          { scaleX: 0 },
          { scaleX: 1, duration: 1.2, stagger: 0.14, ease: 'power3.inOut' }
        );
      }
    }, stageRef);

    return () => ctx.revert();
  }, [theme, replayKey]);

  return (
    <div ref={stageRef} className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {theme === 'cleaning' && (
        <>
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

          <div className="clean-brush-arm absolute inset-y-0 left-0 w-24 flex items-center justify-center">
            <div className="h-full w-1 bg-gradient-to-b from-transparent via-cream to-transparent shadow-[0_0_26px_#F2ECE2]" />
            <svg viewBox="0 0 64 180" className="w-20 h-48 drop-shadow-[0_12px_28px_rgba(0,0,0,0.8)]">
              <rect x="26" y="4" width="12" height="58" rx="6" fill="#C23A52" />
              <rect x="8" y="58" width="48" height="22" rx="8" fill="#FAF7F1" />
              <path
                d="M12 80v70 M19 80v74 M26 80v70 M33 80v76 M40 80v71 M47 80v73 M53 80v68"
                stroke="#F2ECE2"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.95"
              />
            </svg>
          </div>

          <div className="hidden sm:flex items-center gap-2 absolute top-4 right-5 glass-pill text-cream text-[11px] font-semibold px-3.5 py-1.5 rounded-full shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-gold" />
            <span>Scrub across banner · {cleanPct}% Clean</span>
          </div>

          {[
            'top-8 left-[22%]',
            'top-16 left-[48%]',
            'bottom-12 left-[35%]',
            'top-12 right-[22%]',
            'bottom-14 right-[12%]',
          ].map((pos, idx) => (
            <svg
              key={pos}
              viewBox="0 0 24 24"
              className={`clean-spark animate-sparkle absolute ${pos} w-5 h-5 fill-cream`}
              style={{ animationDelay: `${idx * 0.35}s` }}
            >
              <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />
            </svg>
          ))}
        </>
      )}

      {theme === 'plumbing' && (
        <>
          <div className="absolute bottom-0 inset-x-0 h-24 opacity-55 overflow-hidden">
            <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="animate-water-flow w-[200%] h-full">
              <path
                d="M0,55 C150,110 300,10 450,55 C600,110 750,10 900,55 C1050,110 1200,10 1350,55 L1350,120 L0,120 Z"
                fill="rgba(56, 189, 248, 0.32)"
              />
              <path
                d="M0,78 C180,25 340,120 520,78 C700,35 880,120 1060,78 C1140,55 1220,90 1350,78 L1350,120 L0,120 Z"
                fill="rgba(242, 236, 226, 0.28)"
              />
            </svg>
          </div>
          {['right-[12%]', 'right-[20%]', 'right-[29%]', 'right-[38%]', 'right-[48%]'].map((pos, idx) => (
            <svg
              key={pos}
              viewBox="0 0 24 24"
              className={`plumb-drop absolute top-6 ${pos} w-5 h-5 fill-sky-200/80`}
              style={{ animationDelay: `${idx * 0.22}s` }}
            >
              <path d="M12 2.5S6 9.5 6 14.2a6 6 0 0012 0C18 9.5 12 2.5 12 2.5z" />
            </svg>
          ))}
          {ripple && (
            <span
              key={ripple.id}
              className="orb-ping absolute w-14 h-14 -ml-7 -mt-7 rounded-full border-2 border-sky-300/75"
              style={{ left: ripple.x, top: ripple.y }}
            />
          )}
          <div className="hidden md:flex items-center gap-3 absolute right-10 top-1/2 -translate-y-1/2">
            <span className="glass-pill text-cream text-[11px] font-mono font-bold px-3 py-1 rounded-full">
              62 PSI · Acoustic Check
            </span>
            <svg
              viewBox="0 0 48 48"
              className="plumb-wrench w-24 h-24 stroke-cream/30"
              fill="none"
              strokeWidth="2.5"
            >
              <path d="M31 7a9 9 0 00-10.5 10.5L9 29a3 3 0 104.2 4.2L24.7 21.7A9 9 0 0035.2 11.2l-4.8 4.8-3.5-3.5 4.1-5.5z" />
            </svg>
          </div>
        </>
      )}

      {(theme === 'doctor' || theme === 'beauty') && (
        <>
          {theme === 'doctor' ? (
            <svg
              viewBox="0 0 800 120"
              preserveAspectRatio="none"
              className="absolute inset-x-0 bottom-3 w-full h-28 opacity-75"
              fill="none"
            >
              <path
                d="M0 70 L160 70 L190 70 L205 50 L220 90 L238 15 L256 105 L272 70 L360 70 L460 70 L485 70 L500 50 L515 90 L533 18 L550 102 L568 70 L800 70"
                stroke="#C23A52"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-ecg"
              />
              <path
                d="M0 70 L160 70 L190 70 L205 50 L220 90 L238 15 L256 105 L272 70 L360 70 L460 70 L485 70 L500 50 L515 90 L533 18 L550 102 L568 70 L800 70"
                stroke="#FAF7F1"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-ecg"
                opacity="0.85"
              />
            </svg>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-tr from-gold/15 via-transparent to-cream/10" />
          )}
          <div className="hidden md:flex items-center gap-4 absolute right-10 top-1/2 -translate-y-1/2">
            <span className="glass-pill text-cream text-[11px] font-mono font-bold px-3 py-1 rounded-full">
              {theme === 'beauty' ? 'Certified Aesthetician' : '74 BPM · Licensed RN'}
            </span>
            <div className="relative grid place-items-center w-24 h-24">
              <span className="doc-ring absolute inset-0 rounded-full border-2 border-gold" />
              <span className="doc-ring absolute inset-0 rounded-full border-2 border-cream/55" />
              {theme === 'beauty' ? (
                <Sparkles className="w-8 h-8 text-gold" />
              ) : (
                <svg viewBox="0 0 24 24" className="w-9 h-9 fill-gold">
                  <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />
                </svg>
              )}
            </div>
          </div>
        </>
      )}

      {theme === 'electrical' && (
        <>
          <svg
            viewBox="0 0 600 120"
            preserveAspectRatio="none"
            className="elec-bolt absolute inset-x-0 bottom-4 w-full h-24 opacity-65"
            fill="none"
          >
            <path
              d="M0 60 L140 60 L175 25 L195 85 L235 30 L265 75 L340 60 L460 60 L490 20 L515 90 L550 60 L600 60"
              stroke="#C23A52"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </svg>
          <svg
            viewBox="0 0 64 64"
            className="animate-spin-slow absolute right-14 top-1/2 -translate-y-1/2 w-24 h-24 fill-cream/20 hidden md:block"
          >
            <circle cx="32" cy="32" r="5" />
            <path d="M32 6c5 0 8 10 2 20-3-2-6-2-8 0-4-10 1-20 6-20zM58 32c0 5-10 8-20 2 2-3 2-6 0-8 10-4 20 1 20 6zM32 58c-5 0-8-10-2-20 3 2 6 2 8 0 4 10-1 20-6 20zM6 32c0-5 10-8 20-2-2 3-2 6 0 8-10 4-20-1-20-6z" />
          </svg>
        </>
      )}

      {theme === 'carpentry' && (
        <>
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(250,247,241,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,247,241,0.18) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />
          <div className="carp-plane absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-transparent via-gold to-transparent shadow-[0_0_24px_#C23A52]" />
          <svg
            viewBox="0 0 64 64"
            className="animate-spin-slow absolute right-14 top-1/2 -translate-y-1/2 w-24 h-24 stroke-cream/25 hidden md:block"
            fill="none"
            strokeWidth="2.5"
          >
            <circle cx="32" cy="32" r="10" />
            <path d="M32 10v6M32 48v6M10 32h6M48 32h6M16.5 16.5l4.2 4.2M43.3 43.3l4.2 4.2M47.5 16.5l-4.2 4.2M20.7 43.3l-4.2 4.2" />
          </svg>
        </>
      )}

      {theme === 'education' && (
        <>
          <div className="absolute inset-0 bg-gradient-to-tr from-[#5E0B1E]/25 via-transparent to-[#C23A52]/15" />
          <svg
            viewBox="0 0 800 180"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 w-full h-36 opacity-50"
            fill="none"
          >
            <path
              d="M0 140 Q 200 60 400 120 T 800 75"
              stroke="#C23A52"
              strokeWidth="2.5"
              strokeDasharray="380"
              className="edu-arc"
            />
            <path
              d="M0 160 Q 220 90 440 140 T 800 105"
              stroke="#FAF7F1"
              strokeWidth="1.5"
              strokeDasharray="380"
              className="edu-arc"
            />
          </svg>
          <svg
            viewBox="0 0 80 80"
            className="edu-star hidden md:block absolute right-12 top-1/2 -translate-y-1/2 w-24 h-24 stroke-gold/30"
            fill="none"
            strokeWidth="1.8"
          >
            <polygon points="40,6 50,28 74,28 56,44 62,68 40,54 18,68 24,44 6,28 30,28" />
            <circle cx="40" cy="40" r="14" />
          </svg>
        </>
      )}

      {theme === 'default' && (
        <div className="absolute inset-0 flex flex-col justify-center gap-3 opacity-25">
          <div className="def-brush h-8 w-full bg-gradient-to-r from-wine via-gold to-transparent origin-left" />
          <div className="def-brush h-3 w-4/5 bg-gradient-to-r from-gold to-transparent origin-left" />
        </div>
      )}
    </div>
  );
}

export function InteractiveCleanWidget() {
  const [cleanPct, setCleanPct] = useState(38);

  return (
    <div className="rounded-3xl bg-paper border border-ink/10 overflow-hidden shadow-sm p-6 mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-widest text-wine uppercase">
            <Sparkles className="w-3.5 h-3.5" /> Interactive Steam &amp; Brush Simulation
          </span>
          <h3 className="font-display font-extrabold text-xl text-ink mt-1">
            Drag the wiper across — {cleanPct}% sanitized
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setCleanPct(cleanPct === 100 ? 22 : 100)}
          className="inline-flex items-center gap-1.5 bg-wine text-cream text-xs font-bold rounded-full px-4 py-2.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {cleanPct === 100 ? 'Reset surface' : 'Sweep 100% spotless'}
        </button>
      </div>

      <div className="relative h-52 rounded-2xl overflow-hidden bg-ink select-none border border-ink/10">
        <img
          src="/assets/aistudio/image_9fe281c5.png"
          alt="Spotless sanitized room"
          className="w-full h-full object-cover"
        />
        <div className="absolute bottom-3 left-4 bg-ink/85 text-cream text-xs font-semibold px-3 py-1 rounded-full">
          After 160°C Dry-Vapor Steam
        </div>

        <div
          className="absolute inset-0 backdrop-blur-[5px] transition-[clip-path] duration-150"
          style={{
            clipPath: `inset(0 0 0 ${cleanPct}%)`,
            background: 'linear-gradient(120deg, rgba(60,44,48,0.72), rgba(32,12,18,0.82))',
          }}
        >
          <div className="absolute bottom-3 right-4 bg-cream/95 text-ink text-xs font-semibold px-3 py-1 rounded-full">
            Before sanitization
          </div>
        </div>

        <div
          className="absolute inset-y-0 w-0.5 bg-cream shadow-[0_0_20px_#FAF7F1] transition-[left] duration-150 pointer-events-none"
          style={{ left: `${cleanPct}%` }}
        >
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-wine text-cream border-2 border-cream grid place-items-center shadow-xl">
            <Sparkles className="w-4 h-4" />
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          value={cleanPct}
          onChange={(e) => setCleanPct(Number(e.target.value))}
          aria-label="Drag brush to clean preview"
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
        />
      </div>
    </div>
  );
}
