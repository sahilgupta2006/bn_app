import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  RefreshControl,
} from "react-native";
import { ownerApi } from "../../api/owners";

import AppText from "../../components/AppText";
import CowIcon from "../../components/icons/CowIcon";
import DoctorIcon from "../../components/icons/DoctorIcon";
import MilkIcon from "../../components/icons/MilkIcon";
import HealthIcon from "../../components/icons/HealthIcon";
import MoneyIcon from "../../components/icons/MoneyIcon";
import KnowledgeIcon from "../../components/icons/KnowledgeIcon";
import NotificationIcon from "../../components/icons/NotificationIcon";
import AnalyticsIcon from "../../components/icons/AnalyticsIcon";

import FarmBanner from "../../components/icons/FarmBanner";
import { FlatList } from "react-native-gesture-handler";

import { useTranslation } from 'react-i18next';
import { useAppContext } from "../../context/AppContext";

const QUICK_ACTIONS = [
  {
    id: "doctor",
    title: "consult_doctor",
    descr: "doctors_nearby",
    type: "doctor",
    route: "DoctorDiscovery",
  },
  {
    id: "cattle",
    title: "cattle_label",
    descr: "herd_summary",
    type: "cow",
    route: "CattleMgmtStack",
  },
  {
    id: "feed-milk",
    title: "log_feeding",
    descr: "feeding_trend",
    type: "feed-milk",
    route: "FeedMilk",
  },
  {
    id: "family-health",
    title: "family_health",
    descr: "view_records",
    type: "family-health",
    route: "OwnerAppointmentsHistory",
  },
  // {
  //   id: "trade",
  //   title: "trade_cattles",
  //   descr: "buy_sell",
  //   type: "trade-cattle",
  //   route: null,
  // },
  // {
  //   id: "knowledge",
  //   title: "knowledge",
  //   descr: "learn_more",
  //   type: "knowledge",
  //   route: null,
  // },
  {
    id: "notifications",
    title: "notifications",
    descr: "view_notifications",
    type: "notifications",
    route: "OwnerNotifications",
  },
  {
    id: "analytics",
    title: "analytics",
    descr: "view_analytics",
    type: "analytics",
    route: "Analytics",
  },
];


const Card = ({ title, descr, type, onPress, t, notifications }) => {
  return (
    <TouchableOpacity style={styles.tile} onPress={onPress} activeOpacity={0.85}>
      {(type === "cow") && <CowIcon />}
      {(type === "doctor") && <DoctorIcon />}
      {(type === "feed-milk") && <MilkIcon />}
      {(type === "family-health") && <HealthIcon />}
      {(type === "trade-cattle") && <MoneyIcon />}
      {(type === "knowledge") && <KnowledgeIcon />}
      {(type === "notifications") && (
        <View style={{position: "relative", alignSelf: "flex-start"}}>
          <NotificationIcon />
          {(notifications && notifications > 0) && (
            <View style={styles.notificationBadgeStyle}>
              <AppText style={{
                color: "white",
                fontSize: 10,
                fontWeight: "bold"
              }}>{notifications > 99 ? "99+" : notifications}</AppText>
            </View>
          )}
        </View>
      )}
      {(type === "analytics") && <AnalyticsIcon />}
       

      <View>
        <AppText style={styles.tileTitle}>{t(title)}</AppText>
        <AppText style={styles.tileDesc}>{t(descr)}</AppText>
      </View>
    </TouchableOpacity>
  );
};



export default function OwnerHomeScreen({navigation}) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const { notifications } = useAppContext();
  const unread = Object.values(notifications).filter(n => !n.read).length;

  // 🔹 Mock owner data (replace later)
  const [owner, setOwner] = useState({
    full_name: "",
    total_cattles: 0,
    in_milk: 0,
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
        throw new Error(error.message || "Could not reach the server");
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    
    try {
        await loadUser();
        setRefreshing(false);
    } catch (error) {
        setRefreshing(false);
        Alert.alert(t('error_fetch_user'), error.message || "Could not reach the server");
    }
  };

  useEffect(() => {
    onRefresh();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }


  return (
    <View style={{flex: 1, padding: 10}}>

      <FlatList 
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadUser}/>}
      data={QUICK_ACTIONS}
      numColumns={2}
        keyExtractor={(item) => item+item.id}
        ListHeaderComponent={
          <View style={{ position: "relative" }}>
          <AppText
            style={{
              position: "absolute",
              fontSize: 30,
              fontWeight: "bold",
              zIndex: 1,
            }}
          >
            {t('namaste')}, {owner.full_name}!
          </AppText>

          <FarmBanner
            style={{ borderRadius: 12, opacity: 0.7 }}
          />

          <Text style={[styles.attribution, { fontSize: 10 }]}>
            {t('nature_illustrations')}{" "}
            <Text
              style={styles.attributionLink}
              onPress={() =>
                Linking.openURL("https://storyset.com/nature")
              }
            >
              {t('storyset')}
            </Text>
          </Text>

          <AppText style={{ fontWeight: "700" }}>
            {t('quick_actions')}
          </AppText>
        </View>
        }
      renderItem={({ item }) => (
        // <View style={styles.grid}>
          <Card
            title={item.title}
            descr={item.descr}
            type={item.type}
            t={t}
            notifications={item.type === 'notifications' ? unread : undefined}
            onPress={
              item.route
                ? () => navigation.navigate(item.route, 
                    item.route === 'OwnerNotifications' 
                      ? { user_type: 'OWNER' } 
                      : undefined
                  )
                : undefined
            }
          />
        // </View>
  )}
/>
</View>)
};
    
/* ---------- Styles ---------- */

const styles = StyleSheet.create({
  attribution: {
    fontStyle: "italic",
    fontWeight: "100"
  },

  grid: {
  flexDirection: "row",
  flexWrap: "wrap",
  justifyContent: "space-between",
  marginTop: 10,
  // paddingRight: 10,
  paddingLeft: 10
},

tile: {
  width: "48%",
  aspectRatio: 1.35,              // rectangular, shrunken height to fit screen
  backgroundColor: "#FFFFFF",  // clean white
  borderRadius: 16,
  padding: 12,                 // optimized padding
  marginBottom: 12,
  marginRight: 10,
  justifyContent: "space-between", // separates top icon and bottom labels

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
  notificationBadgeStyle: {
    backgroundColor: "red",
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 6,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 4,
    position: "absolute",
    top: -6,
    right: -1,
  }
});
