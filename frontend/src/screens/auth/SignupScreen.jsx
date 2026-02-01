import React, { useState, useEffect, useMemo, useRef } from "react";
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

import { authService } from "../../api/authService";
import { uploadApi } from "../../api/uploadApi"; // 🆕
import { useAuth } from "../../context/AuthContext";

import Icon from "react-native-vector-icons/MaterialIcons";
import Geocoder from "react-native-geocoding";

import Geolocation from "react-native-geolocation-service";

import { Linking } from "react-native";
import BottomSheet, { BottomSheetView, BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { FlatList } from "react-native-gesture-handler";

const DOCTORS_SPECIFICATIONS = [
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

const DOCTORS_SPECIFICATIONS_MAPPING = {
  "General Veterinary Practice": 1,
  "Field & On-Site Veterinary Treatment": 2,
  "Artificial Insemination (AI)": 3,
  "Pregnancy Diagnosis (PD)": 4,
  "Estrus / Heat Detection": 5,
  "Surgery": 6,
  "Infertility Treatment": 7,
  "Semen Thawing": 8,
  "Mastitis Diagnosis & Treatment": 9,
  "Cattle Feed & Nutrition Planning": 10,
  "Fracture & Orthopaedic Care": 11,
  "Livestock Health Certification": 12,
  "Insurance Health Verification": 13
};
export default function SignupScreen({ route }) {

  Geocoder.init("AIzaSyBbmOijZ8hCRJvZN8AHHlp-UNCOoGKJS8s");

  const { login } = useAuth();

  const lockedRole = route?.params?.role || null;
  const [role, setRole] = useState(lockedRole || "owner");

  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [selectedSpecs, setSelectedSpecs] = useState([]);

  const [specializationSelected, setSpecializationSelected] = useState(false);
  const bottomSheetRef = useRef(null);
  const snapPoints = useMemo(() => ["90%"], []);

  const [roleObj, setRoleObj] = useState({
    "Veterinary Doctor": false,
    "Veterinary Professional" : false,
    "AI Technician" : false});

  const [roleSelected, setRoleSelected] = useState(false);

  const handleSpecializationBottomSheet = () => {
    if (!bottomSheetRef.current) return;
    // Alert.alert("test");

    bottomSheetRef.current?.snapToIndex(0);
  }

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

        const selectedSpecIds = [];
        for (let i = 0 ; i < selectedSpecs.length ; i++) {
          selectedSpecIds.push(DOCTORS_SPECIFICATIONS_MAPPING[selectedSpecs[i]]);
        }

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
          is_ait: roleObj["AI Technician"],
          selected_specifications: selectedSpecIds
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
            <Text>Fetching location coordinates</Text>
          </View>
        )
        }

        {/* PROFILE PHOTO */}
        <TouchableOpacity style={styles.photoWrapper} onPress={pickPhoto}>
          {photo ? (
            <Image source={{ uri: photo.uri }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Text style={styles.photoText}>Add Photo</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* ROLE SWITCH */}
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

        <Text style={styles.title}>
          Signup as {role === "owner" ? "Cattle Owner" : "Doctor"}
        </Text>

        {roleSelected && role === "doctor" ? (
          <View>
            {
              ["Veterinary Doctor", "Veterinary Professional", "AI Technician"]
              .map((item) => (
                <TouchableOpacity key={item} onPress={() => handleRole(item)} style={[styles.submitBtn, {backgroundColor: (roleObj[item] ? "gray" : "white"), borderWidth: 1, borderColor: "#1A1C1E"}]}>
                  <Text style={[styles.submitText, {color: roleObj[item] ? "white" : "black"}]}>{item}</Text>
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
                    <Text style={[styles.toggleText, form.sex === s && styles.toggleTextActive]}>
                      {s === "M" ? "Male" : "Female"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* DOB */}
              <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
                <Text style={styles.dateText}>
                  {form.dob || "Date of Birth (YYYY-MM-DD)"}
                </Text>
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
              <Text style={styles.submitText}>Create Account</Text>
            </TouchableOpacity>
          ) : (!roleSelected ? (
            <TouchableOpacity style={styles.submitBtn}
            onPress={() => setRoleSelected(true)}>
              <Text style={styles.submitText}>Select Your Role</Text>
            </TouchableOpacity>
          ) : (!specializationSelected ? (
            <View>
              <TouchableOpacity style={styles.submitBtn}
              onPress={() => setRoleSelected(false)}>
                <Text style={styles.submitText}>Go Back</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={() => {
                setSpecializationSelected(true);
                handleSpecializationBottomSheet();
              }}>
                <Text style={styles.submitText}>Select Specialization</Text>
              </TouchableOpacity>
            </View>) : (
              <View>
                <TouchableOpacity style={styles.submitBtn}
                onPress={() => setSpecializationSelected(false)}>
                  <Text style={styles.submitText}>Go Back</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.submitBtn} onPress={handleSignup}>
                  <Text style={styles.submitText}>Create Account</Text>
                </TouchableOpacity>
              </View>
            )
          ))
        }

        
      </ScrollView>
      <BottomSheet
          ref={bottomSheetRef}
          style={{borderColor: "black", borderWidth: 1, borderRadius: 12}}
          index={-1}
          snapPoints={snapPoints}
          enablePanDownToClose>
            <BottomSheetScrollView style={{ flex: 1, padding: 16 }} 
            contentContainerStyle={{paddingBottom: 40}}  
            keyboardShouldPersistTaps="handled">
              <Text style={{padding: 10, fontSize: 18, fontWeight: "bold"}}>Select Your Area of Specialization</Text>
              {
                DOCTORS_SPECIFICATIONS.map((item) => (
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedSpecs((prev) => 
                        prev.includes(item) ? 
                          prev.filter(x => x !== item)
                          : [...prev, item]
                      );
                    }}
                    style={{
                      backgroundColor: (selectedSpecs.includes(item)) ? "#2563EB" : "#FFF",
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      marginBottom: 10,
                      borderRadius: 10,
                      elevation: 2,
                    }}
                  >
                    <Text
                      style={{
                        color: (selectedSpecs.includes(item)) ? "#FFF" : "#000",
                        fontWeight: "600",
                      }}
                    >
                      {item} 
                    </Text>
                  </TouchableOpacity>
                ))
              }
              {/* 
              <FlatList
              style={{padding: 10}}
                data={DOCTORS_SPECIFICATIONS}
                keyExtractor={(item) => item.toString()}
                contentContainerStyle={{ paddingVertical: 10 }}
                renderItem={({ item }) => (
                  
                )}
              /> */}
            </BottomSheetScrollView>
          </BottomSheet>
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
