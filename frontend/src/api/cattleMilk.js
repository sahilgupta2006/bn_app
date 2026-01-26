import apiClient from "./client";

export const cattleMilkApi = {
  /**
   * POST milk extraction
   * /api/cattle-milk
   */
  submitMilk: async (payload) => {
    const res = await apiClient.post("/cattle-milk", payload);
    return res.data;
  },

  /**
   * GET milk logs
   * /api/cattle-milk/:tag_id
   */
  getMilkLogs: async (tag_id, params = {}) => {
    const res = await apiClient.get(
      `/cattle-milk/${encodeURIComponent(tag_id)}`,
      { params }
    );
    return res.data;
  },

  /**
   * GET rolling average (last 3)
   * /api/cattle-milk/:tag_id/average
   */
  getAverage: async (tag_id, time_of_day) => {
    const res = await apiClient.get(
      `/cattle-milk/${encodeURIComponent(tag_id)}/average`,
      { params: { time_of_day } }
    );
    return res.data;
  },

  getWeeklyLogs: async (date) => {
    const res = await apiClient.get(
      `/cattle-milk/weekly`, {
        params: {
          date: date
        }
      }
    );

    return res.data;
  }
};
