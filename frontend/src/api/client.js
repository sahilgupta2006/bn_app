import axios from "axios";
import auth from "@react-native-firebase/auth";

const apiClient = axios.create({
<<<<<<< HEAD
  baseURL: "https://90b5-152-59-185-89.ngrok-free.app/api",
=======
  baseURL: "https://05696d316dc1.ngrok-free.app/api",
>>>>>>> 01e410699968b4e329b125af4a92fe823c422f78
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
      error: error.response?.data?.error || "UNKNOWN_ERROR",
    };
    return Promise.reject(normalizedError);
  }
);

export default apiClient;
