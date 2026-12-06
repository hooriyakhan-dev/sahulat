import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { api } from '../lib/api';
import type { ServiceItem } from '../types/sahulat';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  recommendedServiceId?: string;
}

interface SahulatConciergeProps {
  services: ServiceItem[];
  onRecommendService: (service: ServiceItem) => void;
}

const QUICK_CHIPS = ['Track order', 'How to book?', 'Wallet & refunds', 'Promo codes', 'In-home nurse'];

export function SahulatConcierge({ services, onRecommendService }: SahulatConciergeProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: 'Assalam o Alaikum! Ask me anything about Sahulat: services, pricing, order tracking, Wallet refunds, or verification.',
    },
  ]);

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
        },
      ]);
    } catch (err) {
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            (err as Error).message ||
            'I can only answer questions about Sahulat services, Wallet payments, booking stages, and verification.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed right-4 bottom-20 md:bottom-6 z-40">
      {open && (
        <div className="mb-3 w-[22rem] max-w-[calc(100vw-2rem)] glass-surface-strong text-ink rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-wine to-wined text-cream px-4 py-3.5 flex justify-between items-center">
            <div>
              <b className="font-display text-base">Sahulat Assistant</b>
              <div className="text-[11px] text-cream/70">Strictly scoped to Sahulat</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-7 h-7 rounded-full hover:bg-white/15 grid place-items-center"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div ref={listRef} className="h-72 overflow-auto p-3 grid gap-2.5 content-start bg-white/40">
            {turns.map((turn, idx) => {
              const recService = turn.recommendedServiceId
                ? services.find((s) => s.id === turn.recommendedServiceId)
                : undefined;

              return (
                <div
                  key={idx}
                  className={`text-sm px-3.5 py-2.5 rounded-2xl max-w-[88%] ${
                    turn.role === 'assistant'
                      ? 'bg-cream text-ink justify-self-start'
                      : 'bg-wine text-cream justify-self-end'
                  }`}
                >
                  <p className="leading-snug">{turn.text}</p>
                  {recService && (
                    <button
                      type="button"
                      onClick={() => {
                        onRecommendService(recService);
                        setOpen(false);
                      }}
                      className="mt-2 w-full text-left bg-paper border border-wine/20 text-wine font-bold text-xs rounded-xl px-3 py-2 hover:bg-wine hover:text-cream transition"
                    >
                      Book {recService.title} →
                    </button>
                  )}
                </div>
              );
            })}
            {loading && <div className="text-xs text-ink/50 px-1">Thinking…</div>}
          </div>

          <div className="px-3 flex gap-1.5 ov pb-2 bg-white/45">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendMessage(chip)}
                className="text-xs font-semibold whitespace-nowrap glass-pill-light hover:border-wine rounded-full px-2.5 py-1 transition"
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="flex gap-2 p-3 border-t border-ink/10 bg-white/60">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendMessage();
              }}
              placeholder="Ask about Sahulat…"
              className="flex-1 border border-ink/15 bg-white/85 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-wine"
              aria-label="Message"
            />
            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              className="bg-wine disabled:opacity-40 text-cream rounded-xl px-3.5 grid place-items-center"
              aria-label="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Spinning Gradient Orb Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="ml-auto relative flex items-center"
        aria-label="Open Sahulat AI assistant"
      >
        <span className="hidden sm:block bg-ink text-cream text-sm font-bold rounded-full pl-4 pr-8 py-2 -mr-6 shadow-xl">
          Ask Sahulat AI
        </span>
        <span className="relative w-16 h-16 grid place-items-center">
          <span className="orb-ping absolute inset-0 rounded-full bg-wine" />
          <span
            className="orb-spin absolute inset-0 rounded-full"
            style={{ background: 'conic-gradient(#C23A52, #F2ECE2, #5E0B1E, #C23A52)' }}
          />
          <span className="absolute inset-[3px] rounded-full bg-ink grid place-items-center text-cream">
            <Sparkles className="w-6 h-6" />
          </span>
        </span>
      </button>
    </div>
  );
}
