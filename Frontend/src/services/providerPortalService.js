import api from './api';

export const getProviderProfile = () => api.get('/provider/profile');
export const updateProviderProfile = (data) => api.put('/provider/profile', data);

export const uploadProviderProfileImage = (formData) =>
  api.post('/provider/profile/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

export const getProviderDashboard = () => api.get('/provider/dashboard');
export const getIncomingRequests = () => api.get('/provider/requests');
export const acceptShipmentRequest = (id) => api.patch(`/provider/requests/${id}/accept`, {});
export const rejectShipmentRequest = (id, reason) => api.patch(`/provider/requests/${id}/reject`, { reason });

export const getProviderShipments = (params) => api.get('/provider/shipments', { params });
export const updateProviderShipment = (id, data) => api.patch(`/provider/shipments/${id}`, data);
export const getProviderAnalytics = () => api.get('/provider/analytics');

export const getProviderQuotations = () => api.get('/provider/quotations');
export const submitProviderQuote = (id, data) => api.patch(`/provider/quotations/${id}/quote`, data);
export const declineQuotationProvider = (id, reason) => api.patch(`/provider/quotations/${id}/decline`, { reason });
