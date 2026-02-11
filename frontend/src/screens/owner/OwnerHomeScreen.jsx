import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { ownerApi } from "../../api/owners";

import AppText from "../../components/AppText";

const Card = ({ title, descr, emoji, onPress }) => {
  return (
    <TouchableOpacity style={styles.tile} onPress={onPress} activeOpacity={0.85}>
      <AppText style={styles.tileEmoji}>{emoji}</AppText>

      <View>
        <AppText style={styles.tileTitle}>{title}</AppText>
        <AppText style={styles.tileDesc}>{descr}</AppText>
      </View>
    </TouchableOpacity>
  );
};



export default function OwnerHomeScreen({navigation}) {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // 🔹 Mock owner data (replace later)
  const [owner, setOwner] = useState({
    full_name: "Sahil",
    total_cattles: 14,
    in_milk: 6,
  });

  const loadUser = async () => {
    try {
        const owner = await ownerApi.getMe();
        setOwner({
            full_name: owner.full_name,
            total_cattles: owner.total_cattles,
            in_milk: owner.in_milk
        });
    } catch (error) {
        throw new Error(error.message || "UNKNOWN_ERROR");
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    
    try {
        await loadUser();
        setRefreshing(false);
    } catch (error) {
        setRefreshing(false);
        Alert.alert("Couldn't fetch the user", error.message || "UNKNOWN_ERROR");
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }


  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.grid}>
        <Card
          title="Doctor Consultation"
          descr="Find Nearby Vets"
          emoji="🩺"
          onPress={() => navigation.navigate("DoctorDiscovery")}
        />

        <Card
          title="Cattle Management"
          descr="View / Add cattle"
          emoji="🐄"
          onPress={() => navigation.navigate("CattleMgmtStack")}
        />

        <Card
          title="Feed & Milk Utilities"
          descr="Cattle Feed and Milk Management"
          emoji="🌾🍼"
          onPress={() => navigation.navigate("FeedMilk")}
        />


        <Card
          title="Family Health"
          descr="View Complete Records of Your Cattles"
          emoji="📝"
        />

        <Card
          title="Trade Cattles"
          descr="Buy or Sell Cattles"
          emoji="💵"
        />

        <Card
          title="Knowledge"
          descr="Learn More About Animal Husbandry"
          emoji="🧠"
        />

        <Card
          title="Notifications"
          descr="View Your Notifications"
          emoji="🔔"
        />

        <Card
          title="Analytics"
          descr="View Cattle Analytics"
          emoji="📊"
          onPress={() => navigation.navigate("Analytics")}
        />
      </View>

    </ScrollView>
  );
}

/* ---------- Styles ---------- */

const styles = StyleSheet.create({

  grid: {
  flexDirection: "row",
  flexWrap: "wrap",
  justifyContent: "space-between",
  marginTop: 10,
  paddingRight: 10,
  paddingLeft: 10
},

tile: {
  width: "48%",
  aspectRatio: 1,              // square but not huge
  backgroundColor: "#FFFFFF",  // clean white
  borderRadius: 16,
  padding: 14,                 // reduced padding
  marginBottom: 14,

  // subtle elevation
  shadowColor: "#000",
  shadowOpacity: 0.08,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
},

tileEmoji: {
  fontSize: 26,   // smaller, not screaming
  marginBottom: 10,
},

tileTitle: {
  fontSize: 14,
  fontWeight: "700",
  color: "#1A1C1E",
},

tileDesc: {
  fontSize: 11,
  color: "#6C727A",
  marginTop: 2,
},


  gridContainer: {
  flexDirection: "row",
  flexWrap: "wrap",
  justifyContent: "space-between",
},

gridCard: {
  width: "48%",
  aspectRatio: 1, // 🔑 makes it square
  backgroundColor: "#1A1C1E",
  borderRadius: 20,
  padding: 16,
  marginBottom: 15,
  justifyContent: "space-between",
},

gridEmoji: {
  fontSize: 34,
},

gridTitle: {
  fontSize: 16,
  fontWeight: "700",
  color: "#FFF",
  marginTop: 10,
},

gridDesc: {
  fontSize: 12,
  color: "#94A3B8",
},

  container: { flex: 1, backgroundColor: "#F5F7FA" },
  content: { padding: 20 },

  card: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: "black",
    flexDirection: "row",
    justifyContent: "space-between"
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  chartPlaceholder: {
    height: 180,
    backgroundColor: "#FFF",
    borderRadius: 24,
    marginBottom: 30,
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
  },

  chartText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#6C727A",
  },

  greeting: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1A1C1E",
  },
  subtext: {
    fontSize: 16,
    color: "#6C727A",
    marginBottom: 25,
  },

  statsRow: {
    flexDirection: "row",
    gap: 15,
    marginBottom: 25,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFF",
    padding: 20,
    borderRadius: 20,
    borderLeftWidth: 5,
    borderLeftColor: "#2196F3",
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1A1C1E",
  },
  statLabel: {
    fontSize: 12,
    color: "#6C727A",
    fontWeight: "600",
    marginTop: 4,
  },

  actionCard: {
    backgroundColor: "#1A1C1E",
    padding: 25,
    borderRadius: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  actionTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "700",
  },
  actionSub: {
    color: "#94A3B8",
    fontSize: 13,
    marginTop: 4,
  },
  actionEmoji: {
    fontSize: 30,
  },
});
