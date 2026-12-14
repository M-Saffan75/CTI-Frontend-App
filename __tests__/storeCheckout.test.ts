import { storeReturn } from '../src/roles/Customer/features/Payment/utils/paymentRules';
import { nationalDigits, toTurkishMobile } from '../src/utils/turkey';

const id = '65f0c1a2b3c4d5e6f7a8b9c0';

describe('phone after the fixed +90', () => {
  test('keeps the same 10 digits however the number arrives', () => {
    ['5321234567', '05321234567', '905321234567', '+90 532 123 45 67', '0090 532 123 45 67'].forEach(value =>
      expect(nationalDigits(value)).toBe('5321234567'),
    );
    expect(toTurkishMobile(nationalDigits('0532 123 45 67'))).toBe('+905321234567');
  });

  test('works while typing digit by digit', () => {
    const typed = '905321234567'.split('').reduce((shown, key) => nationalDigits(shown + key), '');
    expect(typed).toBe('5321234567');
  });
});

describe('product payment return page', () => {
  test('recognises where the server sends the customer back', () => {
    expect(storeReturn(`http://localhost:3000/en/checkout?checkout=${id}`)).toBe('done');
    expect(storeReturn(`https://web.example/tr/checkout?type=refurbished&checkout=${id}`)).toBe('done');
    expect(storeReturn('https://web.example/en/orders?payment=error')).toBe('done');
  });

  test('ignores iyzico, bank and callback pages', () => {
    expect(storeReturn(`https://sandbox-cpp.iyzipay.com/en/checkout?checkout=${id}`)).toBeNull();
    expect(storeReturn('http://localhost:8000/api/payments/iyzico/store-callback')).toBeNull();
    expect(storeReturn('https://bank.example/en/checkout?session=1')).toBeNull();
    expect(storeReturn('about:blank')).toBeNull();
  });
});
