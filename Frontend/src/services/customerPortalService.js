import api from './api';

export const getCustomerDashboard = () => api.get('/customer/dashboard');
export const getAvailableProviders = () => api.get('/customer/providers');

export const getMyShipments = (params) => api.get('/customer/shipments', { params });
export const getMyShipmentById = (id) => api.get(`/customer/shipments/${id}`);
export const bookShipment = (data) => api.post('/customer/shipments', data);
export const cancelMyShipment = (id, reason) => api.patch(`/customer/shipments/${id}/cancel`, { reason });

export const getMyAddresses = () => api.get('/customer/addresses');
export const createMyAddress = (data) => api.post('/customer/addresses', data);
export const updateMyAddress = (id, data) => api.put(`/customer/addresses/${id}`, data);
export const deleteMyAddress = (id) => api.delete(`/customer/addresses/${id}`);

export const getMyProfile = () => api.get('/customer/profile');
export const updateMyProfile = (data) => api.put('/customer/profile', data);

export const uploadMyProfileImage = (formData) =>
  api.post('/customer/profile/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

export const getMyTickets = () => api.get('/customer/support');
export const createMyTicket = (data) => api.post('/customer/support', data);
export const replyToMyTicket = (id, message) => api.post(`/customer/support/${id}/reply`, { message });

export const getCustomerQuotations = () => api.get('/customer/quotations');
export const requestQuotation = (data) => api.post('/customer/quotations', data);
export const acceptQuotation = (id) => api.patch(`/customer/quotations/${id}/accept`);
export const declineQuotationCustomer = (id) => api.patch(`/customer/quotations/${id}/decline`);
