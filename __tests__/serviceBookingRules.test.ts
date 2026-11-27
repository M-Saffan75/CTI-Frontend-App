import { answerErrors, bookingFormErrors, dayProblem, requestActions } from '../src/features/ServiceBooking/utils/requestRules';
import { to12, to24 } from '../src/roles/Seller/features/Profile/utils/hours';
import { isTurkishPhone, toTurkishMobile } from '../src/utils/turkey';

const now = new Date(2026, 10, 27, 12, 0, 0);

describe('booking request rules', () => {
  const request: any = { status: 'accepted', quotationId: 'q1', chatId: 'c1', payBy: new Date(now.getTime() + 3600000) };

  test('customer pays only an accepted request in time', () => {
    expect(requestActions(request, 'customer', now.getTime())).toEqual({ cancel: true, pay: true, answer: false, chat: true });
    expect(requestActions({ ...request, payBy: new Date(now.getTime() - 1) }, 'customer', now.getTime()).pay).toBe(false);
    expect(requestActions({ ...request, status: 'booked' }, 'customer', now.getTime()).cancel).toBe(false);
  });

  test('repairman answers only a new request in time', () => {
    const fresh: any = { status: 'requested', respondBy: new Date(now.getTime() + 3600000) };
    expect(requestActions(fresh, 'repairman', now.getTime()).answer).toBe(true);
    expect(requestActions({ ...fresh, respondBy: new Date(now.getTime() - 1) }, 'repairman', now.getTime()).answer).toBe(false);
  });

  test('day from today to 60 days ahead', () => {
    expect(dayProblem('', now)).toBe('required');
    expect(dayProblem('2026-11-26', now)).toBe('past');
    expect(dayProblem('2026-11-27', now)).toBeNull();
    expect(dayProblem('2027-03-01', now)).toBe('far');
  });

  test('pickup needs an address, accepting needs the charge or the drop-off address', () => {
    expect(bookingFormErrors({ delivery: 'pickup', pickupAddress: 'a', day: '' })).toEqual({ day: 'required', pickupAddress: 'address' });
    const day = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    expect(answerErrors({ delivery: 'pickup', day, pickupCharge: '', dropoffAddress: '' })).toEqual({ pickupCharge: 'charge' });
    expect(answerErrors({ delivery: 'pickup', day, pickupCharge: '0', dropoffAddress: '' })).toEqual({});
    expect(answerErrors({ delivery: 'drop-off', day, pickupCharge: '', dropoffAddress: 'x' })).toEqual({ dropoffAddress: 'address' });
  });
});

describe('Turkish formats', () => {
  test('phone numbers', () => {
    expect(toTurkishMobile('0555 123 45 67')).toBe('+905551234567');
    expect(toTurkishMobile('03001234567')).toBeNull();
    expect(isTurkishPhone('+90 212 123 45 67')).toBe(true);
    expect(isTurkishPhone('12345')).toBe(false);
  });

  test('working hours', () => {
    expect(to12('00:15')).toBe('12:15 AM');
    expect(to12('18:30')).toBe('6:30 PM');
    expect(to24('12:00 PM')).toBe('12:00');
    expect(to24('9:05 AM')).toBe('09:05');
    expect(to24('09:00')).toBe('09:00');
  });
});
