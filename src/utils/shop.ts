import AuthService from '@/services/authService';

// The backend accepts orders from customers only, so a repairman is not shown the shop
export const canShop = () => String(AuthService.getCachedRole() || '').toLowerCase() !== 'repairman';
