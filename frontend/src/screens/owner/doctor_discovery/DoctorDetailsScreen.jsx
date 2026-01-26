import { StyleSheet, Text, View, Image, TouchableOpacity, ScrollView } from "react-native";
import { useEffect, useState } from "react";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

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
      <View style={styles.header}>
        <Image
          source={{ uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRMcL4AEbLTIBKLFW09-AXSjpXEPXAVBHF5Qw&s" }}
          style={styles.avatar}
        />
        <Text style={styles.name}>{doctor.full_name}</Text>
        <Text style={styles.type}>{(str === "") ? "Vet Doctor" : str}</Text>

        <View style={styles.ratingRow}>
          <Icon name="star" size={16} color="#F59E0B" />
          <Text style={styles.ratingText}>{doctor.rating}</Text>
        </View>
      </View>

      {/* Info Cards */}
      <View style={styles.infoCard}>
        <InfoRow icon="phone" label="Mobile" value={doctor.mobile_numbers[0]} />
        <InfoRow icon="email" label="Email" value={"abc@example.com"} />
        <InfoRow icon="briefcase" label="Speciality" value={["General Veterinary Practice | ", "Aritificial Insemination [AI] | ", "Surgery"]} />
        <InfoRow icon="map-marker" label="Address" value={doctor.address} />
      </View>

      {/* CTA */}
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

    </ScrollView>
  );
}

/* ---------------- COMPONENT ---------------- */

const InfoRow = ({ icon, label, value }) => {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={20} color="#2563EB" />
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
    backgroundColor: "#F7F8FA",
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
    marginTop: 4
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
  }
});
