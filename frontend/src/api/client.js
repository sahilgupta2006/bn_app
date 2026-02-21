import axios from "axios";
import auth from "@react-native-firebase/auth";

const apiClient = axios.create({
  baseURL: "https://88ba-152-59-187-144.ngrok-free.app/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// REQUEST: attach Firebase JWT
apiClient.interceptors.request.use(
  async (config) => {
    const user = auth().currentUser;
    if (user) {
      const token = await user.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// RESPONSE: normalize backend errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API Error Debug:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
      config: error.config?.url
    });
    const normalizedError = {
      status: error.response?.status,
      error: error.response?.data?.error || "UNKNOWN_ERROR",
    };
    return Promise.reject(normalizedError);
  }
);

export default apiClient;
