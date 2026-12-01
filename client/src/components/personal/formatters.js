import {
  Briefcase,
  Gift,
  HeartPulse,
  Home,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  return inrFormatter.format(value);
}

/** Server event titles arrive in Title Case; the UI speaks in sentence case. */
export function sentence(text = '') {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

export function formatDateTime(isoString) {
  if (!isoString) return 'Just now';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const EVENT_META = {
  medical_emergency: {
    label: 'Medical bill',
    icon: HeartPulse,
    badgeClass: 'border-loss/20 bg-loss-soft text-loss',
    iconWrapClass: 'border-loss/15 bg-loss-soft text-loss',
  },
  inflation: {
    label: 'Prices went up',
    icon: TrendingUp,
    badgeClass: 'border-loss/20 bg-loss-soft text-loss',
    iconWrapClass: 'border-loss/15 bg-loss-soft text-loss',
  },
  rent_increase: {
    label: 'Rent went up',
    icon: Home,
    badgeClass: 'border-loss/20 bg-loss-soft text-loss',
    iconWrapClass: 'border-loss/15 bg-loss-soft text-loss',
  },
  bonus: {
    label: 'Bonus',
    icon: Gift,
    badgeClass: 'border-green/20 bg-green-soft text-green-deep',
    iconWrapClass: 'border-green/20 bg-green-soft text-green',
  },
  additional_income: {
    label: 'Side income',
    icon: Briefcase,
    badgeClass: 'border-green/20 bg-green-soft text-green-deep',
    iconWrapClass: 'border-green/20 bg-green-soft text-green',
  },
};

export function getEventMeta(type) {
  return (
    EVENT_META[type] || {
      label: 'This month',
      icon: Sparkles,
      badgeClass: 'border-lilac bg-lilac/40 text-lilac-deep',
      iconWrapClass: 'border-lilac bg-lilac/40 text-lilac-deep',
    }
  );
}
