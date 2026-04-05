import axios from 'axios';

const API_BASE = 'http://localhost:8000';

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  }
});

export const predictDisease = async (imageFile) => {
  const formData = new FormData();
  formData.append('file', imageFile);
  
  try {
    const response = await axios.post(`${API_BASE}/predict`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

export const getTreatmentAdvice = async (disease, fruit, severity) => {
  try {
    const response = await apiClient.post('/api/treatment', {
      disease,
      fruit,
      severity
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

export const getChatResponse = async (message, context) => {
  try {
    const response = await apiClient.post('/api/chat', {
      message,
      context
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

export const getWeatherForecast = async (lat, lon) => {
  try {
    const response = await apiClient.get('/api/weather', {
      params: { lat, lon }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};
