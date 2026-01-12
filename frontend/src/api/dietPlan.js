import apiClient from "./client";

export const dietPlanApi = {
  getAll: async () => {
    const res = await apiClient.get("/diet-plans");
    return res.data;
  },

  create: async (payload) => {
    const res = await apiClient.post("/diet-plans", payload);
    return res.data;
  },

  update: async (planId, payload) => {
    const res = await apiClient.patch(`/diet-plans/${planId}`, payload);
    return res.data;
  },

  delete: async (planId) => {
    const res = await apiClient.delete(`/diet-plans/${planId}`);
    return res.data;
  }
};
