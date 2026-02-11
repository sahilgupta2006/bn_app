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
  PermissionsAndroid, // 🆕
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { launchImageLibrary } from "react-native-image-picker"; // 🆕

import AppText from '../../components/AppText';


import { authService } from "../../api/authService";
import { uploadApi } from "../../api/uploadApi"; // 🆕
import { useAuth } from "../../context/AuthContext";

import Icon from "react-native-vector-icons/MaterialIcons";
import Geocoder from "react-native-geocoding";

import Geolocation from "react-native-geolocation-service";

import { Linking } from "react-native";

export default function SignupScreen({ route }) {

  Geocoder.init("AIzaSyBbmOijZ8hCRJvZN8AHHlp-UNCOoGKJS8s");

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
        // Alert.alert(String(b));
    
        if (b) {    
          const coords = {lat: null, lng: null};

          setLoading(true);
    
          Geolocation.getCurrentPosition(async (position) => {
              // Linking.openSettings();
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
    // const prev = roleObj;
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
      // 🆕 1. upload profile photo

      if (role === "owner") {
        const { photo_url } = await uploadApi.uploadProfilePhoto(photo);

        // 2. signup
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

        // 2. signup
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
          <View style={{justifyContent: "center", alignItems: "center"}}>
            <ActivityIndicator color="#000" />
            <AppText>Fetching location coordinates</AppText>
          </View>
        )
        }

        {/* PROFILE PHOTO */}
        <TouchableOpacity style={styles.photoWrapper} onPress={pickPhoto}>
          {photo ? (
            <Image source={{ uri: photo.uri }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <AppText style={styles.photoText}>Add Photo</AppText>
            </View>
          )}
        </TouchableOpacity>

        {/* ROLE SWITCH */}
        <View style={styles.switchRow}>
          <TouchableOpacity
            style={[styles.switchBtn, role === "owner" && styles.ownerActive]}
            onPress={() => setRole("owner")}
          >
            <AppText style={[styles.switchText, role === "owner" && styles.switchTextActive]}>
              OWNER
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.switchBtn, role === "doctor" && styles.doctorActive]}
            onPress={() => setRole("doctor")}
          >
            <AppText style={[styles.switchText, role === "doctor" && styles.switchTextActive]}>
              DOCTOR
            </AppText>
          </TouchableOpacity>
        </View>

        <AppText style={styles.title}>
          Signup as {role === "owner" ? "Cattle Owner" : "Doctor"}
        </AppText>

        {roleSelected && role === "doctor" ? (
          <View>
            {
              ["Veterinary Doctor", "Veterinary Professional", "AI Technician"]
              .map((item) => (
                <TouchableOpacity key={item} onPress={() => handleRole(item)} style={[styles.submitBtn, {backgroundColor: (roleObj[item] ? "gray" : "white"), borderWidth: 1, borderColor: "#1A1C1E"}]}>
                  <AppText style={[styles.submitText, {color: roleObj[item] ? "white" : "black"}]}>{item}</AppText>
                </TouchableOpacity>
              ))
              }
          </View>) : (
            <View>
              <TextInput
                placeholder="Full Name"
                style={styles.input}
                placeholderTextColor="#6C727A"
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
                    <AppText style={[styles.toggleText, form.sex === s && styles.toggleTextActive]}>
                      {s === "M" ? "Male" : "Female"}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </View>

              {/* DOB */}
              <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
                <AppText style={styles.dateText}>
                  {form.dob || "Date of Birth (YYYY-MM-DD)"}
                </AppText>
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker value={new Date()} mode="date" onChange={onDateChange} />
                // alert("Hello World!")
              )}

              <TextInput
                placeholder="Aadhar Number"
                keyboardType="numeric"
                maxLength={12}
                style={styles.input}
                placeholderTextColor="#6C727A"
                onChangeText={(v) => setForm((prev) => ({ ...prev, aadhar: v }))}
              />

              <View style={
                styles.addressInputView
              }>
                <TextInput
                  placeholder="Address"
                  value={form.address}
                  style={[styles.input, {flex: 1, marginBottom: 0}]}
                  placeholderTextColor="#6C727A"
                  onChangeText={(v) => setForm((prev) => ({ ...form, address: v }))}
                />
                <TouchableOpacity
                onPress={fillAddress}>
                  <Icon name="my-location" size={24} color={"#000"}/>
                </TouchableOpacity>
              </View>
            </View>
          )}

        {
          role === "owner" ? (
            <TouchableOpacity style={styles.submitBtn} onPress={handleSignup}>
              <AppText style={styles.submitText}>Create Account</AppText>
            </TouchableOpacity>
          ) : (!roleSelected ? (
            <TouchableOpacity style={styles.submitBtn}
            onPress={() => setRoleSelected(true)}>
              <AppText style={styles.submitText}>Select Your Role</AppText>
            </TouchableOpacity>
          ) : (
            <View>
              <TouchableOpacity style={styles.submitBtn}
              onPress={() => setRoleSelected(false)}>
                <AppText style={styles.submitText}>Go Back</AppText>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={handleSignup}>
                <AppText style={styles.submitText}>Create Account</AppText>
              </TouchableOpacity>
            </View>
          ))
        }

      </ScrollView>
    </KeyboardAvoidingView>
  );
}



const styles = StyleSheet.create({
  addressInputView: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between"
  },
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  content: {
    padding: 30,
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1A1C1E",
    marginVertical: 25,
  },

  input: {
    borderBottomWidth: 1,
    borderColor: "#CBD5E1",
    paddingVertical: 10,
    marginBottom: 20,
    fontSize: 16,
    color: "#1A1C1E",
  },

  dateText: {
    fontSize: 16,
    color: "#1A1C1E",
  },

  /* ROLE SWITCH */
  switchRow: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 6,
    elevation: 4,
  },
  switchBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
  },
  ownerActive: {
    backgroundColor: "#4CAF50",
  },
  doctorActive: {
    backgroundColor: "#2196F3",
  },
  switchText: {
    fontWeight: "700",
    color: "#1A1C1E",
  },
  switchTextActive: {
    color: "#FFFFFF",
  },

  /* SEX TOGGLE */
  toggleRow: {
    flexDirection: "row",
    marginBottom: 20,
    gap: 12,
  },
  toggleBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
  },
  toggleActive: {
    backgroundColor: "#1A1C1E",
    borderColor: "#1A1C1E",
  },
  toggleText: {
    color: "#1A1C1E",
    fontWeight: "600",
  },
  toggleTextActive: {
    color: "#FFFFFF",
  },

  submitBtn: {
    backgroundColor: "#1A1C1E",
    paddingVertical: 18,
    borderRadius: 20,
    alignItems: "center",
    marginTop: 10,
  },
  submitText: {
    color: "#FFFFFF",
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
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    alignItems: "center",
  },
  photoText: {
    fontWeight: "600",
    color: "#1A1C1E",
  },
});
