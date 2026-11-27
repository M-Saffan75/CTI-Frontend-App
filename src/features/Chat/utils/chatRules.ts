const OPEN_QUOTE = ['sent', 'viewed', 'pending'];

// What the customer can still do with a quotation (backend: only open, unexpired, unpaid ones)
export function quoteState(data: any, now = Date.now()) {
  const raw = String(data?.status || 'sent');
  const expired = OPEN_QUOTE.includes(raw) && Boolean(data?.validUntil) && new Date(data.validUntil).getTime() < now;
  const status = expired ? 'expired' : raw;
  return { status, open: OPEN_QUOTE.includes(status) && data?.paymentStatus !== 'completed' };
}

// Same sum the backend charges (computeQuotationAmount); pickup is extra and only if chosen
export function quotePrice(data: any) {
  const pricing = data?.pricing || data || {};
  const service = Number(pricing.basePrice) || 0;
  const parts = Number(pricing.partsPrice) || 0;
  return {
    service,
    parts,
    pickup: data?.serviceDetails?.isPickup ? Number(pricing.serviceCharges) || 0 : 0,
    total: service + parts > 0 ? service + parts : Number(pricing.totalAmount) || 0,
    currency: String(pricing.currency || 'TRY'),
  };
}

// An incoming message that confirms one of my unsent copies
export const confirmsLocal = (
  incoming: { clientId?: string | null; content?: string },
  local: { _id: string; content: string },
) => (incoming.clientId ? incoming.clientId === local._id : incoming.content === local.content);

export const formatDuration = (seconds?: number) => {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};
