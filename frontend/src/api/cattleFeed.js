import apiClient from "./client";

export const cattleFeedApi = {
  /**
   * GET feed logs
   * /api/cattle-feed/:tag_id
   */
  getFeedLogs: async (tag_id, params = {}) => {
    const res = await apiClient.get(
      `/cattle-feed/${encodeURIComponent(tag_id)}`,
      { params }
    );
    return res.data;
  },

  /**
   * POST feed logs (bulk)
   * /api/cattle-feed
   */
  submitFeedLogs: async (payload) => {
    const res = await apiClient.post("/cattle-feed", payload);
    return res.data;
  },

  getWeeklyLogs: async (date) => {
    const res = await apiClient.get(
      `/cattle-feed/weekly`, {
        params: {
          date: date
        }
      }
    );

    return res.data;
  }
};
