import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Calculator,
  FileCheck2,
  Radio,
  RotateCcw,
  Send,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import type { ConciergeResponse, ServiceItem } from '../types/sahulat';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  recommendedServiceId?: string;
  suggestedAction?: ConciergeResponse['suggestedAction'];
}

interface SahulatConciergeProps {
  services: ServiceItem[];
  onRecommendService: (service: ServiceItem, emergency?: boolean) => void;
  onOpenPortal?: () => void;
}

const INITIAL_TURN: ChatTurn = {
  role: 'assistant',
  text: 'Assalam o Alaikum! Ask me anything about Sahulat: services, live pricing breakdowns, 60-min emergency dispatch, tracking, or your Service Passport.',
};

const QUICK_CHIPS = [
  { label: 'Emergency 60m', prompt: 'I need 60-minute emergency service dispatch', Icon: AlertTriangle },
  { label: 'Price breakdown', prompt: 'How does the Sahulat price calculator work?', Icon: Calculator },
  { label: 'Track order', prompt: 'How can I track my Sahulat booking status?', Icon: Radio },
  { label: 'Service Passport', prompt: 'What is the Sahulat Service Passport?', Icon: FileCheck2 },
  { label: 'Promo codes', prompt: 'Which promo codes work right now?', Icon: Tag },
];

export function SahulatConcierge({
  services,
  onRecommendService,
  onOpenPortal,
}: SahulatConciergeProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([INITIAL_TURN]);

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpenEvent = () => setOpen(true);
    window.addEventListener('sahulat-bot', onOpenEvent);
    return () => window.removeEventListener('sahulat-bot', onOpenEvent);
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [turns, loading, open]);

  const sendMessage = async (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || loading) return;

    setInput('');
    const nextTurns: ChatTurn[] = [...turns, { role: 'user', text }];
    setTurns(nextTurns);
    setLoading(true);

    try {
      const historyPayload = nextTurns.slice(-6).map((t) => ({ role: t.role, text: t.text }));
      const res = await api.askConcierge(text, historyPayload);
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          recommendedServiceId: res.recommendedServiceId || undefined,
          suggestedAction: res.suggestedAction,
        },
      ]);
    } catch (err) {
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            (err as Error).message ||
            'I can help with Sahulat services, price estimates, 60-minute emergency dispatch, tracking, and Service Passport records.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed right-3 sm:right-5 bottom-20 md:bottom-6 z-[90] flex flex-col items-end pointer-events-none">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.93 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="pointer-events-auto origin-bottom-right mb-3 w-[23rem] max-w-[calc(100vw-1.5rem)] max-h-[min(540px,calc(100dvh-8.5rem))] flex flex-col glass-surface-strong text-ink rounded-[1.75rem] shadow-[0_28px_64px_-12px_rgba(42,7,16,0.42)] border border-wine/20 overflow-hidden"
          >
            {/* Header Strip */}
            <div className="relative bg-gradient-to-r from-[#1A050A] via-wine to-[#2A0710] text-cream px-4 py-3.5 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="relative w-9 h-9 rounded-2xl bg-white/12 border border-white/20 grid place-items-center shrink-0">
                  <Sparkles className="w-4 h-4 text-gold" />
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#2A0710]" />
                </span>
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm leading-tight truncate">
                    Sahulat AI Concierge
                  </div>
                  <div className="text-[11px] text-cream/70 truncate">
                    Gemini Desk · Services, Quotes &amp; SOS
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setTurns([INITIAL_TURN])}
                  className="w-7 h-7 rounded-full hover:bg-white/15 grid place-items-center text-cream/80 hover:text-cream transition"
                  aria-label="Reset conversation"
                  title="New chat"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center text-cream transition"
                  aria-label="Close chat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Messages */}
            <div
              ref={listRef}
              className="flex-1 min-h-[190px] overflow-y-auto p-3.5 space-y-2.5 bg-gradient-to-b from-paper/75 to-cream/70"
            >
              {turns.map((turn, idx) => {
                const recService = turn.recommendedServiceId
                  ? services.find((s) => s.id === turn.recommendedServiceId)
                  : undefined;

                return (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex flex-col ${
                      turn.role === 'assistant' ? 'items-start' : 'items-end'
                    }`}
                  >
                    <div
                      className={`text-[13px] px-3.5 py-2.5 rounded-2xl max-w-[88%] shadow-sm ${
                        turn.role === 'assistant'
                          ? 'bg-white/95 border border-ink/10 text-ink rounded-tl-sm'
                          : 'bg-gradient-to-br from-wine to-wined text-cream rounded-tr-sm'
                      }`}
                    >
                      <p className="leading-relaxed whitespace-pre-line">{turn.text}</p>

                      {turn.suggestedAction === 'emergency_dispatch' && (
                        <button
                          type="button"
                          onClick={() => {
                            const target = recService || services[0];
                            if (target) {
                              onRecommendService(target, true);
                              setOpen(false);
                            }
                          }}
                          className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#2A0710] to-[#5E0B1E] border border-gold/40 text-cream font-bold text-xs rounded-xl px-3 py-2 hover:brightness-110 transition"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-gold" />
                          <span>Open Emergency 60m Booking →</span>
                        </button>
                      )}

                      {recService && turn.suggestedAction !== 'emergency_dispatch' && (
                        <button
                          type="button"
                          onClick={() => {
                            onRecommendService(recService, false);
                            setOpen(false);
                          }}
                          className="mt-2.5 w-full text-left bg-cream border border-wine/20 text-wine font-bold text-xs rounded-xl px-3 py-2 hover:bg-wine hover:text-cream transition"
                        >
                          Calculate &amp; Book {recService.title} →
                        </button>
                      )}

                      {turn.suggestedAction === 'open_portal' && onOpenPortal && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenPortal();
                            setOpen(false);
                          }}
                          className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 bg-ink text-cream font-bold text-xs rounded-xl px-3 py-2 hover:bg-wine transition"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          <span>Open My Portal / Passport →</span>
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}

              {loading && (
                <div className="flex items-start">
                  <div className="bg-white/95 border border-ink/10 rounded-2xl rounded-tl-sm px-3.5 py-2.5 inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-wine animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-wine animate-bounce"
                      style={{ animationDelay: '0.15s' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-wine animate-bounce"
                      style={{ animationDelay: '0.3s' }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Clean Quick Prompts (Scrollbar-Free) */}
            <div className="px-3 py-2 border-t border-ink/8 bg-white/75 flex flex-wrap gap-1.5 shrink-0">
              {QUICK_CHIPS.map(({ label, prompt, Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold glass-pill-light hover:border-wine hover:bg-wine hover:text-cream rounded-full px-2.5 py-1 transition"
                >
                  <Icon className="w-3 h-3 opacity-80" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Composer */}
            <div className="flex gap-2 p-3 border-t border-ink/10 bg-paper/95 shrink-0">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') sendMessage();
                }}
                placeholder="Ask about services, prices, or SOS…"
                className="flex-1 border border-ink/15 bg-white rounded-xl px-3.5 py-2 text-xs sm:text-sm focus:outline-none focus:border-wine"
                aria-label="Message"
              />
              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={loading || !input.trim()}
                className="bg-wine disabled:opacity-40 text-cream rounded-xl px-3.5 grid place-items-center shadow hover:bg-wined transition"
                aria-label="Send"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Spinning Gradient Orb Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="pointer-events-auto relative flex items-center group"
        aria-label={open ? 'Close Sahulat AI assistant' : 'Open Sahulat AI assistant'}
      >
        <span className="hidden sm:flex items-center gap-2 bg-ink/95 backdrop-blur-md border border-white/15 text-cream text-xs font-bold rounded-full pl-4 pr-9 py-2.5 -mr-6 shadow-2xl group-hover:bg-wine transition-colors">
          <span>{open ? 'Minimize AI' : 'Ask Sahulat AI'}</span>
        </span>
        <span className="relative w-14 h-14 sm:w-16 sm:h-16 grid place-items-center">
          {!open && <span className="orb-ping absolute inset-0 rounded-full bg-wine" />}
          <span
            className="orb-spin absolute inset-0 rounded-full shadow-xl"
            style={{ background: 'conic-gradient(#C23A52, #F2ECE2, #5E0B1E, #C23A52)' }}
          />
          <span className="absolute inset-[3px] rounded-full bg-ink grid place-items-center text-cream">
            {open ? <X className="w-5 h-5" /> : <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />}
          </span>
        </span>
      </button>
    </div>
  );
}
