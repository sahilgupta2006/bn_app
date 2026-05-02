import { apiClient } from "./client";

export const ratingApi = {
    submitDoctorRating: async (doctorId, rating, comment, appointment_type) => {
        const res = await apiClient.post(`/doctors/${doctorId}/rate`, {
            rating: rating,
            comment: comment,
            appointment_type: appointment_type
        });
        return res.data;
    }
};
