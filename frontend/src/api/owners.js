import apiClient from "./client";

/**
 * GET /api/owners/me
 * Returns logged-in owner's profile + stats
 */
export const ownerApi = {
  getMe: async () => {
    const res = await apiClient.get("/owners/me");
    return res.data;
  },
  updateMe: async (payload) => {
    const res = await apiClient.patch("/owners/me", payload);
    return res.data;
    },

};
