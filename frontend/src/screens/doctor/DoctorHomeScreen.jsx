import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { doctorApi } from "../../api/doctors";

/* ---------------- DUMMY VISITS (DEMO DATA) ---------------- */

const DUMMY_VISITS = [
  {
    id: "1",
    farmer: "Ramesh Yadav",
    village: "Bhadohi",
    cattle: "Cow · Jersey",
    issue: "Fever & loss of appetite",
    date: "2025-01-12",
  },
  {
    id: "2",
    farmer: "Suresh Patel",
    village: "Mirzapur",
    cattle: "Buffalo · Murrah",
    issue: "Artificial Insemination",
    date: "2025-01-10",
  },
  {
    id: "3",
    farmer: "Mahesh Kumar",
    village: "Prayagraj",
    cattle: "Cow · Sahiwal",
    issue: "Mastitis treatment",
    date: "2025-01-08",
  },
];

/* ---------------------------------------------------------- */

export default function DoctorHomeScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [doctor, setDoctor] = useState(null);

  const fetchDoctor = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await doctorApi.getMe();
      setDoctor(data);
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to load doctor data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDoctor();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDoctor(true);
  };

  if (loading && !doctor) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!doctor) {
    return (
      <View style={styles.center}>
        <Text>Unable to load data</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={DUMMY_VISITS}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      contentContainerStyle={{ padding: 20 }}
      ListHeaderComponent={
        <>
          {/* -------- Greeting -------- */}
          <Text style={styles.greeting}>
            Hello Dr. {doctor.full_name} 👨‍⚕️
          </Text>

          <Text style={styles.subtext}>
            Here are your recent medical visits
          </Text>
        </>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.farmer}>{item.farmer}</Text>
            <Text style={styles.date}>{item.date}</Text>
          </View>

          <Text style={styles.meta}>
            {item.village} · {item.cattle}
          </Text>

          <Text style={styles.issue}>{item.issue}</Text>
        </View>
      )}
      ListEmptyComponent={
        <Text style={styles.empty}>No visits yet</Text>
      }
    />
  );
}

/* --------------------------- STYLES --------------------------- */

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  greeting: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1A1C1E",
    marginBottom: 6,
  },

  subtext: {
    fontSize: 15,
    color: "#6C727A",
    marginBottom: 25,
  },

  card: {
    backgroundColor: "#FFF",
    padding: 18,
    borderRadius: 18,
    marginBottom: 14,
    elevation: 2,
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  farmer: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1A1C1E",
  },

  date: {
    fontSize: 12,
    color: "#94A3B8",
  },

  meta: {
    fontSize: 12,
    color: "#6C727A",
    marginTop: 4,
  },

  issue: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },

  empty: {
    textAlign: "center",
    marginTop: 40,
    color: "#6C727A",
  },
});
