// What a customer can do with a repair booking, matching the backend rules
const DAY = 24 * 60 * 60 * 1000;
export const DISPUTE_WINDOW_DAYS = 7; // backend default (DISPUTE_WINDOW_DAYS)
const OPEN_DISPUTE = ['open', 'under_review', 'pending', 'resolving'];
const DONE = ['completed', 'delivered'];
const ACTIVE = ['pending', 'confirmed', 'repairman_notified', 'scheduled', 'in_progress', 'parts_needed', 'pending_approval', 'quality_check', ...DONE];

export function disputeState(booking: any, dispute: any) {
  const status = String(dispute?.status || '');
  const open = status ? OPEN_DISPUTE.includes(status) : Boolean(booking?.hasDispute || booking?.status === 'disputed');
  // only a dismissed dispute can be raised again
  const final = Boolean(status) && !open && dispute?.resolution?.resolutionType !== 'no_action';
  return { open, final, exists: Boolean(dispute || booking?.hasDispute || booking?.status === 'disputed') };
}

export const canClose = (booking: any, dispute: any) =>
  DONE.includes(String(booking?.status)) && !disputeState(booking, dispute).open;

export const canReview = (booking: any, dispute: any, reviewed: boolean) =>
  [...DONE, 'closed'].includes(String(booking?.status)) && !reviewed && !disputeState(booking, dispute).open;

export function canReport(booking: any, dispute: any, now = Date.now()) {
  const state = disputeState(booking, dispute);
  if (!booking || state.open || state.final) return false;
  if (booking.status === 'closed') {
    return !booking.closedAt || now - new Date(booking.closedAt).getTime() <= DISPUTE_WINDOW_DAYS * DAY;
  }
  return ACTIVE.includes(String(booking.status));
}
