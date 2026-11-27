import { CataloguePart } from '@/roles/Repairman/api/repairmanApi';

const round2 = (n: number) => Math.round(n * 100) / 100;

// Same rule as the backend (utils/partsPricing.js): price minus discount percent
export const partPrice = (part: Pick<CataloguePart, 'price' | 'discount'>) => {
  const price = Number(part.price) || 0;
  return round2(price - (price * (Number(part.discount) || 0)) / 100);
};

export const partsTotal = (parts: Pick<CataloguePart, 'price' | 'discount'>[]) =>
  round2(parts.reduce((sum, part) => sum + partPrice(part), 0));
