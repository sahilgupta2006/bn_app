export const MOCK_DATA = {
  "/auth/login": {
    roles: ["owner", "doctor"],
    user: { id: "owner_1", name: "Demo Owner", phone_number: "+919876543210" }
  },
  "/cattles": [
    {
      cattle_id: "cow_1",
      tag_id: "TAG001",
      name: "Lakshmi",
      breed: "Jersey",
      dob: "2020-01-01",
      gender: "FEMALE",
      is_pregnant: false,
      weight_kg: 350
    },
    {
      cattle_id: "cow_2",
      tag_id: "TAG002",
      name: "Gauri",
      breed: "Holstein",
      dob: "2021-05-15",
      gender: "FEMALE",
      is_pregnant: true,
      weight_kg: 400
    }
  ],
  "/doctors/nearby": [
    {
      doctor_id: "doc_1",
      full_name: "Dr. Ramesh",
      phone_number: "+919998887776",
      specialization: "General",
      distance_km: 2.5,
      is_verified: true
    },
    {
      doctor_id: "doc_2",
      full_name: "Dr. Suresh",
      phone_number: "+918887776665",
      specialization: "Surgery",
      distance_km: 4.0,
      is_verified: true
    }
  ],
  "/cattle-feed/weekly": [
    { date: "2025-01-01", amount: 10 },
    { date: "2025-01-02", amount: 12 }
  ],
  "/cattle-feed": [], // Fallback for specific cattle feed
  "/cattle-milk": [],
  "/diet-plan": {
    plan_id: "plan_1",
    recommendations: "Give 5kg green fodder and 2kg dry fodder."
  }
};
