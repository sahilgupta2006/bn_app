import apiClient from "../api/client";
import messaging from "@react-native-firebase/messaging";

async function getFcmToken() {
  const token = await messaging().getToken();
  return token;
}

export const authService = {
  login: async () => {
    const token = await getFcmToken();

    const res = await apiClient.post("/auth/login", {
      fcm_token: token
    });
    return res.data;
  },

  signup: async (role, payload) => {
    const token = await getFcmToken();
    payload.fcm_token = token;

    const res = await apiClient.post(`/auth/signup/${role}`, payload);
    return res.data;
  },

  updateFcm: async (payload) => {
    const res = await apiClient.post("/auth/update-fcm", payload);
    return res.data;
  }
};
