import {
  CloudRain,
  Coffee,
  Croissant,
  Flame,
  Shirt,
  Sparkles,
  Tag,
  TrendingUp,
  Wrench,
} from 'lucide-react';

export const BUSINESS_CHOICES = [
  {
    key: 'cafe',
    name: 'Café',
    tagline: 'High-volume coffee & snacks',
    description:
      'Cheap stock, lots of customers, thin margins.',
    icon: Coffee,
    unitCostLabel: '₹80 / unit',
    unitCost: 80, priceMax: 500, fixedWeekly: 4500,
    priceRangeLabel: '₹80 – ₹500',
    recommendedPrice: '180',
    defaultRestock: '80',
    fixedCostLabel: '₹4,500 / wk',
  },
  {
    key: 'bakery',
    name: 'Bakery',
    tagline: 'Artisanal breads, cakes & pastries',
    description:
      'Middle margins. Festivals bring a rush.',
    icon: Croissant,
    unitCostLabel: '₹120 / unit',
    unitCost: 120, priceMax: 700, fixedWeekly: 4000,
    priceRangeLabel: '₹120 – ₹700',
    recommendedPrice: '260',
    defaultRestock: '65',
    fixedCostLabel: '₹4,000 / wk',
  },
  {
    key: 'clothing_store',
    name: 'Clothing store',
    tagline: 'Boutique apparel & fashion retail',
    description:
      'Big margins, pricey stock. Price it carefully.',
    icon: Shirt,
    unitCostLabel: '₹450 / unit',
    unitCost: 450, priceMax: 2500, fixedWeekly: 5500,
    priceRangeLabel: '₹450 – ₹2,500',
    recommendedPrice: '950',
    defaultRestock: '30',
    fixedCostLabel: '₹5,500 / wk',
  },
];

export function getBusinessChoice(key) {
  return BUSINESS_CHOICES.find((item) => item.key === key) || BUSINESS_CHOICES[0];
}

export const BUSINESS_EVENT_META = {
  supplier_price_increase: {
    label: 'Supplier prices up',
    icon: TrendingUp,
    badgeClass: 'border-loss/20 bg-loss-soft text-loss',
    iconWrapClass: 'border-loss/15 bg-loss-soft text-loss',
  },
  festival_demand: {
    label: 'Festival rush',
    icon: Flame,
    badgeClass: 'border-green/20 bg-green-soft text-green-deep',
    iconWrapClass: 'border-green/20 bg-green-soft text-green',
  },
  equipment_breakdown: {
    label: 'Equipment broke',
    icon: Wrench,
    badgeClass: 'border-loss/20 bg-loss-soft text-loss',
    iconWrapClass: 'border-loss/15 bg-loss-soft text-loss',
  },
  unexpected_discount: {
    label: 'Supplier discount',
    icon: Tag,
    badgeClass: 'border-green/20 bg-green-soft text-green-deep',
    iconWrapClass: 'border-green/20 bg-green-soft text-green',
  },
  reduced_demand: {
    label: 'Quiet week',
    icon: CloudRain,
    badgeClass: 'border-loss/20 bg-loss-soft text-loss',
    iconWrapClass: 'border-loss/15 bg-loss-soft text-loss',
  },
  steady_week: {
    label: 'Steady week',
    icon: Sparkles,
    badgeClass: 'border-line bg-sunken text-ink-2',
    iconWrapClass: 'border-line bg-sunken text-ink-2',
  },
};

export function getBusinessEventMeta(type) {
  return BUSINESS_EVENT_META[type] || BUSINESS_EVENT_META.steady_week;
}
