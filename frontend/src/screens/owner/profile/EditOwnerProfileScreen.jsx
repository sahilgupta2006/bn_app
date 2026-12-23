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
  Platform,
  Linking,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { ownerApi } from "../../../api/owners";
import { authService } from "../../../api/authService";
import auth from '@react-native-firebase/auth';

import AppText from "../../../components/AppText";
import PhoneInput from '../../../components/PhoneInput';

import { PermissionsAndroid } from "react-native";
import { useTranslation } from 'react-i18next';

import Geolocation from "react-native-geolocation-service";
import Geocoder from "react-native-geocoding";
import { Picker } from "@react-native-picker/picker";
import { GOOGLE_MAPS_API_KEY } from "../../../config";

import DateTimePicker from "@react-native-community/datetimepicker";
// import { Icon } from "react-native-vector-icons/Icon";
import Icon from "react-native-vector-icons/MaterialIcons";

export default function EditDoctorProfileScreen() {
  Geocoder.init(GOOGLE_MAPS_API_KEY);
  const { t } = useTranslation();
  
  const navigation = useNavigation();

  const [loading, setLoading] = useState(true);

  const [locationLoading, setLocationLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);

  const [showDatePicker, setShowDatePicker] = useState(false);

  const [mobileNumbers, setMobileNumbers] = useState([]);
  const [addingPhone, setAddingPhone] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [phoneLoading, setPhoneLoading] = useState(false);

  /* -------- FETCH CURRENT DOCTOR FROM DB -------- */
  const fetchOwner = async () => {
    try {
      const owner = await ownerApi.getMe();

      setForm({
        full_name: owner.full_name || "",
        email: owner.email || "",
        dob: owner.dob ? owner.dob.slice(0, 10) : "",
        sex: owner.sex,
        language_pref: owner.language_pref || "en",
        aadhar: owner.aadhar || "",
        facebook_id: owner.facebook_id || "",
        instagram_id: owner.instagram_id || "",
        address: owner.address || ""
      });
      setMobileNumbers(owner.mobile_numbers || []);
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to load doctor profile");
    } finally {
      setLoading(false);
    }
  };

  const requestPermissions = async () => {
          if (Platform.OS !== "android") return true;
      
          const initB = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
      
          if (!initB) {
            const result = await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
            );
      
            return result === PermissionsAndroid.RESULTS.GRANTED;
          }
      
          return true;
        };
    
      const fillAddress = async (fill) => {
        const b = await requestPermissions();
        // Alert.alert(String(b));
    
        if (b) {    
          const coords = {lat: null, lng: null};

          setLocationLoading(true);
    
          Geolocation.getCurrentPosition(async (position) => {
              // Linking.openSettings();
              coords.lat = position.coords.latitude;
              coords.lng = position.coords.longitude;

              setForm((prev) => ({...prev, location: coords}));
  
                if (!coords.lat || !coords.lng){
                setLocationLoading(false);
                return  Alert.alert(t('location_error'), "", 
                  [{
                    text: t('retry'),
                    onPress: async () => {fillAddress()},
                    style: "default"
                  }]
                );
              }

              if (fill) {
                try {
                  const json = await Geocoder.from(coords.lat, coords.lng);
                  const address = json.results[0].formatted_address;

                  setLocationLoading(false);
          
                  Alert.alert("Use this address?", address, [
                    {
                      text: "Use this address",
                      onPress: () => setForm((prev) => ({...prev, address: address})),
                      style: "default"
                    },
                    {
                      text: "I will fill on my own",
                      onPress: () => setForm((prev) => ({...prev, address: ""})),
                      style: "cancel"
                    }
                  ]);
                } catch (error) {
                  setLocationLoading(false);
                  Alert.alert(t('location_error'), error.message || t('err_server'), [
                    {
                      text: t('ok'),
                      style: "cancel"
                    }
                  ]);
                }
              } else {
                setLocationLoading(false);
              }
  
              
            },
          (error) => {
            setLocationLoading(false);
            Alert.alert("Error fetching your current location", error.message || "Could not reach the server");
  
            return;
          },
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 10000,
            showLocationDialog: true
          });
    
    
        } else {
          Alert.alert("Location permission has not been granted!", "Grant location permission from app settings for address auto-fill.",
            [{
              text: "Cancel",
              style: "cancel"
          },
          {text: "Take me to settings",
            style: "default",
            onPress: () => Linking.openSettings()
          }
        ]);
        }
      };

  const onDateChange = (_, selectedDate) => {
    setShowDatePicker(false);

    if (!selectedDate) return;

    const yyyy = selectedDate.getFullYear();
    const mm = String(selectedDate.getMonth()+1).padStart(2, "0");
    const dd = String(selectedDate.getDate()).padStart(2, "0");

    setForm((prev) => ({ 
      ...prev,
      dob: `${yyyy}-${mm}-${dd}`
    }));
  };

  useEffect(() => {
    fetchOwner();
  }, []);

  /* -------- SAVE -------- */
  const saveChanges = async () => {
    setSaving(true);
    try {
      await ownerApi.updateMe(form);
      Alert.alert("Success", "Profile updated successfully");
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  /* -------- STATES -------- */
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
      await fetchOwner();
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
      await fetchOwner();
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
      // Format number to include country code if missing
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
      // 1. Get Link Token from backend
      const linkTokenData = await authService.getLinkToken("owner");
      
      // 2. Verify OTP
      const credential = auth.PhoneAuthProvider.credential(confirmation.verificationId, otpCode);
      await auth().signInWithCredential(credential);
      
      // 3. Send both to backend (Assuming authService.linkPhone is modified to take token and header, but wait, the user's linkPhone takes the link token in body and uses the new firebase token in header. I will just pass the link token).
      // Wait, apiClient automatically attaches the CURRENT firebase token. If we signed in with a new credential, the current token IS the new token! So apiClient will send the new token.
      await authService.linkPhone(linkTokenData.token);
      
      Alert.alert("Success", "Phone number added successfully!");
      setAddingPhone(false);
      setNewPhone("");
      setOtpCode("");
      setConfirmation(null);
      await fetchOwner();
    } catch (err) {
      Alert.alert("Error", err.message || "Verification failed");
    } finally {
      setPhoneLoading(false);
    }
  };

  /* -------- UI -------- */
  return (
    <ScrollView style={styles.container}>

      <AppText style={styles.title}>{t('edit_owner_profile')}</AppText>

      <Field
        label={t('full_name')}
        value={form.full_name}
        onChange={(v) => setForm((prev) => ({ ...prev, full_name: v }))}
      />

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

      <AppText style={styles.label}>{t('dob_label')}</AppText>

      <TouchableOpacity
        style={styles.dateInput}
        onPress={() => setShowDatePicker(true)}
      >
        <AppText
          style={[
            styles.dateText,
            !form.dob && { color: "#94A3B8" },
          ]}
        >
          {form.dob || "Select date"}
        </AppText>
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker
          value={form.dob ? new Date(form.dob) : new Date()}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={onDateChange}
          maximumDate={new Date()}
        />
      )}



      <AppText style={styles.label}>{t('sex')}</AppText>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            form.sex === "M" && styles.toggleActive,
          ]}
          onPress={() => setForm((prev) => ({ ...prev, sex: "M" }))}
        >
          <AppText
            style={[
              styles.toggleText,
              form.sex === "M" && styles.toggleTextActive,
            ]}
          >
            {t('male')}
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toggleBtn,
            form.sex === "F" && styles.toggleActive,
          ]}
          onPress={() => setForm((prev) => ({ ...prev, sex: "F" }))}
        >
          <AppText
            style={[
              styles.toggleText,
              form.sex === "F" && styles.toggleTextActive,
            ]}
          >
            {t('female')}
          </AppText>
        </TouchableOpacity>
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

      <Field
        label={t('aadhar_number')}
        value={form.aadhar}
        onChange={(v) => setForm((prev) => ({ ...prev, aadhar: v }))}
      />

      <AppText style={styles.label}>{t('address_label')}</AppText>

    <View style={styles.addressRow}>
      <TextInput
        style={[styles.input, { flex: 1 }]}
        value={form.address}
        placeholder={t('address_placeholder')}
        placeholderTextColor="#94A3B8"
        onChangeText={(v) =>
          setForm((prev) => ({ ...prev, address: v }))
        }
      />

      <TouchableOpacity
        style={styles.locationBtn}
        onPress={() => fillAddress(true)}
      >
        <Icon name="my-location" size={22} color="#1A1C1E" />
      </TouchableOpacity>
    </View>

    {locationLoading && (
    <View style={{flexDirection: "row", gap: 10}}>
      <ActivityIndicator color={"black"}>
      </ActivityIndicator>
      <AppText>{t('fetching_address')}</AppText>
    </View>)}
      

      <Field
        label={t('facebook_id_label')}
        value={form.facebook_id}
        onChange={(v) => setForm((prev) => ({ ...prev, facebook_id: v }))}
      />

      <Field
        label={t('instagram_id_label')}
        value={form.instagram_id}
        onChange={(v) => setForm((prev) => ({ ...prev, instagram_id: v }))}
      />

      <TouchableOpacity
        style={styles.saveBtn}
        onPress={saveChanges}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <AppText style={styles.saveText}>{t('save_changes')}</AppText>
        )}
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
    addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  locationBtn: {
    padding: 6,
  },
  container: { flex: 1, backgroundColor: "#F5F7FA", padding: 20 },

  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  title: {
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 20,
    color: "#1A1C1E",
  },

  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6C727A",
    marginTop: 18,
  },

  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
    paddingVertical: 6,
    color: "#1A1C1E",
  },

  saveBtn: {
    backgroundColor: "#1A1C1E",
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 40,
    marginBottom: 400
  },

  saveText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "700",
  },

  toggleRow: {
    flexDirection: "row",
    marginTop: 10,
    gap: 12,
  },

  toggleBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    backgroundColor: "#FFF",
  },

  toggleActive: {
    backgroundColor: "#1A1C1E",
    borderColor: "#1A1C1E",
  },

  toggleText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1A1C1E",
  },

  toggleTextActive: {
    color: "#FFF",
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

