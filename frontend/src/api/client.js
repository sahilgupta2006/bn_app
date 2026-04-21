import axios from "axios";
import auth from "@react-native-firebase/auth";

const apiClient = axios.create({
  baseURL: "https://51b3-152-59-185-126.ngrok-free.app/api",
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
    const normalizedError = {
      status: error.response?.status,
      error: error.response?.data?.error || "Could not reach the server",
    };
    return Promise.reject(normalizedError);
  }
);

export default apiClient;
