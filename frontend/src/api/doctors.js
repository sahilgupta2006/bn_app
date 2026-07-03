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

  getNearby: async ({distKm, lat, lng, limit = 20, offset = 0}) => {
    const res = await apiClient.get( `/doctors/nearby/${distKm}`, 
      {
        params: {
          lat: lat,
          lng: lng,
          limit,
          offset
        }
      }
    );

    return res.data;
  },

  searchDoctor: async ({doctorName, categories, limit = 20, offset = 0}) => {
    const res = await apiClient.get(`/doctors/search`,
      {
        params: {
          categories: categories.join(","),
          name: doctorName,
          limit,
          offset
        }
      }
    );

    return res.data;
  },

  getFavoriteDoctors: async (limit = 20, offset = 0) => {
    const res = await apiClient.get("/doctors/fav", {
      params: { limit, offset }
    });
    return res.data;
  },

  getAllDoctors: async (limit = 20, offset = 0) => {
    const res = await apiClient.get("/doctors/all", {
      params: { limit, offset }
    });
    return res.data;
  }
};
