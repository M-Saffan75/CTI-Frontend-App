import { Delivery, ServiceRequest, TimeWindow } from '../services/serviceBookingApi';

export const TIME_WINDOWS: TimeWindow[] = ['morning', 'afternoon', 'evening'];
export const MAX_DAYS_AHEAD = 60; // backend limit
const MAX_PICKUP_CHARGE = 10000;

const passed = (date: string | undefined, now: number) => Boolean(date) && new Date(date as string).getTime() < now;

// Which buttons the backend will accept for this request right now
export function requestActions(request: ServiceRequest, role: 'customer' | 'repairman', now = Date.now()) {
  const { status } = request;
  const customer = role === 'customer';
  return {
    cancel: customer && (status === 'requested' || status === 'accepted'),
    pay: customer && status === 'accepted' && Boolean(request.quotationId) && !passed(request.payBy, now),
    answer: !customer && status === 'requested' && !passed(request.respondBy, now),
    chat: Boolean(request.chatId),
  };
}

// "YYYY-MM-DD" from today up to the backend's limit
export function dayProblem(day: string, now = new Date()): 'required' | 'past' | 'far' | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return 'required';
  const value = Date.parse(`${day}T00:00:00Z`);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (value < today) return 'past';
  return value > today + MAX_DAYS_AHEAD * 24 * 60 * 60 * 1000 ? 'far' : null;
}

export function bookingFormErrors(form: { delivery: Delivery; pickupAddress: string; day: string }) {
  const errors: { day?: 'required' | 'past' | 'far'; pickupAddress?: 'address' } = {};
  const day = dayProblem(form.day);
  if (day) errors.day = day;
  if (form.delivery === 'pickup' && form.pickupAddress.trim().length < 5) errors.pickupAddress = 'address';
  return errors;
}

export function answerErrors(form: { delivery: Delivery; day: string; pickupCharge: string; dropoffAddress: string }) {
  const errors: { day?: 'required' | 'past' | 'far'; pickupCharge?: 'charge'; dropoffAddress?: 'address' } = {};
  const day = dayProblem(form.day);
  if (day) errors.day = day;
  if (form.delivery === 'pickup') {
    const charge = Number(form.pickupCharge.replace(',', '.'));
    if (!form.pickupCharge.trim() || !Number.isFinite(charge) || charge < 0 || charge > MAX_PICKUP_CHARGE) {
      errors.pickupCharge = 'charge';
    }
  } else if (form.dropoffAddress.trim().length < 5) {
    errors.dropoffAddress = 'address';
  }
  return errors;
}
