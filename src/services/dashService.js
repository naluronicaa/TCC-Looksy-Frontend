import api from './api';

export const getDashboardResumo = async () => {
  const response = await api.get('/dashboard/resumo');
  return response.data;
};
