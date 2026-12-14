import { toTurkishMobile } from '@/utils/turkey';
import { BuyerDetails, PaymentData } from '../services/paymentApi';

export type RepairMethod = 'drop-off' | 'pickup' | 'home-service';

// The page Iyzico's callback sends the customer to (backend checkoutCallback). Only a hint:
// the app always asks the server whether the money and the booking really exist.
export type PageResult = 'success' | 'failed' | 'verifying' | 'pending' | 'refunded' | 'on_hold' | 'error';

// false for iyzico's own pages and for app links
const isReturnHost = (url: string) => {
  const host = /^https?:\/\/([^/?#]+)/i.exec(url)?.[1] || '';
  return Boolean(host) && !/(^|\.)iyzipay\.com$/i.test(host);
};

// Product orders come back to /<lang>/checkout?...checkout=<id> (backend storeCheckoutCallback)
export function storeReturn(url: string): 'done' | null {
  if (!isReturnHost(url)) return null;
  return /\/(?:en|tr)\/checkout\/?\?(?:[^#]*&)?checkout=[a-f0-9]{24}(?![a-f0-9])/i.test(url) ||
    /\/(?:en|tr)\/orders\/?\?(?:[^#]*&)?payment=error\b/i.test(url)
    ? 'done'
    : null;
}

export function pageResult(url: string): PageResult | null {
  if (!isReturnHost(url)) return null;
  if (url.includes('/payment/order-confirmation')) return 'success';
  const match = /\/(?:payment|my-account)\/?\?(?:[^#]*&)?payment=(failed|verifying|pending|refunded|on_hold|error)\b/.exec(url);
  return match ? (match[1] as PageResult) : null;
}

export type Outcome = 'success' | 'failed' | 'refunded' | 'onHold' | 'pending' | 'unknown';

// server = what GET /customer/payments says now; page = where the payment page ended (null if closed before that)
export function outcomeOf(server: Pick<PaymentData, 'paymentCompleted' | 'bookingCompleted'>, page: PageResult | null): Outcome {
  if (server.bookingCompleted) return 'success';
  if (page === 'refunded') return 'refunded';
  if (page === 'on_hold') return 'onHold';
  if (server.paymentCompleted || page === 'success' || page === 'verifying' || page === 'pending') return 'pending';
  if (page === 'failed') return 'failed';
  return 'unknown';
}

export const methodsFor = (data: PaymentData): RepairMethod[] => {
  if (data.type === 'quotation') {
    const pickup = Boolean(data.quotation?.serviceDetails?.isPickup);
    // a catalog booking already fixed drop-off or pickup when it was requested
    if (data.quotation?.serviceRequestId) return pickup ? ['pickup'] : ['drop-off'];
    return pickup ? ['drop-off', 'pickup'] : ['drop-off'];
  }
  const options = data.offer?.serviceOptions || {};
  return [
    'drop-off',
    ...(options.pickupAvailable ? ['pickup' as const] : []),
    ...(options.homeService ? ['home-service' as const] : []),
  ];
};

const round2 = (n: number) => Math.round(n * 100) / 100;

// Same sums as the backend (computeOfferAmount / computeQuotationAmount), shown before paying
export function priceOf(data: PaymentData, method: RepairMethod) {
  const isQuote = data.type === 'quotation';
  const pricing = (isQuote ? data.quotation?.pricing : data.offer?.pricing) || {};
  const service = Number(pricing.basePrice) || 0;
  const parts = Number(isQuote ? pricing.partsPrice : pricing.partsEstimate) || 0;
  const base = isQuote
    ? service + parts > 0 ? service + parts : Number(pricing.totalAmount) || 0
    : Number(pricing.totalPrice) || service + parts;
  const options = data.offer?.serviceOptions || {};
  let extra = 0;
  if (method === 'pickup') extra = Number(isQuote ? pricing.serviceCharges : options.pickupCharge) || 0;
  if (method === 'home-service' && !isQuote) extra = Number(options.homeServiceCharge) || 0;
  return { service, parts, extra, total: round2(base + extra), currency: String(pricing.currency || 'TRY') };
}

export type FormErrors = Partial<Record<keyof BuyerDetails | 'pickupAddress', 'required' | 'invalidEmail' | 'invalidPhone'>>;

export function checkBuyer(details: BuyerDetails, method: RepairMethod, pickupAddress: string): FormErrors {
  const errors: FormErrors = {};
  (Object.keys(details) as (keyof BuyerDetails)[]).forEach(key => {
    if (!details[key].trim()) errors[key] = 'required';
  });
  if (!errors.email && !/^\S+@\S+\.\S+$/.test(details.email.trim())) errors.email = 'invalidEmail';
  if (!errors.phone && !toTurkishMobile(details.phone)) errors.phone = 'invalidPhone';
  if (method === 'pickup' && !pickupAddress.trim()) errors.pickupAddress = 'required';
  return errors;
}
