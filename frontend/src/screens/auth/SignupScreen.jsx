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

import AppText from '../../components/AppText';


import { authService } from "../../api/authService";
import { uploadApi } from "../../api/uploadApi";
import { useAuth } from "../../context/AuthContext";
import { GOOGLE_MAPS_API_KEY } from "../../config";

import Icon from "react-native-vector-icons/MaterialIcons";
import Geocoder from "react-native-geocoding";

import Geolocation from "react-native-geolocation-service";

import { Linking } from "react-native";
import BottomSheet, { BottomSheetView, BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { FlatList } from "react-native-gesture-handler";

import auth from "@react-native-firebase/auth";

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

import { useTranslation } from "react-i18next";

export default function SignupScreen({ route }) {

  Geocoder.init(GOOGLE_MAPS_API_KEY);

  const { login } = useAuth();
  const { t } = useTranslation();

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
      quality: 0.7,
      maxWidth: 1024,
      maxHeight: 1024
    });

    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert("Error", result.errorMessage);
      return;
    }

    if (result.assets[0].fileSize > 5 * 1024 * 1024) {
      Alert.alert("File Too Large", "Even after compression, this image is too large (over 5MB). Please select a smaller photo.");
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
                  Alert.alert("Error auto-filling your address.", error.error || error.message || "Could not reach the server", [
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
            Alert.alert("Error fetching your current location", error.error || error.message || "Could not reach the server");
  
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
    if (!form.full_name || !form.aadhar || !form.dob || !form.address || !form.location) {
      return Alert.alert("Error", "Please fill all required fields");
    }

    setLoading(true);

    try {
      // 🆕 1. upload profile photo

      if (role === "owner") {
        let photo_url = null;
        if (photo) {
          const res = await uploadApi.uploadProfilePhoto(photo);
          photo_url = res.photo_url;
        }

        // 2. signup
        await authService.signup("owner", {
          profile_photo: photo_url || "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png",
          full_name: form.full_name,
          location: form.location,
          sex: form.sex,
          aadhar: form.aadhar,
          dob: form.dob,
          address: form.address,
          language_pref: "en",
        });

      } else {
        let photo_url = null;
        if (photo) {
          const res = await uploadApi.uploadProfilePhoto(photo);
          photo_url = res.photo_url;
        }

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
          profile_photo: photo_url || "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png",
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
            <AppText>{t('loading_location')}</AppText>
          </View>
        )
        }

        {/* PROFILE PHOTO */}
        <TouchableOpacity style={styles.photoWrapper} onPress={pickPhoto}>
          {photo ? (
            <Image source={{ uri: photo.uri }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <AppText style={styles.photoText}>{t('add_photo')}</AppText>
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
              {t('role_owner')}
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.switchBtn, role === "doctor" && styles.doctorActive]}
            onPress={() => setRole("doctor")}
          >
            <AppText style={[styles.switchText, role === "doctor" && styles.switchTextActive]}>
              {t('role_doctor')}
            </AppText>
          </TouchableOpacity>
        </View>

        <AppText style={styles.title}>
          {t('signup_as')} {role === "owner" ? t('cattle_label') : "Doctor"}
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
                placeholder={t('full_name')}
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
                      {s === "M" ? t('male') : t('female')}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </View>

              {/* DOB */}
              <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
                <AppText style={styles.dateText}>
                  {form.dob || t('dob_placeholder')}
                </AppText>
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker value={new Date()} mode="date" onChange={onDateChange} />
                // alert("Hello World!")
              )}

              <TextInput
                placeholder={t('aadhar_number')}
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
                  placeholder={t('address_placeholder')}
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
              <Text style={styles.submitText}>{t('create_account')}</Text>
            </TouchableOpacity>
          ) : (!roleSelected ? (
            <TouchableOpacity style={styles.submitBtn}
            onPress={() => setRoleSelected(true)}>
              <Text style={styles.submitText}>{t('select_role_btn')}</Text>
            </TouchableOpacity>
          ) : (
            <View>
              <TouchableOpacity style={styles.submitBtn}
              onPress={() => setRoleSelected(false)}>
                <Text style={styles.submitText}>{t('go_back')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={handleSignup}>
                <Text style={styles.submitText}>{t('create_account')}</Text>
              </TouchableOpacity>
            </View>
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
              <Text style={{padding: 10, fontSize: 18, fontWeight: "bold"}}>{t('select_specialization')}</Text>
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
