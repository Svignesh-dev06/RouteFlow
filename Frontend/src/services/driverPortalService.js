import api from './api';

export const getDriverDashboard = () => api.get('/driver/dashboard');
export const getDriverTrips = (params) => api.get('/driver/trips', { params });
export const getDriverTripById = (id) => api.get(`/driver/trips/${id}`);
export const updateDriverTripStatus = (id, data) => api.patch(`/driver/trips/${id}/status`, data);
export const uploadDriverDeliveryProof = (id, formData) =>
  api.post(`/driver/trips/${id}/delivery-proof`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
export const getDriverProfile = () => api.get('/driver/profile');
export const updateDriverProfile = (data) => api.put('/driver/profile', data);
export const uploadDriverProfileImage = (formData) =>
  api.post('/driver/profile/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
