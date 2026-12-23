import axios from "axios";

const TOKEN_KEY = "task-manager-token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const errorMessage = (error) => {
  const data = error.response?.data;
  if (data?.errors?.length) return data.errors.map((item) => item.message).join(". ");
  return data?.message ?? "Could not reach the server. Check your connection and try again.";
};

export default api;
