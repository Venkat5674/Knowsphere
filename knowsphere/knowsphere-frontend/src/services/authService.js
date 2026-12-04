import apiClient from './apiClient.js';

export async function registerUser({ fullName, email, password }) {
  const response = await apiClient.post('/auth/register', { fullName, email, password });
  return response.data?.data ?? null;
}

export async function loginUser({ email, password }) {
  const response = await apiClient.post('/auth/login', { email, password });
  return response.data?.data ?? null;
}

export async function logoutUser() {
  await apiClient.post('/auth/logout');
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me');
  return response.data?.data ?? null;
}
