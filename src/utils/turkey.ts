// The platform works only in Turkey. Same rules as the backend (utils/turkey.js, sellerProfileValidation.js).
const digitsOnly = (phone: string) => String(phone || '').replace(/[\s()-]/g, '');

// "+905551234567" for any spelling of a Turkish mobile number, or null
export function toTurkishMobile(phone: string): string | null {
  const match = digitsOnly(phone).match(/^(?:\+90|0090|90|0)?(5\d{9})$/);
  return match ? `+90${match[1]}` : null;
}

// The digits typed after a fixed +90, however the number was typed, pasted or saved.
// No Turkish number starts with 0 or 9, so a leading 0 or 90 is only a prefix.
export const nationalDigits = (phone: string) =>
  String(phone || '')
    .replace(/\D/g, '')
    .replace(/^0+/, '')
    .replace(/^90/, '')
    .replace(/^0+/, '')
    .slice(0, 10);

// A store phone may also be a landline or a company number
export const isTurkishPhone = (phone: string) =>
  /^(?:\+90|0090|90|0)?[2-58]\d{9}$/.test(digitsOnly(phone));
