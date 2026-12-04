import apiClient from './apiClient.js';

export async function sendChatMessage(conversationId, { question, documentIds = [] }) {
  const response = await apiClient.post(
    `/chat/${conversationId}/messages`,
    { question, documentIds },
    { timeout: 90000 }
  );
  return response.data?.data ?? null;
}

export async function getChatMessages(conversationId) {
  const response = await apiClient.get(`/chat/${conversationId}/messages`);
  return response.data?.data ?? [];
}

export async function clearChatMessages(conversationId) {
  await apiClient.delete(`/chat/${conversationId}/messages`);
}
