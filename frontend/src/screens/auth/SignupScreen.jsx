import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
  PermissionsAndroid,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { launchImageLibrary } from "react-native-image-picker";

import { authService } from "../../api/authService";
import { uploadApi } from "../../api/uploadApi";
import { useAuth } from "../../context/AuthContext";

import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Geocoder from "react-native-geocoding";

import Geolocation from "react-native-geolocation-service";

import { Linking } from "react-native";
import { colors } from "../../theme/colors";
import { theme } from "../../theme/theme";
import FadeInView from "../../components/animations/FadeInView";

export default function SignupScreen({ route }) {

  Geocoder.init("REDACTED_GOOGLE_API_KEY");

  const { login } = useAuth();

  const lockedRole = route?.params?.role || null;
  const [role, setRole] = useState(lockedRole || "owner");

  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [roleObj, setRoleObj] = useState({
    "Veterinary Doctor": false,
    "Veterinary Professional" : false,
    "AI Technician" : false});

  const [roleSelected, setRoleSelected] = useState(false);

  const [photo, setPhoto] = useState(null); 
  const [form, setForm] = useState({
    full_name: "",
    dob: "",
    sex: "M",
    aadhar: "",
    address: "",
    location: null,
  });
  
  const pickPhoto = async () => {
    const result = await launchImageLibrary({
      mediaType: "photo",
      quality: 0.8,
    });

    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert("Error", result.errorMessage);
      return;
    }

    setPhoto(result.assets[0]);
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
    
        if (b) {    
          const coords = {lat: null, lng: null};

          setLoading(true);
    
          Geolocation.getCurrentPosition(async (position) => {
              coords.lat = position.coords.latitude;
              coords.lng = position.coords.longitude;

              setForm((prev) => ({...prev, location: coords}));
  
               if (!coords.lat || !coords.lng){
                setLoading(false);
                return  Alert.alert("Error fetching your current location", "", 
                  [{
                    text: "Retry",
                    onPress: async () => {fillAddress()},
                    style: "default"
                  }]
                );
              }

              if (fill) {
                try {
                  const json = await Geocoder.from(coords.lat, coords.lng);
                  const address = json.results[0].formatted_address;

                  setLoading(false);
          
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
                  setLoading(false);
                  Alert.alert("Error auto-filling your address.", error.error || error.message || "UNKNOWN_ERROR", [
                    {
                      text: "OK",
                      style: "cancel"
                    }
                  ]);
                }
              } else {
                setLoading(false);
              }
  
              
            },
          (error) => {
            setLoading(false);
            Alert.alert("Error fetching your current location", error.error || error.message || "UNKNOWN_ERROR");
  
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

  const onDateChange = (_, date) => {
    setShowDatePicker(false);
    if (!date) return;

    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");

    setForm((prev) => ({ ...form, dob: `${yyyy}-${mm}-${dd}` }));
  };

  const handleRole = (x) => {
    setRoleObj((prev) => ({...prev, [x]: !prev[x]}));
  }

  const handleSignup = async () => {
    if (!photo) {
      return Alert.alert("Error", "Profile photo is required");
    }

    if (!form.full_name || !form.aadhar || !form.dob || !form.address || !form.location) {
      return Alert.alert("Error", "Please fill all required fields");
    }

    setLoading(true);

    try {
      if (role === "owner") {
        const { photo_url } = await uploadApi.uploadProfilePhoto(photo);

        await authService.signup("owner", {
          profile_photo: photo_url,
          full_name: form.full_name,
          location: form.location,
          sex: form.sex,
          aadhar: form.aadhar,
          dob: form.dob,
          address: form.address,
          language_pref: "en",
        });

      } else {
        const { photo_url } = await uploadApi.uploadProfilePhoto(photo);

        const is_vd = roleObj["Veterinary Doctor"];
        const is_vp = roleObj["Veterinary Professional"];
        const is_ait = roleObj["AI Technician"];

        if (!is_vp && !is_vd && !is_ait) throw new Error("NO_DOCTOR_ROLE_SELECTED");

        await authService.signup("doctor", {
          profile_photo: photo_url,
          full_name: form.full_name,
          location: form.location,
          sex: form.sex,
          aadhar: form.aadhar,
          dob: form.dob,
          address: form.address,
          language_pref: "en",
          is_vp: roleObj["Veterinary Professional"],
          is_vd: roleObj["Veterinary Doctor"],
          is_ait: roleObj["AI Technician"]
        });

      }
      
      await login(role);
    } catch (err) {
      Alert.alert("Signup Failed", err.error || err.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fillAddress(false);
  }, []);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.content}>

        {loading && (
          <FadeInView style={{justifyContent: "center", alignItems: "center", marginBottom: 20}}>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={[theme.fonts.bodyMedium, {color: colors.gray}]}>Fetching location coordinates...</Text>
          </FadeInView>
        )}

        {/* PROFILE PHOTO */}
        <FadeInView delay={100}>
          <TouchableOpacity style={styles.photoWrapper} onPress={pickPhoto}>
            {photo ? (
              <Image source={{ uri: photo.uri }} style={styles.photo} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Icon name="camera-plus" size={32} color={colors.primary} />
                <Text style={styles.photoText}>Add Photo</Text>
              </View>
            )}
          </TouchableOpacity>
        </FadeInView>

        {/* ROLE SWITCH */}
        <FadeInView delay={200}>
          <View style={styles.switchRow}>
            <TouchableOpacity
              style={[styles.switchBtn, role === "owner" && styles.ownerActive]}
              onPress={() => setRole("owner")}
            >
              <Text style={[styles.switchText, role === "owner" && styles.switchTextActive]}>
                OWNER
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.switchBtn, role === "doctor" && styles.doctorActive]}
              onPress={() => setRole("doctor")}
            >
              <Text style={[styles.switchText, role === "doctor" && styles.switchTextActive]}>
                DOCTOR
              </Text>
            </TouchableOpacity>
          </View>
        </FadeInView>

        <FadeInView delay={300}>
          <Text style={[styles.title, theme.fonts.headlineMedium]}>
            Signup as {role === "owner" ? "Cattle Owner" : "Doctor"}
          </Text>
        </FadeInView>

        <FadeInView delay={400}>
        {roleSelected && role === "doctor" ? (
          <View>
            {
              ["Veterinary Doctor", "Veterinary Professional", "AI Technician"]
              .map((item, index) => (
                <TouchableOpacity 
                  key={item} 
                  onPress={() => handleRole(item)} 
                  style={[
                    styles.submitBtn, 
                    {
                      backgroundColor: (roleObj[item] ? colors.primary : colors.surface), 
                      borderWidth: 1, 
                      borderColor: colors.border,
                      marginBottom: 10,
                      marginTop: 0
                    }
                  ]}
                >
                  <Text style={[styles.submitText, {color: roleObj[item] ? colors.white : colors.textPrimary}]}>{item}</Text>
                </TouchableOpacity>
              ))
              }
          </View>) : (
            <View>
              <TextInput
                placeholder="Full Name"
                style={[styles.input, theme.fonts.bodyLarge]}
                placeholderTextColor={colors.gray}
                onChangeText={(v) => setForm((prev) => ({ ...prev, full_name: v }))}
              />

              {/* SEX TOGGLE */}
              <View style={styles.toggleRow}>
                {["M", "F"].map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.toggleBtn, form.sex === s && styles.toggleActive]}
                    onPress={() => setForm((prev) => ({ ...form, sex: s }))}
                  >
                    <Text style={[styles.toggleText, form.sex === s && styles.toggleTextActive]}>
                      {s === "M" ? "Male" : "Female"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* DOB */}
              <TouchableOpacity style={[styles.input]} onPress={() => setShowDatePicker(true)}>
                <Text style={[styles.dateText, !form.dob && {color: colors.gray}]}>
                  {form.dob || "Date of Birth (YYYY-MM-DD)"}
                </Text>
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker value={new Date()} mode="date" onChange={onDateChange} />
              )}

              <TextInput
                placeholder="Aadhar Number"
                keyboardType="numeric"
                maxLength={12}
                style={[styles.input, theme.fonts.bodyLarge]}
                placeholderTextColor={colors.gray}
                onChangeText={(v) => setForm((prev) => ({ ...prev, aadhar: v }))}
              />

              <View style={styles.addressInputView}>
                <TextInput
                  placeholder="Address"
                  value={form.address}
                  style={[styles.input, {flex: 1, marginBottom: 0}, theme.fonts.bodyLarge]}
                  placeholderTextColor={colors.gray}
                  onChangeText={(v) => setForm((prev) => ({ ...form, address: v }))}
                />
                <TouchableOpacity onPress={() => fillAddress(true)} style={styles.locationBtn}>
                  <Icon name="crosshairs-gps" size={24} color={colors.primary}/>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </FadeInView>

        <FadeInView delay={500}>
          {
            role === "owner" ? (
              <TouchableOpacity style={styles.submitBtn} onPress={handleSignup}>
                <Text style={styles.submitText}>Create Account</Text>
              </TouchableOpacity>
            ) : (!roleSelected ? (
              <TouchableOpacity style={styles.submitBtn}
              onPress={() => setRoleSelected(true)}>
                <Text style={styles.submitText}>Select Your Role</Text>
              </TouchableOpacity>
            ) : (
              <View style={{gap: 10}}>
                <TouchableOpacity style={[styles.submitBtn, {backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border}]}
                onPress={() => setRoleSelected(false)}>
                  <Text style={[styles.submitText, {color: colors.textPrimary}]}>Go Back</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.submitBtn} onPress={handleSignup}>
                  <Text style={styles.submitText}>Create Account</Text>
                </TouchableOpacity>
              </View>
            ))
          }
        </FadeInView>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  addressInputView: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  locationBtn: {
    padding: 10,
    marginLeft: 5,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 30,
  },
  title: {
    color: colors.textPrimary,
    marginVertical: 25,
    textAlign: 'center',
  },
  input: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    marginBottom: 20,
    color: colors.textPrimary,
  },
  dateText: {
    fontSize: 16,
    color: colors.textPrimary,
    paddingVertical: 5,
  },
  switchRow: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: theme.roundness,
    padding: 6,
    elevation: 2,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  switchBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: theme.roundness - 4,
    alignItems: "center",
  },
  ownerActive: {
    backgroundColor: colors.primary,
  },
  doctorActive: {
    backgroundColor: colors.secondary,
  },
  switchText: {
    fontWeight: "700",
    color: colors.textPrimary,
  },
  switchTextActive: {
    color: colors.white,
  },
  toggleRow: {
    flexDirection: "row",
    marginBottom: 20,
    gap: 12,
  },
  toggleBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    borderRadius: theme.roundness,
    alignItems: "center",
    backgroundColor: colors.surface
  },
  toggleActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  toggleText: {
    color: colors.textPrimary,
    fontWeight: "600",
  },
  toggleTextActive: {
    color: colors.white,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: theme.roundness,
    alignItems: "center",
    marginTop: 10,
    elevation: 2,
  },
  submitText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },
  photoWrapper: {
    alignSelf: "center",
    marginBottom: 20,
  },
  photo: {
    width: 110,
    height: 110,
    borderRadius: 55,
  },
  photoPlaceholder: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  photoText: {
    marginTop: 5,
    fontWeight: "600",
    color: colors.primary,
    fontSize: 12,
  },
});
