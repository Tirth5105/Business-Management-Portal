// This file sets up ONE axios instance that the whole app uses to talk
// to our backend. We configure it once here instead of repeating the
// base URL and headers in every single component.

import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5001/api',
});

// This is a "request interceptor" — it runs automatically before every
// single request this instance makes. Its job here: if we have a login
// token saved, attach it to the request so protected routes accept us.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
