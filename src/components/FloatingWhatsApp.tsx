import { MessageCircle } from 'lucide-react';
import type { BookingRecord, PublicUser } from '../types/sahulat';

interface FloatingWhatsAppProps {
  whatsappNumber: string;
  user?: PublicUser | null;
  activeBooking?: BookingRecord | null;
}

export function buildWhatsAppUrl(
  whatsappNumber: string,
  booking?: BookingRecord | null,
  customerName?: string
): string {
  let digits = whatsappNumber.replace(/\D/g, '') || '923001234567';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (/^03\d{9}$/.test(digits)) digits = `92${digits.slice(1)}`;
  let text = 'Assalam o Alaikum Sahulat Desk! I need help with a booking or service quote.';

  if (booking) {
    text = [
      `Assalam o Alaikum Sahulat Support!`,
      `Ref: ${booking.referenceCode}${booking.isEmergency || booking.urgency === 'emergency' ? ' [EMERGENCY]' : ''}`,
      `Service: ${booking.serviceTitle}`,
      `Schedule: ${booking.scheduledDate} at ${booking.scheduledSlot}`,
      `City: ${booking.city}`,
      `Status: ${booking.status}`,
      customerName ? `Customer: ${customerName}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  } else if (customerName) {
    text = `Assalam o Alaikum Sahulat Support! This is ${customerName}. I would like assistance with a service request.`;
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function FloatingWhatsApp({ whatsappNumber, user, activeBooking }: FloatingWhatsAppProps) {
  const href = buildWhatsAppUrl(whatsappNumber, activeBooking, user?.name);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact Sahulat Dispatch on WhatsApp"
      className="no-print fixed left-4 bottom-20 md:bottom-6 z-40 group inline-flex items-center gap-2.5 rounded-full bg-[#128C7E] hover:bg-[#0E7468] text-white px-4 py-3 shadow-2xl border border-white/25 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5"
    >
      <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white/15 shrink-0">
        <MessageCircle className="w-4 h-4 fill-white/20" />
      </span>
      <span className="hidden sm:flex flex-col text-left leading-tight pr-1">
        <span className="text-[10px] uppercase tracking-wider text-white/80 font-bold">
          WhatsApp Desk
        </span>
        <span className="text-xs font-bold">
          {activeBooking ? `Help: ${activeBooking.referenceCode}` : 'Chat Support'}
        </span>
      </span>
    </a>
  );
}
