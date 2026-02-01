import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView } from "react-native";
import { useEffect, useState } from "react";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";

export default function DoctorDetailsScreen({ route, navigation }) {
  const { doctor } = route.params;
  const [str, setStr] = useState("");

  const func = () => {
    let str = "";
    if (doctor.is_vp) str += "Vet Practitioner "
    if (doctor.is_vd) str += "Vet Doctor "
    if (doctor.is_ait) str += "Artifical Insemination Technician"
    setStr(str);
  };

  useEffect(() => {func()}, []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      
      {/* Header */}
      <FadeInView style={styles.header}>
        <Image
          source={{ uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRMcL4AEbLTIBKLFW09-AXSjpXEPXAVBHF5Qw&s" }}
          style={styles.avatar}
        />
        <Text style={styles.name}>{doctor.full_name}</Text>
        <Text style={styles.type}>{(str === "") ? "Vet Doctor" : str}</Text>

        <View style={styles.ratingRow}>
          <Icon name="star" size={16} color={colors.accent} />
          <Text style={styles.ratingText}>{doctor.rating}</Text>
        </View>
      </FadeInView>

      {/* Info Cards */}
      <FadeInView delay={200} style={styles.infoCard}>
        <InfoRow icon="phone" label="Mobile" value={doctor.mobile_numbers[0]} />
        <InfoRow icon="email" label="Email" value={"abc@example.com"} />
        <InfoRow icon="briefcase" label="Speciality" value={["General Veterinary Practice | ", "Aritificial Insemination [AI] | ", "Surgery"]} />
        <InfoRow icon="map-marker" label="Address" value={doctor.address} />
      </FadeInView>

      {/* CTA */}
      <FadeInView delay={400}>
      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.button}
        onPress={() => {
          console.log("Schedule appointment with", doctor.full_name);
          // navigation.navigate("ScheduleAppointment", { doctor });
        }}
      >
        <Text style={styles.buttonText}>Schedule Appointment</Text>
      </TouchableOpacity>
      </FadeInView>

    </ScrollView>
  );
}

/* ---------------- COMPONENT ---------------- */

const InfoRow = ({ icon, label, value }) => {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={20} color={colors.primary} />
      <View style={{ marginLeft: 10, flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
};

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: colors.background,
    flexGrow: 1
  },

  header: {
    alignItems: "center",
    marginBottom: 20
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
    color: colors.textPrimary
  },

  type: {
    fontSize: 13,
    color: colors.primary,
    marginTop: 2
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4
  },

  ratingText: {
    marginLeft: 4,
    fontSize: 13,
    color: colors.textPrimary
  },

  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    elevation: 2,
    shadowColor: colors.shadow,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12
  },

  infoLabel: {
    fontSize: 11,
    color: colors.textSecondary
  },

  infoValue: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textPrimary
  },

  button: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center"
  },

  buttonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "600"
  }
});
