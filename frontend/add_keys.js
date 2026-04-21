const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'translations', 'en.json');
let data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

const newKeys = {
  // DoctorDetailsScreen
  "unable_open_dialer": "Unable to open dialer",
  "unable_open_whatsapp": "Unable to open WhatsApp",
  "vet_practitioner": "Vet Practitioner",
  "vet_dr": "Vet Doctor",
  "ai_tech": "Artifical Insemination Technician",
  "speciality": "Speciality",
  "mobile": "Mobile",

  // DoctorsOnMapScreen
  "press_doc_icon_view": "Press on doctor icon to view doctor profile.",
  "destination": "Destination",
  "to_prefix": "To ",
  "enable_location_perm": "Please enable location permission from settings to continue.",
  "take_me_settings": "Take Me to Settings",
  "permissions_not_granted": "Permissions not granted",
  "err_grant_location": "There was an error granting location permission to the app.",
  "err_get_location": "Error in getting your current location",
  "err_know_location": "Error in knowing your current location",

  // FindDoctorsScreen
  "unknown_error": "Unknown error",
  "err_fetch_doctors": "Error fetching doctors!",
  "failed_fetch_nearby_docs": "Failed to fetch nearby doctors",
  "search_doctor_ph": "Search a doctor...",
  "search_results": "Search Results",
  "favorite_doctors": "Favorite Doctors",
  "doctors_nearby_you": "Doctors Nearby You",
  "show_on_map": "Show on Map",
  "km": "KM",

  // FeedMilkHomeScreen
  "submit": "Submit",
  "err_fetch_diet_plans": "Error fetching diet plans",
  "err_fetch_the_diet_plans": "Error fetching the diet plans",
  "err_fetch_cattles": "Error fetching cattles",
  "incomplete_data": "Incomplete data",
  "no_feed_data_selected": "No feed data selected",
  "unknown_feed_cat": "Unknown feed category: ",
  "nothing_to_submit": "Nothing to submit",
  "feed_logs_uploaded": "Feed logs uploaded",
  "note_excl": "Note!",
  "no_data_to_submit": "No data has been filled to submit!",
  "err_upload_milk_data": "Error uploading milk data",
  "loading_cattles": "Loading cattles...",
  "uploading_cattle_feed_logs": "Uploading cattle feed logs...",
  "apply_for_all_cattles": "Apply For All Cattles",
  "grass_g": "Grass (g)",
  "maize_fodder_g": "Maize Fodder (g)",
  "sorghum_fodder_g": "Sorghum Fodder (g)",
  "silage_g": "Silage (g)",
  "energy_concentrates": "Energy & Concentrates",
  "grains_g": "Grains (g)",
  "maize_g": "Maize (g)",
  "sorghum_g": "Sorghum (g)",
  "protein": "Protein",
  "soybean_g": "Soybean (g)",
  "groundnut_cake_g": "Groundnut Cake (g)",
  "rice_bran_g": "Rice Bran (g)",
  "molasses_g": "Molasses (g)",
  "other_essentials": "Other Essentials",
  "water_g": "Water (g)",
  "minerals_concentrate_g": "Minerals Concentrate (g)",
  "cattle_feed": "Cattle Feed",
  "cattle_feed_g": "Cattle Feed (g)",
  "fibre": "Fibre",

  // EditOwnerProfileScreen
  "retry": "Retry",
  "ok": "OK",
  "edit_owner_profile": "Edit Owner Profile"
};

Object.assign(data.translation, newKeys);
fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
console.log("Successfully updated en.json");
