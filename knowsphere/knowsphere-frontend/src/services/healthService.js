import apiClient from './apiClient.js';

export async function fetchSystemHealth() {
  const response = await apiClient.get('/health');
  return response.data?.data ?? null;
}

export async function fetchLiveness() {
  const response = await apiClient.get('/health/live');
  return response.data?.data ?? null;
}
