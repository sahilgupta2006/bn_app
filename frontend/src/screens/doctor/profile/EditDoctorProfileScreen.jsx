// screens/doctor/EditDoctorProfileScreen.jsx

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  PermissionsAndroid,
  Platform,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { doctorApi } from "../../../api/doctors";
import { authService } from "../../../api/authService";
import auth from '@react-native-firebase/auth';

import Geolocation from "react-native-geolocation-service";
import Geocoder from "react-native-geocoding";
import { GOOGLE_MAPS_API_KEY } from "../../../config";

import AppText from "../../../components/AppText";
import PhoneInput from "../../../components/PhoneInput";

import { Picker } from "@react-native-picker/picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import Icon from "react-native-vector-icons/MaterialIcons";
import { useTranslation } from "react-i18next";

const DOCTOR_ROLE_LABELS = {
  is_vd: "Veterinary Doctor (VD)",
  is_ait: "Artificial Insemination Technician (AIT)",
  is_vp: "Veterinary Practitioner (VP)",
};

const specTranslationKeys = {
  "General Veterinary Practice": "spec_gen_vet",
  "Field & On-Site Veterinary Treatment": "spec_field",
  "Artificial Insemination (AI)": "spec_ai",
  "Pregnancy Diagnosis (PD)": "spec_pd",
  "Estrus / Heat Detection": "spec_estrus",
  "Surgery": "spec_surgery",
  "Infertility Treatment": "spec_infert",
  "Semen Thawing": "spec_semen",
  "Mastitis Diagnosis & Treatment": "spec_mastitis",
  "Cattle Feed & Nutrition Planning": "spec_nutrition",
  "Fracture & Orthopaedic Care": "spec_ortho",
  "Livestock Health Certification": "spec_cert",
  "Livestock Insurance Claim Audit": "spec_insur"
};

const doctorSpecifications = [
  "General Veterinary Practice",
  "Field & On-Site Veterinary Treatment",
  "Artificial Insemination (AI)",
  "Pregnancy Diagnosis (PD)",
  "Estrus / Heat Detection",
  "Surgery",
  "Infertility Treatment",
  "Semen Thawing",
  "Mastitis Diagnosis & Treatment",
  "Cattle Feed & Nutrition Planning",
  "Fracture & Orthopaedic Care",
  "Livestock Health Certification",
  "Insurance Health Verification"
];

export default function EditDoctorProfileScreen() {
  Geocoder.init(GOOGLE_MAPS_API_KEY);
  const { t } = useTranslation();

  const navigation = useNavigation();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const [form, setForm] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [feeEntries, setFeeEntries] = useState([{ service: '', fee: '' }]);

  const [mobileNumbers, setMobileNumbers] = useState([]);
  const [addingPhone, setAddingPhone] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [phoneLoading, setPhoneLoading] = useState(false);

  /* -------- FETCH CURRENT DOCTOR -------- */
  const fetchDoctor = async () => {
    try {
      const doctor = await doctorApi.getMe();

      // Alert.alert("test", JSON.stringify(doctor));

      setForm({
        full_name: doctor.full_name || "",
        email: doctor.email || "",
        dob: doctor.dob ? doctor.dob.slice(0, 10) : "",
        sex: doctor.sex,
        language_pref: doctor.language_pref || "en",
        aadhar: doctor.aadhar || "",
        facebook_id: doctor.facebook_id || "",
        instagram_id: doctor.instagram_id || "",
        address: doctor.address || "",
        location: doctor.location || null,
        is_vp: doctor.is_vp || false,
        is_vd: doctor.is_vd || false,
        is_ait: doctor.is_ait || false,
        specifications: doctor.specifications || [],
        fees_schedule: doctor.fees_schedule || {},
      });

      // Initialize fee entries from the schedule
      const schedule = doctor.fees_schedule || {};
      const entries = Object.entries(schedule).map(([service, fee]) => ({
        service,
        fee: String(fee)
      }));
      setFeeEntries(entries.length > 0 ? entries : [{ service: '', fee: '' }]);
      
      setMobileNumbers(doctor.mobile_numbers || []);
    } catch (err) {
      Alert.alert("Error", err?.error || t('failed_load_profile'));
    } finally {
      setLoading(false);
    }
  };

  /* -------- LOCATION PERMISSION -------- */
  const requestPermissions = async () => {
    if (Platform.OS !== "android") return true;

    const granted = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
    );

    if (!granted) {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }

    return true;
  };

  /* -------- AUTO FILL ADDRESS -------- */
  const fillAddress = async (fill = true) => {
    const allowed = await requestPermissions();

    if (!allowed) {
      return Alert.alert(
        t('permission_req'),
        t('location_perm_needed')
      );
    }

    setLocationLoading(true);

    Geolocation.getCurrentPosition(
      async (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        setForm((prev) => ({ ...prev, location: coords }));

        if (fill) {
          try {
            const json = await Geocoder.from(coords.lat, coords.lng);
            const address = json.results[0].formatted_address;

            Alert.alert(t('use_this_address'), address, [
              {
                text: t('use_this_address_btn'),
                style: "default",
                onPress: () =>
                  setForm((prev) => ({ ...prev, address: address })),
              },
              {
                text: t('fill_manually'),
                style: "cancel",
              },
            ]);
          } catch (err) {
            Alert.alert("Error", t('failed_fetch_address'));
          }
        }

        setLocationLoading(false);
      },
      (error) => {
        setLocationLoading(false);
        Alert.alert(t('location_error'), error.message);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      }
    );
  };

  const renderSpecButton = (s) => (
    <TouchableOpacity
      key={s}
      style={[styles.specBtn, form.specifications?.includes(s) && styles.toggleActive]}
      onPress={() => {
        setForm((p) => {
          const currentSpecs = p.specifications || [];
          let newSpecs;

          if (currentSpecs.includes(s)) {
            newSpecs = currentSpecs.filter(x => x !== s);
          } else {
            newSpecs = [...currentSpecs, s];
          }

          return { ...p, specifications: newSpecs };
        });
      }}
    >
      <AppText style={[styles.specText, form.specifications?.includes(s) && styles.toggleTextActive]}>
        {t(specTranslationKeys[s] || s)}
      </AppText>
    </TouchableOpacity>
  );

  /* -------- DOB -------- */
  const onDateChange = (_, selectedDate) => {
    setShowDatePicker(false);
    if (!selectedDate) return;

    const yyyy = selectedDate.getFullYear();
    const mm = String(selectedDate.getMonth() + 1).padStart(2, "0");
    const dd = String(selectedDate.getDate()).padStart(2, "0");

    setForm((prev) => ({ ...prev, dob: `${yyyy}-${mm}-${dd}` }));
  };

  useEffect(() => {
    fetchDoctor();
  }, []);

  /* -------- SAVE -------- */
  const saveChanges = async () => {
    setSaving(true);
    try {
      const ds = form.specifications || [];

      const specObj = {};
      for (const d of doctorSpecifications) {
        if (ds.includes(d)) {
          specObj[d] = true;
        } else {
          specObj[d] = false;
        }
      }

      form.specificationsObj = specObj;

      // Build fees_schedule from feeEntries
      const feesSchedule = {};
      for (const entry of feeEntries) {
        const key = (entry.service || '').trim();
        const val = parseInt(entry.fee || '0', 10);
        if (key && !isNaN(val) && val >= 0) {
          feesSchedule[key] = val;
        }
      }
      form.fees_schedule = feesSchedule;

      await doctorApi.updateMe(form);
      Alert.alert("Success", t('profile_updated'));
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err?.error || t('failed_update_profile'));
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  /* -------- PHONE MANAGEMENT -------- */
  const handleRemovePhone = async (phoneNumber) => {
    try {
      setPhoneLoading(true);
      await authService.unregisterPhone(phoneNumber);
      await fetchDoctor();
      Alert.alert("Success", "Phone number removed.");
    } catch (err) {
      Alert.alert("Error", "Could not remove phone number.");
    } finally {
      setPhoneLoading(false);
    }
  };

  const handleMakePrimary = async (phoneNumber) => {
    try {
      setPhoneLoading(true);
      await authService.setPrimaryPhone(phoneNumber);
      await fetchDoctor();
      Alert.alert("Success", "Primary phone updated.");
    } catch (err) {
      Alert.alert("Error", "Could not set primary phone.");
    } finally {
      setPhoneLoading(false);
    }
  };

  const handleRequestOtp = async () => {
    if (!newPhone) return Alert.alert("Error", "Enter a phone number");
    try {
      setPhoneLoading(true);
      const conf = await auth().signInWithPhoneNumber(newPhone);
      setConfirmation(conf);
    } catch (err) {
      Alert.alert("Error", err.message || "Could not send OTP");
    } finally {
      setPhoneLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode) return Alert.alert("Error", "Enter OTP");
    try {
      setPhoneLoading(true);
      const linkTokenData = await authService.getLinkToken("doctor");
      const credential = auth.PhoneAuthProvider.credential(confirmation.verificationId, otpCode);
      await auth().signInWithCredential(credential);
      
      await authService.linkPhone(linkTokenData.token);
      
      Alert.alert("Success", "Phone number added successfully!");
      setAddingPhone(false);
      setNewPhone("");
      setOtpCode("");
      setConfirmation(null);
      await fetchDoctor();
    } catch (err) {
      Alert.alert("Error", err.message || "Verification failed");
    } finally {
      setPhoneLoading(false);
    }
  };

  /* -------- UI -------- */
  return (
    <ScrollView style={styles.container}>
      <AppText style={styles.title}>{t('edit_your_profile')}</AppText>

      <Field label={t('full_name')} value={form.full_name}
        onChange={(v) => setForm((p) => ({ ...p, full_name: v }))} />

      {/* PHONE NUMBERS SECTION */}
      <AppText style={[styles.label, {marginTop: 30, fontSize: 16, color: 'black'}]}>{t('registered_phone_numbers')}</AppText>
      {mobileNumbers.map((p, idx) => (
        <View key={idx} style={styles.phoneCard}>
          <AppText style={styles.phoneText}>
            {p.number} {p.is_primary && <AppText style={styles.primaryBadge}>({t('primary_label')})</AppText>}
          </AppText>
          
          {!p.is_primary && (
            <View style={styles.phoneActions}>
              <TouchableOpacity onPress={() => handleMakePrimary(p.number)}>
                <AppText style={styles.actionTextMakePrimary}>{t('make_primary')}</AppText>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleRemovePhone(p.number)}>
                <AppText style={styles.actionTextRemove}>{t('remove')}</AppText>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ))}

      {!addingPhone ? (
        <TouchableOpacity style={styles.addPhoneBtn} onPress={() => setAddingPhone(true)}>
           <AppText style={styles.addPhoneText}>{t('add_phone_number')}</AppText>
        </TouchableOpacity>
      ) : (
        <View style={styles.addPhoneBox}>
          {!confirmation ? (
            <>
              <PhoneInput 
                value={newPhone} 
                onChangeFormattedText={setNewPhone} 
                containerStyle={{ marginBottom: 12 }} 
              />
              <TouchableOpacity style={styles.saveBtnSmall} onPress={handleRequestOtp} disabled={phoneLoading}>
                <AppText style={{color: 'white'}}>{t('send_otp')}</AppText>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TextInput style={styles.input} placeholder={t('enter_otp')} value={otpCode} onChangeText={setOtpCode} keyboardType="number-pad" />
              <TouchableOpacity style={styles.saveBtnSmall} onPress={handleVerifyOtp} disabled={phoneLoading}>
                <AppText style={{color: 'white'}}>{t('verify_add')}</AppText>
              </TouchableOpacity>
            </>
          )}
          <TouchableOpacity onPress={() => { setAddingPhone(false); setConfirmation(null); }} style={{marginTop: 10, alignSelf: 'center'}}>
             <AppText style={{color: 'red'}}>{t('cancel')}</AppText>
          </TouchableOpacity>
        </View>
      )}

      <AppText style={styles.label}>{t('your_roles')}</AppText>
      <View style={styles.toggleRow}>
        <ScrollView horizontal>
          <TouchableOpacity
            style={[styles.toggleBtn, form.is_vd === true && styles.toggleActive]}
            onPress={() => setForm((p) => ({ ...p, is_vd: !p.is_vd }))}
          >
            <AppText style={[styles.toggleText, form.is_vd === true && styles.toggleTextActive]}>
              {t('role_vd')}
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toggleBtn, form.is_ait === true && styles.toggleActive]}
            onPress={() => setForm((p) => ({ ...p, is_ait: !p.is_ait }))}
          >
            <AppText style={[styles.toggleText, form.is_ait === true && styles.toggleTextActive]}>
              {t('role_ait')}
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toggleBtn, form.is_vp === true && styles.toggleActive]}
            onPress={() => setForm((p) => ({ ...p, is_vp: !p.is_vp }))}
          >
            <AppText style={[styles.toggleText, form.is_vp === true && styles.toggleTextActive]}>
              {t('role_vp')}
            </AppText>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <AppText style={styles.label}>{t('your_specs')}</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
        {/* Container for the 3 rows */}
        <View style={styles.multiRowContainer}>

          {/* Row 1: items 0, 3, 6, 9... */}
          <View style={styles.specRow}>
            {doctorSpecifications.filter((_, i) => i % 3 === 0).map(renderSpecButton)}
          </View>

          {/* Row 2: items 1, 4, 7, 10... */}
          <View style={styles.specRow}>
            {doctorSpecifications.filter((_, i) => i % 3 === 1).map(renderSpecButton)}
          </View>

          {/* Row 3: items 2, 5, 8, 11... */}
          <View style={styles.specRow}>
            {doctorSpecifications.filter((_, i) => i % 3 === 2).map(renderSpecButton)}
          </View>

        </View>
      </ScrollView>



      <AppText style={styles.label}>{t('dob_label')}</AppText>
      <TouchableOpacity style={styles.dateInput} onPress={() => setShowDatePicker(true)}>
        <AppText style={[styles.dateText, !form.dob && { color: "#94A3B8" }]}>
          {form.dob || t('select_date')}
        </AppText>
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker
          value={new Date(form.dob || Date.now())}
          mode="date"
          maximumDate={new Date()}
          onChange={onDateChange}
        />
      )}

      <AppText style={styles.label}>{t('sex')}</AppText>
      <View style={styles.toggleRow}>
        {["M", "F"].map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.toggleBtn, form.sex === s && styles.toggleActive]}
            onPress={() => setForm((p) => ({ ...p, sex: s }))}
          >
            <AppText style={[styles.toggleText, form.sex === s && styles.toggleTextActive]}>
              {s === "M" ? t('male') : t('female')}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>

      <AppText style={styles.label}>{t('language_pref')}</AppText>
      <View style={{ borderBottomWidth: 1, borderColor: "#E2E8F0" }}>
        <Picker
          selectedValue={form.language_pref}
          onValueChange={(itemValue) => setForm((prev) => ({ ...prev, language_pref: itemValue }))}
          style={{ width: '100%', color: '#1A1C1E', marginLeft: -15 }}
        >
          <Picker.Item label="English" value="en" />
          <Picker.Item label="हिन्दी (Hindi)" value="hi" />
          <Picker.Item label="मराठी (Marathi)" value="mr" />
          <Picker.Item label="ગુજરાતી (Gujarati)" value="gu" />
          <Picker.Item label="తెలుగు (Telugu)" value="te" />
          <Picker.Item label="ಕನ್ನಡ (Kannada)" value="kn" />
          <Picker.Item label="हरियाणवी (Haryanvi)" value="hr" />
        </Picker>
      </View>

      <Field label={t('aadhar_number')} value={form.aadhar}
        onChange={(v) => setForm((p) => ({ ...p, aadhar: v }))} />

      {/* -------- address + LOCATION -------- */}
      <AppText style={styles.label}>{t('address_label')}</AppText>

      <View style={styles.addressRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={form.address}
          placeholder={t('address_label')}
          placeholderTextColor="#94A3B8"
          onChangeText={(v) => setForm((p) => ({ ...p, address: v }))}
        />
        <TouchableOpacity style={styles.locationBtn} onPress={() => fillAddress(true)}>
          <Icon name="my-location" size={22} />
        </TouchableOpacity>
      </View>

      {locationLoading && (
        <View style={{ flexDirection: "row", gap: 10, marginTop: 8 }}>
          <ActivityIndicator />
          <AppText>{t('fetching_address')}</AppText>
        </View>
      )}

      <Field label={t('facebook_id_label')} value={form.facebook_id}
        onChange={(v) => setForm((p) => ({ ...p, facebook_id: v }))} />

      <Field label={t('instagram_id_label')} value={form.instagram_id}
        onChange={(v) => setForm((p) => ({ ...p, instagram_id: v }))} />

      {/* -------- FEES SCHEDULE -------- */}
      <AppText style={[styles.label, {fontSize: 14, marginTop: 24}]}>{t('manage_service_rates', 'Manage Service Rates')}</AppText>
      <AppText style={{fontSize: 12, color: '#94A3B8', marginBottom: 10}}>{t('fees_schedule_desc', 'Set your fees so cattle owners can see your rates.')}</AppText>
      
      {feeEntries.map((entry, index) => (
        <View key={index} style={{flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8}}>
          <TextInput
            style={[styles.input, {flex: 2}]}
            placeholder={t('service_name', 'Service name')}
            placeholderTextColor="#94A3B8"
            value={entry.service}
            onChangeText={(v) => {
              setFeeEntries(prev => {
                const updated = [...prev];
                updated[index] = { ...updated[index], service: v };
                return updated;
              });
            }}
          />
          <View style={{flexDirection: 'row', alignItems: 'center', flex: 1}}>
            <AppText style={{fontWeight: 'bold', marginRight: 2}}>₹</AppText>
            <TextInput
              style={[styles.input, {flex: 1}]}
              placeholder={t('fee_amount', 'Fee')}
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              value={entry.fee}
              onChangeText={(v) => {
                setFeeEntries(prev => {
                  const updated = [...prev];
                  updated[index] = { ...updated[index], fee: v };
                  return updated;
                });
              }}
            />
          </View>
          <TouchableOpacity onPress={() => {
            setFeeEntries(prev => prev.filter((_, i) => i !== index));
          }}>
            <Icon name="close" size={22} color="#ef4444" />
          </TouchableOpacity>
        </View>
      ))}
      <TouchableOpacity 
        style={{flexDirection: 'row', alignItems: 'center', marginTop: 5, marginBottom: 10}}
        onPress={() => setFeeEntries(prev => [...prev, { service: '', fee: '' }])}
      >
        <Icon name="add-circle-outline" size={22} color="#1A1C1E" />
        <AppText style={{marginLeft: 6, fontWeight: '600'}}>{t('add_rate', 'Add Rate')}</AppText>
      </TouchableOpacity>

      <TouchableOpacity style={styles.saveBtn} onPress={saveChanges} disabled={saving}>
        {saving ? <ActivityIndicator color="#FFF" /> : <AppText style={styles.saveText}>{t('save_changes')}</AppText>}
      </TouchableOpacity>
    </ScrollView>
  );
}

/* -------- SMALL COMPONENT -------- */
const Field = ({ label, value, onChange }) => (
  <>
    <AppText style={styles.label}>{label}</AppText>
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChange}
      placeholder={label}
      placeholderTextColor="#94A3B8"
    />
  </>
);

/* -------- STYLES -------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA", padding: 20 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  title: { fontSize: 24, fontWeight: "800", marginBottom: 20 },
  label: { fontSize: 12, fontWeight: "700", color: "#6C727A", marginTop: 18 },

  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
    paddingVertical: 6,
  },

  addressRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  locationBtn: { padding: 6 },

  saveBtn: {
    backgroundColor: "#1A1C1E",
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 40,
    marginBottom: 400
  },

  saveText: { color: "#FFF", fontWeight: "700" },

  toggleRow: { flexDirection: "row", marginTop: 10, gap: 12 },
  toggleBtn: {
    flex: 1,
    marginRight: 5,
    padding: 5,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
  },
  toggleActive: { backgroundColor: "#1A1C1E", borderColor: "#1A1C1E" },
  toggleText: { fontWeight: "600" },
  toggleTextActive: { color: "#FFF" },

  specWrapper: {
    flexDirection: "row",
    flexWrap: "wrap", // <-- This is the magic property that makes it a grid/cloud
    gap: 8, // Adds space between rows and columns
    marginTop: 10,
  },
  multiRowContainer: {
    gap: 8, // Vertical space between the 3 rows
    paddingRight: 20, // Add a little padding to the end of the scroll
  },
  specRow: {
    flexDirection: "row",
    gap: 8, // Horizontal space between buttons
  },
  specBtn: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  specText: {
    fontWeight: "600",
    fontSize: 13,
  },
  
  phoneCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginVertical: 5,
    borderWidth: 1,
    borderColor: '#eee',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  phoneText: {
    fontSize: 16,
    fontWeight: '600'
  },
  primaryBadge: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: 'bold'
  },
  phoneActions: {
    flexDirection: 'row',
    gap: 15
  },
  actionTextMakePrimary: {
    color: '#2196F3',
    fontWeight: '600'
  },
  actionTextRemove: {
    color: '#F44336',
    fontWeight: '600'
  },
  addPhoneBtn: {
    marginTop: 10,
    padding: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1A1C1E',
    borderRadius: 10,
    borderStyle: 'dashed'
  },
  addPhoneText: {
    fontWeight: 'bold'
  },
  addPhoneBox: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#ddd'
  },
  saveBtnSmall: {
    backgroundColor: "#1A1C1E",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 15
  }

});

