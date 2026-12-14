import apiClient from '@/services/apiClient';
import { getCurrentLanguage } from '@/i18n/locale';

// Marketplace and refurbished orders: the card is typed on the iyzico page only,
// and the server creates the order after iyzico confirms the payment.

export interface StoreCheckoutBody {
  shippingAddress: {
    fullName: string;
    phone: string;
    country: string;
    countryCode: string;
    state?: string;
    stateCode?: string;
    city: string;
    area: string;
    addressLine: string;
    postalCode?: string;
  };
  // a cart checkout sends cartId (and sellerId for a marketplace seller), Buy Now sends items
  cartId?: string;
  sellerId?: string;
  items?: Array<{ productId: string; variantId?: string; quantity: number }>;
}

export type StoreStatus = 'completed' | 'failed' | 'verifying' | 'refunded' | 'on_hold';

const base = (refurbished: boolean) =>
  refurbished ? '/refurbished/orders/checkout' : '/e-commerce/orders/checkout';

// POST .../orders/checkout/init
export async function initStoreCheckout(refurbished: boolean, body: StoreCheckoutBody) {
  const res = await apiClient.post(`${base(refurbished)}/init`, { ...body, locale: getCurrentLanguage() });
  const data = res.data?.data || {};
  return {
    message: String(res.data?.message || ''),
    alreadyPaid: Boolean(data.alreadyPaid),
    checkoutId: String(data.checkoutId || ''),
    amount: Number(data.amount) || 0,
    paymentPageUrl: String(data.paymentPageUrl || ''),
  };
}

// GET .../orders/checkout/:id. The server asks iyzico again if the result is still open.
export async function getStoreCheckout(refurbished: boolean, checkoutId: string) {
  const res = await apiClient.get(`${base(refurbished)}/${checkoutId}`);
  return {
    status: (res.data?.data?.status || 'verifying') as StoreStatus,
    orderNo: String(res.data?.data?.order?.orderNo || ''),
  };
}
