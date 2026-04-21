const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'translations', 'en.json');
let data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

const newKeys = {
  // EditOwnerProfile missed keys
  "full_name": "Full Name",
  "email": "Email",
  "dob_label": "Date of Birth",
  "sex": "Sex",
  "male": "Male",
  "female": "Female",
  "language_pref": "Language Preference",
  "aadhar_number": "Aadhar Number",
  "address_label": "Address",
  "address_placeholder": "Address",
  "fetching_address": "Fetching current address",
  "facebook_id_label": "Facebook ID",
  "instagram_id_label": "Instagram ID",
  "save_changes": "Save Changes"
};

Object.assign(data.translation, newKeys);
fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
console.log("Successfully updated en.json");
