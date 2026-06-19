import apiClient from "./client";

export const cattleApi = {
  /**
   * GET all cattles owned by current owner
   * GET /api/owners/me/cattles
   */
  getMyCattles: async (limit = 20, offset = 0) => {
    const res = await apiClient.get("/owners/me/cattles", {
      params: { limit, offset }
    });
    return res.data;
  },

  /**
   * OWN / CREATE a cattle
   * POST /api/own-cattles/:tag_id
   */
  ownCattle: async (tag_id, payload) => {
    const res = await apiClient.post(
      `/own-cattles/${encodeURIComponent(tag_id)}`,
      payload
    );
    return res.data;
  },

  /**
   * DISOWN a cattle
   * POST /api/disown-cattles/:tag_id
   */
  disownCattle: async (tag_id) => {
    const res = await apiClient.post(
      `/disown-cattles/${encodeURIComponent(tag_id)}`
    );
    return res.data;
  },

  /**
   * DELETE a cattle permanently (admin / hard delete)
   * DELETE /api/cattles/:tag_id
   */
  deleteCattle: async (tag_id) => {
    const res = await apiClient.delete(
      `/cattles/${encodeURIComponent(tag_id)}`
    );
    return res.data;
  },

  updateCattle: async (tag_id, payload) => {
    const res = await apiClient.patch(`/cattles/${tag_id}`, payload);
    return res.data;
    },


  /**
   * UPDATE cattle details
   * PATCH /api/cattles/:tag_id
   */
  updateCattle: async (tag_id, payload) => {
    const res = await apiClient.patch(
      `/cattles/${encodeURIComponent(tag_id)}`,
      payload
    );
    return res.data;
  },

  /**
   * GET cattle by tag
   * GET /api/cattles/:tag_id
   */
  getByTag: async (tag_id) => {
    const res = await apiClient.get(
      `/cattles/${encodeURIComponent(tag_id)}`
    );
    return res.data;
  },
};
