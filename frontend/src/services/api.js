
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5228",
  headers: {
    "Content-Type": "application/json",
  },
});

export const getSensors = async () => {
  const response = await api.get("/sensors");
  return response.data;
};

export const getLatestReading = async (sensorId) => {
  const response = await api.get(
    `/sensors/${sensorId}/readings/latest`
  );
  return response.data;
};

export const getReadings = async (
  sensorId,
  params = {}
) => {
  const response = await api.get(
    `/sensors/${sensorId}/readings`,
    { params }
  );
  return response.data;
};

export const getAlerts = async (params = {}) => {
  const response = await api.get("/alerts", { params });
  return response.data;
};

export default api;
