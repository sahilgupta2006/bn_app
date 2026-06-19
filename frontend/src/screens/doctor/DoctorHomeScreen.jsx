import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { doctorApi } from "../../api/doctors";

import AppText from "../../components/AppText";
import CowIcon from "../../components/icons/CowIcon";
import DoctorIcon from "../../components/icons/DoctorIcon";
import MilkIcon from "../../components/icons/MilkIcon";
import HealthIcon from "../../components/icons/HealthIcon";
import MoneyIcon from "../../components/icons/MoneyIcon";
import KnowledgeIcon from "../../components/icons/KnowledgeIcon";
import NotificationIcon from "../../components/icons/NotificationIcon";
import AnalyticsIcon from "../../components/icons/AnalyticsIcon";
import RecordIcon from "../../components/icons/RecordIcon";
import { useAppContext } from "../../context/AppContext";



import { useTranslation } from "react-i18next";

// /* ---------------- DUMMY VISITS (DEMO DATA) ---------------- */

// const DUMMY_VISITS = [
//   {
//     id: "1",
//     farmer: "Ramesh Yadav",
//     address: "Bhadohi",
//     cattle: "Cow · Jersey",
//     issue: "Fever & loss of appetite",
//     date: "2025-01-12",
//   },
//   {
//     id: "2",
//     farmer: "Suresh Patel",
//     address: "Mirzapur",
//     cattle: "Buffalo · Murrah",
//     issue: "Artificial Insemination",
//     date: "2025-01-10",
//   },
//   {
//     id: "3",
//     farmer: "Mahesh Kumar",
//     address: "Prayagraj",
//     cattle: "Cow · Sahiwal",
//     issue: "Mastitis treatment",
//     date: "2025-01-08",
//   },
// ];

const Card = ({title, descr, type, onPress, notifications}) => {
  return (
    <View style={{
      paddingLeft: 5,
      paddingRight: 5,
      paddingBottom: 10
    }}>
          <TouchableOpacity style={
            {
            padding: 10,
            borderRadius: 10,
            backgroundColor: "white",
            flexDirection: "row",
            justifyContent: "space-between",
            elevation:2
          }
          }
          onPress={(onPress === undefined) ? (() => {}) : (onPress)}>
          <View>
            <AppText style={{fontSize: 18, color: "black", fontWeight: "bold"}}>{title}</AppText>
            <AppText style={{fontSize: 10, color: "black"}}>{descr}</AppText>
          </View>
            {(type === "cow") && <CowIcon />}
            {(type === "doctor") && <DoctorIcon />}
            {(type === "feed-milk") && <MilkIcon />}
            {(type === "family-health") && <HealthIcon />}
            {(type === "trade-cattle") && <MoneyIcon />}
            {(type === "knowledge") && <KnowledgeIcon />}
            {(type === "notifications") && (
              <View style={{position: "relative", alignSelf: "flex-start"}}>
                <NotificationIcon  />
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
            {(type === "record") && <RecordIcon />}
            
          </TouchableOpacity>
        </View>
  )
}

/* ---------------------------------------------------------- */

export default function DoctorHomeScreen({navigation}) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [doctor, setDoctor] = useState(null);

  const { notifications } = useAppContext();
  const unread = Object.values(notifications).filter(n => !n.read).length;
  // Alert.alert("test", JSON.stringify(notifications));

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
        <AppText>{t('unable_load_data')}</AppText>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
    >
      <View style={styles.content}>

        <View style={styles.greetingWrapper}>
          <AppText style={styles.greetingText}>
            Namaste, Dr. {doctor.full_name.split(" ")[0]}! 👋
          </AppText>
        </View>

        <Card
        title={t('prev_medical_visits')}
        descr={t('view_prev_medical')}
        type={"record"}
        onPress={() => navigation.navigate("DoctorAppointmentsHistory")}
        >
        </Card>

        <Card title={t('schedule_appt')} 
        descr={t('schedule_new_visit')}
        type={"doctor"}>
        </Card>
        
        <Card title={t('notifications')} 
        descr={t('view_appt_requests')}
        type={"notifications"}
        notifications={unread}
        onPress={() => {
          navigation.navigate("ViewNotificationList", {
            user_type: "DOCTOR"
          });
        }}>
        </Card>

      </View>
    </ScrollView>
  );
}

/* --------------------------- STYLES --------------------------- */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA" },
  content: { padding: 20 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  greetingWrapper: {
    marginBottom: 6,
    paddingBottom: 10
  },

  greetingText: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1A1C1E",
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
