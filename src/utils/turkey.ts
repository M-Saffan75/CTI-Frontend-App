// The platform works only in Turkey. Same rules as the backend (utils/turkey.js, sellerProfileValidation.js).
const digitsOnly = (phone: string) => String(phone || '').replace(/[\s()-]/g, '');

// "+905551234567" for any spelling of a Turkish mobile number, or null
export function toTurkishMobile(phone: string): string | null {
  const match = digitsOnly(phone).match(/^(?:\+90|0090|90|0)?(5\d{9})$/);
  return match ? `+90${match[1]}` : null;
}

// A store phone may also be a landline or a company number
export const isTurkishPhone = (phone: string) =>
  /^(?:\+90|0090|90|0)?[2-58]\d{9}$/.test(digitsOnly(phone));
