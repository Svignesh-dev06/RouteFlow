import api from './api';

export const uploadDeliveryProof = (id, formData) => api.post(`/delivery-proof/${id}/delivery-proof`, formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
});

export const getDeliveryProof = (id) => api.get(`/delivery-proof/${id}/delivery-proof`);
export const downloadDeliveryProof = (id) => api.get(`/delivery-proof/${id}/delivery-proof/file`, {
  responseType: 'blob',
});