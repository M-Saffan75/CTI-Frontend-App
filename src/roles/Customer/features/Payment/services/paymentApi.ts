import apiClient from '@/services/apiClient';
import { getCurrentLanguage } from '@/i18n/locale';

// One repair payment is either for an offer on a posted job, or for a quotation sent in a chat
export type PayTarget = { jobId: string; offerId: string } | { quotationId: string };

export interface PaymentData {
  type: 'offer' | 'quotation';
  offer?: any;
  job?: any;
  quotation?: any;
  repairmanProfile?: { name?: string; shopName?: string };
  paymentCompleted?: boolean;
  bookingCompleted?: boolean;
}

export interface BuyerDetails {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
}

export interface CheckoutBody {
  userDetails: BuyerDetails;
  isPickup: boolean;
  isPickUp: boolean;
  pickupAddress?: string;
  pickUpAddress?: string;
  serviceType?: 'drop-off' | 'pickup' | 'home-service';
}

// GET /customer/payments
export async function getPaymentData(target: PayTarget): Promise<PaymentData> {
  const res = await apiClient.get('/customer/payments', { params: target });
  return res.data.data;
}

// POST /customer/payments/checkout/init. Opens the Iyzico hosted form; the server never sees the card.
export async function initCheckout(target: PayTarget, body: CheckoutBody) {
  const res = await apiClient.post(
    '/customer/payments/checkout/init',
    { ...body, country: 'Turkey', locale: getCurrentLanguage() },
    { params: target },
  );
  return {
    message: String(res.data?.message || ''),
    alreadyPaid: Boolean(res.data?.data?.alreadyPaid),
    paymentPageUrl: String(res.data?.data?.paymentPageUrl || ''),
  };
}
