import apiClient from "../api/client";
import messaging from "@react-native-firebase/messaging";

export const appointmentApi = {
  requestAppointment: async (doctorId, cattleIds, appointmentType, descriptionText) => {
    const res = await apiClient.post("/appointments", {
        doctor_id: doctorId, 
        cattle_ids: cattleIds,
        appointment_types: appointmentType,
        description_text: descriptionText
    });

    return res.data;
  },

  getAppointmentById: async (appointmentId, role) => {
    const res = await apiClient.get(`/appointments/${appointmentId}/${role}`);
    return res.data;
  },

  updateAppointmentStatus: async (appointmentId, body) => {
    const res = await apiClient.patch(`/appointments/${appointmentId}/status`, body);
    return res.data;
  }
};
