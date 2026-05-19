import axios from 'axios';
import Constants from 'expo-constants';

const getHostIp = () => {
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) return '127.0.0.1';
  return hostUri.split(':')[0];
};

const API_BASE_URL = `http://${getHostIp()}:5000`;

export const analyzeText = async (text: string) => {
  const response = await axios.post(`${API_BASE_URL}/predict`, { text });
  return response.data;
};

export const analyzeAudio = async (uri: string) => {
  try {
    const formData = new FormData();
    const uriParts = uri.split('.');
    const fileType = uriParts[uriParts.length - 1];

    // @ts-ignore
    formData.append('audio', {
      uri: uri,
      name: `recording.${fileType}`,
      type: `audio/${fileType}`,
    });

    const response = await axios.post(`${API_BASE_URL}/predict_audio`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  } catch (error: any) {
    console.error("AUDIO_ERROR:", error.response?.data || error.message);
    throw error;
  }
};

