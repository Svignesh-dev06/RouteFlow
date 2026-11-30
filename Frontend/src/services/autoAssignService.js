import api from './api';

export const getAutoAssignOptions = (shipmentId) => api.get(`/auto-assign/shipments/${shipmentId}/auto-assign-options`);
export const autoAssignShipment = (shipmentId, data) => api.post(`/auto-assign/shipments/${shipmentId}/auto-assign`, data);