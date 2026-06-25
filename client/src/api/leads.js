import api from './axios';

export const getLeadsStats = async () => {
  const response = await api.get('/leads/stats');
  return response.data;
};

export const getLeads = async (params) => {
  const response = await api.get('/leads', { params });
  return response.data;
};

export const updateLeadStatus = async (id, status) => {
  const response = await api.put(`/leads/${id}`, { status });
  return response.data;
};

export const createLead = async (data) => {
  const response = await api.post('/leads', data);
  return response.data;
};

export const deleteLead = async (id) => {
  const response = await api.delete(`/leads/${id}`);
  return response.data;
};

export const updateLead = async (id, data) => {
  const response = await api.put(`/leads/${id}`, data);
  return response.data;
};

export const getLeadById = async (id) => {
  const response = await api.get(`/leads/${id}`);
  return response.data;
};

export const regenerateLeadAI = async (id) => {
  const response = await api.post(`/leads/${id}/regenerate-ai`);
  return response.data;
};
