import { confirmsLocal, quotePrice, quoteState } from '../src/features/Chat/utils/chatRules';
import { canClose, canReport, canReview } from '../src/roles/Customer/features/Jobs/utils/bookingRules';
import { checkBuyer, methodsFor, outcomeOf, pageResult, priceOf } from '../src/roles/Customer/features/Payment/utils/paymentRules';
import { partsTotal } from '../src/roles/Repairman/features/Jobs/utils/partsPrice';

describe('payment page result', () => {
  test('reads where the callback sent the customer', () => {
    expect(pageResult('https://web.example/en/payment/order-confirmation?jobId=1&offerId=2')).toBe('success');
    expect(pageResult('https://web.example/tr/payment?jobId=1&offerId=2&payment=failed&reason=x')).toBe('failed');
    expect(pageResult('https://web.example/en/my-account?payment=on_hold')).toBe('on_hold');
  });

  test('ignores Iyzico, bank and callback pages', () => {
    expect(pageResult('https://sandbox-cpp.iyzipay.com/payment?payment=failed')).toBeNull();
    expect(pageResult('https://api.example/api/payments/iyzico/callback')).toBeNull();
    expect(pageResult('https://bank.example/3ds?x=1')).toBeNull();
  });

  test('success only when the server has the booking', () => {
    expect(outcomeOf({ bookingCompleted: true }, null)).toBe('success');
    expect(outcomeOf({ bookingCompleted: false, paymentCompleted: false }, 'success')).toBe('pending');
    expect(outcomeOf({ paymentCompleted: true }, 'failed')).toBe('pending');
    expect(outcomeOf({}, 'failed')).toBe('failed');
    expect(outcomeOf({}, null)).toBe('unknown');
  });

  test('shows the amount the server will charge', () => {
    const offer: any = {
      type: 'offer',
      offer: { pricing: { basePrice: 100, partsEstimate: 45, totalPrice: 145 }, serviceOptions: { pickupAvailable: true, pickupCharge: 20 } },
    };
    expect(priceOf(offer, 'drop-off').total).toBe(145);
    expect(priceOf(offer, 'pickup').total).toBe(165);
    const quote: any = { type: 'quotation', quotation: { pricing: { basePrice: 200, partsPrice: 50, serviceCharges: 30 } } };
    expect(priceOf(quote, 'drop-off').total).toBe(250);
    expect(priceOf(quote, 'pickup').total).toBe(280);
  });

  test('a catalog booking keeps its agreed drop-off or pickup', () => {
    const quote: any = { type: 'quotation', quotation: { serviceRequestId: 'r1', serviceDetails: { isPickup: true } } };
    expect(methodsFor(quote)).toEqual(['pickup']);
    expect(methodsFor({ ...quote, quotation: { serviceDetails: { isPickup: true } } })).toEqual(['drop-off', 'pickup']);
  });

  test('asks for contact details and the pickup address', () => {
    const details = { firstName: 'A', lastName: 'B', email: 'a@b.co', phone: '05321234567', address: 'x', city: 'y' };
    expect(checkBuyer(details, 'drop-off', '')).toEqual({});
    expect(checkBuyer({ ...details, email: 'a' }, 'pickup', ' ')).toEqual({ email: 'invalidEmail', pickupAddress: 'required' });
  });
});

describe('parts price', () => {
  test('is price minus discount', () => {
    expect(partsTotal([{ price: 100, discount: 10 }, { price: 50 }])).toBe(140);
  });
});

describe('chat', () => {
  test('a masked message still matches my copy by its id', () => {
    expect(confirmsLocal({ clientId: 'local-1', content: '•••' }, { _id: 'local-1', content: '05321234567' })).toBe(true);
    expect(confirmsLocal({ clientId: 'local-2', content: 'hi' }, { _id: 'local-1', content: 'hi' })).toBe(false);
  });

  test('quotation buttons and total', () => {
    expect(quoteState({ status: 'sent' }).open).toBe(true);
    expect(quoteState({ status: 'viewed', paymentStatus: 'completed' }).open).toBe(false);
    expect(quoteState({ status: 'sent', validUntil: '2020-01-01' }).status).toBe('expired');
    expect(quoteState({ status: 'replaced' }).open).toBe(false);
    expect(quotePrice({ pricing: { basePrice: 200, partsPrice: 50 } }).total).toBe(250);
  });
});

describe('customer booking rules', () => {
  const day = 24 * 60 * 60 * 1000;

  test('close and review once the work is done', () => {
    expect(canClose({ status: 'completed' }, null)).toBe(true);
    expect(canClose({ status: 'in_progress' }, null)).toBe(false);
    expect(canClose({ status: 'completed' }, { status: 'open' })).toBe(false);
    expect(canReview({ status: 'closed' }, null, false)).toBe(true);
    expect(canReview({ status: 'closed' }, null, true)).toBe(false);
  });

  test('a problem can be reported for 7 days after closing', () => {
    const now = Date.now();
    expect(canReport({ status: 'closed', closedAt: new Date(now - 2 * day) }, null, now)).toBe(true);
    expect(canReport({ status: 'closed', closedAt: new Date(now - 8 * day) }, null, now)).toBe(false);
  });

  test('only a dismissed dispute can be raised again', () => {
    expect(canReport({ status: 'completed' }, { status: 'resolved', resolution: { resolutionType: 'no_action' } })).toBe(true);
    expect(canReport({ status: 'completed' }, { status: 'resolved', resolution: { resolutionType: 'refund_full' } })).toBe(false);
    expect(canReport({ status: 'disputed' }, { status: 'resolving' })).toBe(false);
  });
});
