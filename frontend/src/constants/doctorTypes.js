// constants/doctorTypes.js
export const DOCTOR_LICENSE_TYPES = {
  VD: {
    code: "VD",
    label: "Veterinary Doctor",
  },
  AIT: {
    code: "AIT",
    label: "Artificial Insemination Technician",
  },
  VP: {
    code: "VP",
    label: "Veterinary Pharmacist",
  },
};

export const DOCTOR_LICENSE_TYPE_LIST = Object.values(
  DOCTOR_LICENSE_TYPES
);
