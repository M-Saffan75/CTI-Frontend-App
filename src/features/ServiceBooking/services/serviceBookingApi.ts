import apiClient from '@/services/apiClient';

export type TimeWindow = 'morning' | 'afternoon' | 'evening';
export type Delivery = 'drop-off' | 'pickup';
export type RequestStatus =
  | 'requested'
  | 'accepting'
  | 'accepted'
  | 'rejected'
  | 'cancelled'
  | 'expired'
  | 'payment_expired'
  | 'booked';
export type RequestGroup = 'open' | 'new' | 'accepted' | 'booked' | 'closed';

export interface ServiceRepairman {
  _id: string;
  name?: string;
  repairmanProfile?: { shopName?: string; profilePhoto?: string; rating?: number; totalReviews?: number };
}

// GET /public/repairman-services
export interface CatalogService {
  _id: string;
  title: string;
  description?: string;
  city?: string;
  pricing?: { total?: number; currency?: string };
  brand?: { name?: string } | null;
  model?: { name?: string } | null;
  repairman?: ServiceRepairman;
  pickupAvailable?: boolean;
  canBook?: boolean;
}

// GET /service-requests/mine (customer) and /incoming (repairman)
export interface ServiceRequest {
  _id: string;
  status: RequestStatus;
  service?: { title?: string; brandId?: { name?: string } | null; modelId?: { name?: string } | null; pricing?: { total?: number; currency?: string } };
  total?: number;
  delivery: Delivery;
  pickupAddress?: string;
  preferredDate: string;
  timeWindow: TimeWindow;
  note?: string;
  respondBy?: string;
  payBy?: string;
  response?: {
    scheduledDate?: string;
    timeWindow?: TimeWindow;
    pickupCharge?: number;
    dropoffAddress?: string;
    note?: string;
    rejectionReason?: string;
  };
  chatId?: string;
  quotationId?: string;
  bookingId?: string;
  closedReason?: string;
  customerId?: { _id?: string; name?: string; profilePicture?: string };
  repairmanId?: ServiceRepairman;
}

export async function fetchServices(params: { page: number; search?: string }) {
  const res = await apiClient.get('/public/repairman-services', { params: { ...params, limit: 12 } });
  return {
    items: (res.data?.data || []) as CatalogService[],
    totalPages: Number(res.data?.pagination?.pages || 1),
    totalItems: Number(res.data?.pagination?.total || 0),
  };
}

export async function fetchService(id: string): Promise<CatalogService> {
  const res = await apiClient.get(`/public/repairman-services/${id}`);
  return res.data.data;
}

export async function createServiceRequest(body: {
  serviceId: string;
  delivery: Delivery;
  pickupAddress?: string;
  preferredDate: string;
  timeWindow: TimeWindow;
  note?: string;
}): Promise<string> {
  const res = await apiClient.post('/service-requests', body);
  return String(res.data?.message || '');
}

export async function fetchRequests(role: 'customer' | 'repairman', params: { page: number; status: RequestGroup }) {
  const res = await apiClient.get(`/service-requests/${role === 'repairman' ? 'incoming' : 'mine'}`, {
    params: { ...params, limit: 10 },
  });
  return {
    items: (res.data?.data || []) as ServiceRequest[],
    totalPages: Number(res.data?.pagination?.pages || 1),
    totalItems: Number(res.data?.pagination?.total || 0),
    extra: (res.data?.stats || {}) as Partial<Record<RequestGroup, number>>,
  };
}

const action = async (id: string, name: 'cancel' | 'accept' | 'reject', body?: object): Promise<string> => {
  const res = await apiClient.post(`/service-requests/${id}/${name}`, body || {});
  return String(res.data?.message || '');
};

export const cancelServiceRequest = (id: string) => action(id, 'cancel');
export const rejectServiceRequest = (id: string, reason: string) => action(id, 'reject', { reason });
export const acceptServiceRequest = (
  id: string,
  body: { scheduledDate: string; timeWindow: TimeWindow; pickupCharge?: number; dropoffAddress?: string; note?: string },
) => action(id, 'accept', body);
