import api from './api';

export const getPublicStats = () => api.get('/public/stats');
export const trackShipmentPublic = (trackingId) => api.get(`/public/track/${encodeURIComponent(trackingId)}`);
export const getPublicProviders = () => api.get('/public/providers');
export const submitContactInquiry = (data) => api.post('/public/contact', data);
