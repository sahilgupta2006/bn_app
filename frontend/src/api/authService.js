import apiClient from "../api/client";

export const authService = {
  login: async () => {
    const res = await apiClient.post("/auth/login");
    return res.data;
  },

  signup: async (role, payload) => {
    const res = await apiClient.post(`/auth/signup/${role}`, payload);
    return res.data;
  },
};
