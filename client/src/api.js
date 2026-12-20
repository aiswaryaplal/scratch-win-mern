import axios from 'axios';

const api = axios.create({
  baseURL: 'https://scratch-win-mern.onrender.com/api'
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('sw_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;