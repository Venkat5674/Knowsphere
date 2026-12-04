import apiClient from './apiClient.js';

export async function fetchDashboardStats() {
  const response = await apiClient.get('/dashboard/stats');
  return response.data?.data ?? null;
}

export async function fetchRecentDocuments(limit = 5) {
  const response = await apiClient.get('/dashboard/recent-documents', { params: { limit } });
  return response.data?.data ?? [];
}

export async function fetchRecentConversations(limit = 5) {
  const response = await apiClient.get('/dashboard/recent-conversations', { params: { limit } });
  return response.data?.data ?? [];
}
