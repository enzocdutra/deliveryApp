import axios from "axios";

// URL do backend
const API_URL = (import.meta.env.VITE_API_URL || "https://deliveryapp-production-cdb3d9bc.up.railway.app").replace(/\/$/, "");

// Função para pegar o token salvo
const getToken = () => localStorage.getItem("token");
const operatorHeaders = () => ({ Authorization: `Bearer ${getToken()}` });

export const getCampaign = async (signal) =>
  (await axios.get(`${API_URL}/promocoes`, { signal, timeout: 10000 })).data;
export const campaignBannerUrl = (size, version) => `${API_URL}/promocoes/banner/${size}?v=${version}`;
export const getCampaignAdmin = async () =>
  (await axios.get(`${API_URL}/promocoes/admin`, { headers: operatorHeaders() })).data;
export const previewCampaign = async (settings, signal) =>
  (await axios.post(`${API_URL}/promocoes/admin/preview`, settings, { headers: operatorHeaders(), signal })).data;
export const saveCampaign = async (settings) =>
  (await axios.put(`${API_URL}/promocoes/admin`, settings, { headers: operatorHeaders() })).data;
export const quoteOrder = async (lines, signal) =>
  (await axios.post(`${API_URL}/pedidos/cotacao`, { lines }, { timeout: 10000, signal })).data;
export const prepareOrder = async (body) =>
  (await axios.post(`${API_URL}/pedidos/preparar`, body, { timeout: 10000 })).data;
export const getOrderReference = async (reference) =>
  (await axios.get(`${API_URL}/pedidos/referencia/${encodeURIComponent(reference)}`, { headers: operatorHeaders() })).data;

// ================== AUTH ==================

// Registrar usuário
export const registerUser = async (username, password) => {
  const response = await axios.post(`${API_URL}/auth/register`, { username, password });
  return response.data;
};

// Login
export const loginUser = async (username, password) => {
  const response = await axios.post(`${API_URL}/auth/login`, { username, password });
  return response.data; // { token }
};
// verificar token
export const verifyToken = async (token) => {
  const res = await axios.get(`${API_URL}/auth/verify`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
};
// ================== PRODUTOS ==================

// Listar produtos
export const getProdutos = async (signal) => {
  const response = await axios.get(`${API_URL}/produtos/`, {
    signal,
    timeout: 20000,
  });
  return response.data;
};

export const getCardapio = async (signal) => {
  const { data } = await axios.get(`${API_URL}/produtos/`, {
    params: { visual: 'urls' }, signal, timeout: 15000,
  });
  return data.map(product => ({
    ...product,
    imagem: product.imagem?.startsWith('/produtos/') ? `${API_URL}${product.imagem}` : product.imagem,
  }));
};

// Buscar produto por ID
export const getProduto = async (id) => {
  const response = await axios.get(`${API_URL}/produtos/${id}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  return response.data;
};

// Criar produto - CORRIGIDO (removido /create)
export const createProduto = async (produto) => {
  const response = await axios.post(`${API_URL}/produtos/`, produto, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  return response.data;
};

// Atualizar produto - CORRIGIDO (mantido igual, está correto)
export const updateProduto = async (id, produto) => {
  const response = await axios.put(`${API_URL}/produtos/${id}`, produto, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  return response.data;
};

// Alterar disponibilidade no cardápio
export const updateProdutoStatus = async (id, ativo) => {
  const response = await axios.patch(`${API_URL}/produtos/${id}/status`, { ativo }, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  return response.data;
};

// Deletar produto
export const deleteProduto = async (id) => {
  const response = await axios.delete(`${API_URL}/produtos/${id}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  return response.data;
};

// Listar produtos por categoria - CORRIGIDO (ajustado o path)
export const getProdutosByCategoria = async (categoria) => {
  const response = await axios.get(`${API_URL}/produtos/categoria/${categoria}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  return response.data;
};
