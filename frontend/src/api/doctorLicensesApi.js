// api/doctorLicenses.js
import apiClient from "./client";

export const doctorLicensesApi = {
  /**
   * Create a license
   * type: "VD" | "AIT" | "VP"
   */
  create: async (payload) => {
    const res = await apiClient.post("/doctor-licenses", payload);
    return res.data;
  },

  /**
   * Get licenses
   * Optional filters:
   *  - types: ["VD", "AIT"]
   *  - status: "PENDING" | "VERIFIED" | "REJECTED"
   */
  getAll: async ({ types, status } = {}) => {
    const params = {};

    if (types?.length) {
      params.types = types.join(",");
    }
    if (status) {
      params.status = status;
    }

    const res = await apiClient.get("/doctor-licenses", { params });
    return res.data;
  },

  /**
   * Update license by type
   */
  update: async (type, payload) => {
    const res = await apiClient.patch(
      `/doctor-licenses/${type}`,
      payload
    );
    return res.data;
  },

  /**
   * Delete license by type
   */
  delete: async (type) => {
    const res = await apiClient.delete(`/doctor-licenses/${type}`);
    return res.data;
  },
};
