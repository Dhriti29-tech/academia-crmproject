import api from './axios';

export const logInteraction = async (data) => {
  const response = await api.post('/interactions', data);
  return response.data;
};
