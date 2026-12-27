/**
 * Strict Indian phone normalization (+91XXXXXXXXXX) and action link helpers.
 */

export function normalizeIndianPhone(raw) {
  if (!raw) return '';
  let digits = String(raw).replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('0091') && digits.length >= 14) {
    digits = digits.slice(4);
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (digits.length > 10) {
    digits = digits.slice(-10);
  }
  if (digits.length !== 10) return '';
  return `+91${digits}`;
}

export function buildTelHref(phone) {
  const normalized = normalizeIndianPhone(phone) || String(phone || '');
  return `tel:${normalized}`;
}

export function buildWhatsAppHref(phone, { name = 'there', companyName = 'our team' } = {}) {
  const normalized = normalizeIndianPhone(phone);
  const waNumber = normalized ? normalized.replace(/^\+/, '') : String(phone || '').replace(/\D/g, '');
  const greeting = `Hi ${name}! Thank you for your interest in ${companyName}. I'm reaching out to share today's pricing and answer any questions you have.`;
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(greeting)}`;
}

export function formatRelativeTime(timestamp) {
  if (!timestamp) return 'Just now';
  const date =
    typeof timestamp?.toDate === 'function'
      ? timestamp.toDate()
      : new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'Just now';

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function formatDateTime(timestamp) {
  if (!timestamp) return '—';
  const date =
    typeof timestamp?.toDate === 'function'
      ? timestamp.toDate()
      : new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toMillis(timestamp) {
  if (!timestamp) return 0;
  if (typeof timestamp?.toMillis === 'function') return timestamp.toMillis();
  if (typeof timestamp?.toDate === 'function') return timestamp.toDate().getTime();
  const d = new Date(timestamp);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}
