import apiClient from './apiClient.js';

export async function createConversation(title = '') {
  const payload = title.trim() ? { title: title.trim() } : {};
  const response = await apiClient.post('/conversations', payload);
  return response.data?.data ?? null;
}

export async function listConversations() {
  const response = await apiClient.get('/conversations');
  return response.data?.data ?? [];
}

export async function getConversation(conversationId) {
  const response = await apiClient.get(`/conversations/${conversationId}`);
  return response.data?.data ?? null;
}

export async function deleteConversation(conversationId) {
  await apiClient.delete(`/conversations/${conversationId}`);
}
