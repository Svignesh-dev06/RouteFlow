import api from './api';

export const exportShipmentsCSV = (params) => api.get('/export/shipments/export', { params, responseType: 'blob' });