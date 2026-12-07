import api from './api';

export const getAdminDashboard = () => api.get('/admin/dashboard');

export const getAdminProviders = (params) => api.get('/admin/providers', { params });
export const approveProvider = (id) => api.patch(`/admin/providers/${id}/approve`, {});
export const rejectProvider = (id, reason) => api.patch(`/admin/providers/${id}/reject`, { reason });
export const suspendProvider = (id, reason) => api.patch(`/admin/providers/${id}/suspend`, { reason });

export const getAdminCustomers = () => api.get('/admin/customers');
export const toggleCustomerStatus = (id) => api.patch(`/admin/customers/${id}/toggle-status`, {});

export const deleteAdminCustomer = (id) => api.delete(`/admin/customers/${id}`);

export const getAdminShipments = () => api.get('/admin/shipments');
export const adminUpdateShipment = (id, data) => api.put(`/admin/shipments/${id}`, data);
export const deleteAdminShipment = (id) => api.delete(`/admin/shipments/${id}`);

export const getAdminAnalytics = () => api.get('/admin/analytics');
export const getAdminActivity = () => api.get('/admin/activity');
export const getAdminReportsData = () => api.get('/admin/reports');
export const updateTicketAdmin = (id, data) => api.patch(`/admin/tickets/${id}`, data);
export const updateInquiryAdmin = (id, data) => api.patch(`/admin/inquiries/${id}`, data);

export const getPlatformSettings = () => api.get('/admin/settings');
export const updatePlatformSettings = (data) => api.put('/admin/settings', data);
