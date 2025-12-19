// api/doctors.js
import apiClient from "./client";

export const doctorApi = {
  getMe: async () => {
    const res = await apiClient.get("/doctors/me");
    return res.data;
  },

  updateMe: async (payload) => {
    const res = await apiClient.patch("/doctors/me", payload);
    return res.data;
  },

  deleteMe: async () => {
    const res = await apiClient.delete("/doctors/me");
    return res.data;
  },
};
