import apiClient from "../api/client";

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

  getAllAppointments: async (role, limit = 20, offset = 0) => {
    const res = await apiClient.get(`/appointments/list/${role}`, {
      params: { limit, offset }
    });
    return res.data;
  },

  // --- Lifecycle Endpoints ---

  acceptAppointment: async (appointmentId) => {
    const res = await apiClient.patch(`/appointments/${appointmentId}/accept`);
    return res.data;
  },

  rejectAppointment: async (appointmentId) => {
    const res = await apiClient.patch(`/appointments/${appointmentId}/reject`);
    return res.data;
  },

  proposeAppointment: async (appointmentId, time, fees, role) => {
    const res = await apiClient.post(`/appointments/${appointmentId}/propose`, {
      time,
      fees,
      role
    });
    return res.data;
  },

  confirmAppointment: async (appointmentId, role) => {
    const res = await apiClient.post(`/appointments/${appointmentId}/confirm`, { role });
    return res.data;
  },

  cancelAppointment: async (appointmentId) => {
    const res = await apiClient.patch(`/appointments/${appointmentId}/cancel`);
    return res.data;
  },

  completeAppointment: async (appointmentId, logs = []) => {
    const res = await apiClient.patch(`/appointments/${appointmentId}/complete`, { logs });
    return res.data;
  },
};
