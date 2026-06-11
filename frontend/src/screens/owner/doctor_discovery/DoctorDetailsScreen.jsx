import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Linking, Alert, ImageBackground } from "react-native";
import { useEffect, useState } from "react";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import AppText from "../../../components/AppText";
import { useTranslation } from "react-i18next";

const FALLBACK_IMAGE = require("../../../assets/profile_placeholder.jpg");

export default function DoctorDetailsScreen({ route, navigation }) {
  const { t } = useTranslation();
  const { doctor } = route.params;
  const [str, setStr] = useState([]);

  const openDialer = async (number) => {
    const cleaned = number.replace(/\D/g, "");

    const url = `tel:${cleaned}`;

    try {
      await Linking.openURL(url);
    } catch (err) {
      Alert.alert("Error", t('unable_open_dialer'));
    }
  };

  const openWhatsApp = async (number) => {
    const cleaned = number.replace(/\D/g, "");

    const url = `https://wa.me/${cleaned}`;

    try {
      await Linking.openURL(url);
    } catch (err) {
      Alert.alert("Error", t('unable_open_whatsapp'));
    }
  };

  const func = () => {
    let str = [];
    if (doctor.is_vp) str.push(t('vet_practitioner'))
    if (doctor.is_vd) str.push(t('vet_dr'))
    if (doctor.is_ait) str.push(t('ai_tech'))
    setStr(str);
  };

  useEffect(() => {func()}, []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      
      {/* Header */}
      <View style={[styles.header, {flexDirection: "column"}]}>
        {/* <Text>{doctor.profile_photo}</Text> */}
        <View style={styles.header}>
          <View style={styles.imageWrapper}>
            <ImageBackground
              source={FALLBACK_IMAGE}
              style={styles.image}
              resizeMode="contain"
              imageStyle={{ borderRadius: 10 }}
            >
              <Image
                source={{ uri: doctor.profile_photo }}
                style={styles.image}
                resizeMode="cover"
              />
            </ImageBackground>
          </View>
          <View style={{flexDirection: "column"}}>
            <AppText style={styles.name}>{doctor.full_name}</AppText>
            <AppText style={{color: "#2563EB", lineHeight: 15}}>{(str === "") ? t('vet_dr') : str}</AppText>
            <View style={styles.ratingRow}> <Icon name="star" size={16} color="#F59E0B" /> 
              <AppText style={styles.ratingText}>{doctor.rating}</AppText> 
            </View>
          </View>
        </View>
      </View>

      {/* Info Cards */}
      <View style={styles.infoCard}>
        <InfoRow icon="briefcase" label={t('speciality')} value={doctor.specifications ? doctor.specifications.join(" | ") : "N/A"} />
        <View style={styles.infoRow}>
          <Icon name="phone" size={20} color="#2563EB" />
          <View style={{ marginLeft: 10, flex: 1 }}>
            <AppText style={styles.infoLabel}>{t('mobile')}</AppText>

            {doctor.mobile_numbers.map((num, index) => (
              <View key={index} style={styles.phoneRow}>
                <AppText style={styles.infoValue}>{num}</AppText>

                <View style={styles.actionIcons}>
                  <TouchableOpacity onPress={() => openDialer(num)}>
                    <Icon name="phone-outline" size={20} color="#2563EB" />
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => openWhatsApp(num)}>
                    <Icon name="whatsapp" size={20} color="#25D366" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </View>
        <InfoRow icon="email" label="Email" value={doctor.email || "N/A"} />
        <InfoRow icon="map-marker" label="Address" value={doctor.address} />
      </View>

      {/* Fees Schedule / Rate Card */}
      {doctor.fees_schedule && Object.keys(doctor.fees_schedule).length > 0 && (
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Icon name="currency-inr" size={20} color="#2563EB" />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <AppText style={styles.infoLabel}>{t('service_rates', 'Service Rates')}</AppText>
            </View>
          </View>
          {Object.entries(doctor.fees_schedule).map(([service, fee], idx) => (
            <View key={idx} style={{flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, paddingHorizontal: 10, borderBottomWidth: idx < Object.keys(doctor.fees_schedule).length - 1 ? 1 : 0, borderColor: '#f3f4f6'}}>
              <AppText style={{color: '#374151', fontSize: 14}}>{service}</AppText>
              <AppText style={{fontWeight: 'bold', color: '#059669', fontSize: 14}}>₹{fee}</AppText>
            </View>
          ))}
        </View>
      )}

      {/* CTA */}
      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.button}
        onPress={() => {
          navigation.navigate("BookAppointment", { doctor });
        }}
      >
        <AppText style={styles.buttonText}>{t('schedule_appt')}</AppText>
      </TouchableOpacity>

    </ScrollView>
  );
}

/* ---------------- COMPONENT ---------------- */

const InfoRow = ({ icon, label, value }) => {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={20} color="#2563EB" />
      <View style={{ marginLeft: 10, flex: 1 }}>
        <AppText style={styles.infoLabel}>{label}</AppText>
        <AppText style={styles.infoValue}>{value}</AppText>
      </View>
    </View>
  );
};

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: "#F7F8FA",
    flexGrow: 1
  },

  header: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    flexDirection: "row",
    gap: 10
  },

  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginBottom: 10
  },

  name: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827"
  },

  type: {
    fontSize: 13,
    color: "#2563EB",
    marginTop: 2
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    // justifyContent: "center",
    marginTop: 0
  },

  ratingText: {
    marginLeft: 4,
    fontSize: 13,
    color: "#111827"
  },

  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    elevation: 2
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12
  },

  infoLabel: {
    fontSize: 11,
    color: "#6B7280"
  },

  infoValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#111827"
  },

  button: {
    backgroundColor: "#2563EB",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center"
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600"
  },
  phoneRow: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  marginTop: 6
},

actionIcons: {
  flexDirection: "row",
  gap: 14
},

imageWrapper: {
  width: 100,
  height: 100,
  borderRadius: 10,
  overflow: "hidden",
  marginBottom: 6,
  backgroundColor: "#EEE", // 👈 helps placeholder feel intentional
},

image: {
  width: "100%",
  height: "100%",
},
});
