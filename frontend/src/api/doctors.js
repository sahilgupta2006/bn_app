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

  getNearby: async ({distKm, lat, lng}) => {
    const res = await apiClient.get( `/doctors/nearby/${distKm}`, 
      {
        params: {
          lat: lat,
          lng: lng
        }
      }
    );

    return res.data;
  }
};
