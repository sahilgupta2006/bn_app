import apiClient from "./client";

export const ratingApi = {
    submitDoctorRating: async (doctorId, rating, comment, appointmentId) => {
        const res = await apiClient.post(`/doctors/${doctorId}/rate`, {
            rating: rating,
            comment: comment,
            appointment_id: appointmentId
        });
        return res.data;
    },

    getDoctorRating: async (doctorId, appointmentId) => {
        try {
            const res = await apiClient.get(`/doctors/${doctorId}/rate`, {
                params: { appointment_id: appointmentId }
            });
            return res.data;
        } catch (error) {
            if (error.response && error.response.status === 404) {
                return null; // Not rated yet
            }
            throw error;
        }
    },

    getDoctorReviews: async (doctorId, limit = 20, offset = 0) => {
        const res = await apiClient.get(`/doctors/${doctorId}/reviews`, {
            params: { limit, offset }
        });
        return res.data;
    }
};
