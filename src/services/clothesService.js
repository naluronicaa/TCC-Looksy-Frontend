import api from './api';

export const listarRoupas = async () => {
  const response = await api.get('/roupas');
  return response.data;
};

export const listarRoupasRecentes = async () => {
  const response = await api.get('/roupas/recentes');
  return response.data;
};

export const cadastrarRoupa = async (data) => {
  const response = await api.post('/roupas', data);
  return response.data;
};

export const atualizarRoupa = async (roupaId, data) => {
  const payload = Object.fromEntries(
    Object.entries(data || {}).filter(([, v]) => v !== undefined)
  );
  const response = await api.patch(`/roupas/${roupaId}`, payload);
  return response.data; 
};

export const marcarRecusadasPorTexto = async (texto_sugestao) => {
  const response = await api.post('/roupas/marcar-recusadas', { texto_sugestao });
  return response.data;
};

export const deletarRoupa = async (roupaId) => {
  const response = await api.delete(`/roupas/${roupaId}`);
  return response.data;
};

export const verificarTemRoupas = async () => {
  const response = await api.get('/roupas/tem');
  return response.data; 
};