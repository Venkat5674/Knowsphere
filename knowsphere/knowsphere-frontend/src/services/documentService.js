import apiClient from './apiClient.js';

export async function uploadDocument(file, onProgress) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
    onUploadProgress: (event) => {
      if (typeof onProgress === 'function' && event.total) {
        const percent = Math.round((event.loaded * 100) / event.total);
        onProgress(percent);
      }
    },
  });
  return response.data?.data ?? null;
}

export async function listDocuments(search = '') {
  const params = search.trim() ? { search: search.trim() } : {};
  const response = await apiClient.get('/documents', { params });
  return response.data?.data ?? [];
}

export async function getDocument(documentId) {
  const response = await apiClient.get(`/documents/${documentId}`);
  return response.data?.data ?? null;
}

export async function deleteDocument(documentId) {
  await apiClient.delete(`/documents/${documentId}`);
}

export async function retryDocument(documentId) {
  const response = await apiClient.post(`/documents/${documentId}/retry`);
  return response.data?.data ?? null;
}
