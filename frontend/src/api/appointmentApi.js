import apiClient from "../api/client";
import messaging from "@react-native-firebase/messaging";

export const appointmentApi = {
  requestAppointment: async (doctorId, cattleIds, appointmentType, descriptionText) => {
    const res = await apiClient.post("/appointments", {
        doctor_id: doctorId, 
        cattle_ids: cattleIds,
        appointment_type: appointmentType,
        description_text: descriptionText
    });

    return res.data;
  }
};
