import apiClient from "./client";

export const dietPlanApi = {
  getAll: async () => {
    const res = await apiClient.get("/diet-plan");
    return res.data;
  },

  create: async (payload) => {
    const res = await apiClient.post("/diet-plan", payload);
    return res.data;
  },

  update: async (planId, payload) => {
    const res = await apiClient.patch(`/diet-plan/${planId}`, payload);
    return res.data;
  },

  delete: async (planId) => {
    const res = await apiClient.delete(`/diet-plan/${planId}`);
    return res.data;
  }
};
