import apiClient from "./client";

export const uploadApi = {
  /**
   * Upload profile photo
   * POST /api/uploads/profile-photo
   */
  uploadProfilePhoto: async (photo) => {
    const formData = new FormData();

    formData.append("photo", {
      uri: photo.uri,
      name: photo.fileName || "profile.jpg",
      type: photo.type || "image/jpeg",
    });

    const res = await apiClient.post(
      "/uploads/profile-photo",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    return res.data; // { photo_url }
  },

  uploadCattlePhoto: async (photo) => {
    const formData = new FormData();

    formData.append("photo", {
      uri: photo.uri,
      name: photo.fileName || "profile.jpg",
      type: photo.type || "image/jpeg",
    });

    const res = await apiClient.post(
      "/uploads/cattle-photo",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    return res.data; // { photo_url }
  },

  uploadLicenseDoc: async (doc) => {
    const formData = new FormData();

    formData.append("document", {
      uri: doc.uri,
      name: doc.name || "license.pdf",
      type: doc.type || "application/pdf",
    });

    const res = await apiClient.post(
      "/license-doc",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    return res.data; // { doc_url }
  },

  uploadQualificationDoc: async (doc) => {
    const formData = new FormData();

    formData.append("document", {
      uri: doc.uri,
      name: doc.name || "qualification.pdf",
      type: doc.type || "application/pdf",
    });

    const res = await apiClient.post(
      "/qualification-doc",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    return res.data; // { doc_url }
  },
};
