// The backend stores working hours as "9:00 AM"; the form uses 24 hour "09:00"
export function to24(value?: string): string {
  const text = String(value || '').trim();
  const match = text.match(/^(0?[1-9]|1[0-2]):([0-5]\d) (AM|PM)$/i);
  if (!match) return text;
  const hour = (Number(match[1]) % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  return `${String(hour).padStart(2, '0')}:${match[2]}`;
}

export function to12(value: string): string {
  const match = value.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return value;
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? 'AM' : 'PM'}`;
}
