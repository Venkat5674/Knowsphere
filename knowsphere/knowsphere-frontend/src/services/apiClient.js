import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverPayload = error.response?.data;
    const normalizedError = {
      status: error.response?.status ?? 0,
      code: serverPayload?.code || (error.code === 'ECONNABORTED' ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR'),
      message:
        serverPayload?.message ||
        (error.response
          ? 'The server could not complete your request.'
          : 'Unable to reach the KnowSphere API server.'),
      fieldErrors: serverPayload?.fieldErrors || null,
    };

    return Promise.reject(normalizedError);
  }
);

export default apiClient;
