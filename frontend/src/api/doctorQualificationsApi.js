// api/doctorQualifications.js
import apiClient from "./client";

export const doctorQualificationsApi = {
  create: async (payload) => {
    const res = await apiClient.post(
      "/doctors-qualifications",
      payload
    );
    return res.data;
  },

  getAll: async () => {
    const res = await apiClient.get("/doctors-qualifications");
    return res.data;
  },

  update: async (id, payload) => {
    const res = await apiClient.patch(
      `/doctors-qualifications/${id}`,
      payload
    );
    return res.data;
  },

  delete: async (id) => {
    const res = await apiClient.delete(
      `/doctors-qualifications/${id}`
    );
    return res.data;
  },
};
