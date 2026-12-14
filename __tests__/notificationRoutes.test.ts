import { getNotificationAction } from '../src/features/Notifications/utils/notificationDetails';

const open = (role: string, type: string, link: string) => {
  const navigate = jest.fn();
  getNotificationAction(role, { type, data: { link } } as any)?.run({ navigate });
  return navigate.mock.calls[0];
};

describe('notifications that carry only a website link', () => {
  const id = '64b0c0c0c0c0c0c0c0c0c0c0';

  test('seller order status opens that order', () => {
    expect(open('seller', 'ecom_order_status', `/seller/order/${id}`)).toEqual(['SellerOrderDetail', { orderId: id }]);
  });

  test('return updates open the returns screen', () => {
    expect(open('seller', 'ecom_return_status', '/seller/returns')).toEqual(['ReturnRequests']);
  });

  test('profile and customer delivery notifications open', () => {
    expect(open('seller', 'seller_kyc', '/seller/profile')).toEqual(['Profile']);
    expect(open('customer', 'order_delivered', `/orders/${id}`)).toEqual(['Orders']);
  });

  test('website only things have no button', () => {
    expect(getNotificationAction('seller', { type: 'refurbished_product_status', data: {} } as any)).toBeNull();
  });
});
