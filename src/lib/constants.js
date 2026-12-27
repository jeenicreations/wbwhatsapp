export const ADMIN_EMAIL = 'srikanthinnoscent@gmail.com';

export const LEAD_STATUSES = [
  'New',
  'Called',
  'Interested',
  'Follow-up',
  'Closed',
  'Not Interested',
];

export const AD_SOURCES = ['Meta Lead Ad', 'WhatsApp', 'Manual'];

const BRAND_COLORS = [
  '#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899',
  '#06B6D4', '#6366F1', '#14B8A6', '#F97316', '#84CC16',
];

export function getBrandColor(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return BRAND_COLORS[Math.abs(hash) % BRAND_COLORS.length];
}
