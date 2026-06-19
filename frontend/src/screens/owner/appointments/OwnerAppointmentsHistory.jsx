import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  Image,
} from "react-native";
import { useTranslation } from "react-i18next";
import { useFocusEffect } from "@react-navigation/native";
import { appointmentApi } from "../../../api/appointmentApi";
import AppText from "../../../components/AppText";

export default function OwnerAppointmentsHistory({ navigation }) {
  const { t } = useTranslation();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const LIMIT = 20;

  const fetchAppointments = async (isLoadMore = false) => {
    try {
      const currentOffset = isLoadMore ? offset : 0;
      const res = await appointmentApi.getAllAppointments("owner", LIMIT, currentOffset);
      
      if (isLoadMore) {
        setAppointments(prev => [...prev, ...res.data]);
      } else {
        setAppointments(res.data);
      }
      
      setHasMore(res.hasMore);
      setOffset(currentOffset + LIMIT);
    } catch (error) {
      console.error("Error fetching appointments:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchAppointments(false);
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchAppointments(false);
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasMore && !loading && !refreshing) {
      setLoadingMore(true);
      fetchAppointments(true);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "COMPLETED": return "#10B981";
      case "PENDING": return "#F59E0B";
      case "ACCEPTED": return "#3B82F6";
      case "CONFIRMED": return "#8B5CF6";
      case "CANCELLED": return "#EF4444";
      case "REJECTED": return "#EF4444";
      default: return "#6B7280";
    }
  };

  const renderItem = ({ item }) => {
    const doctor = item.doctor || {};
    const formattedDate = new Date(item.created_at).toLocaleDateString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric'
    });

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => navigation.navigate("ViewAppointmentRequest", { appointment_id: item.id, role: "owner" })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.doctorInfo}>
            <View style={styles.avatarContainer}>
                {doctor.profile_photo ? (
                    <Image source={{ uri: doctor.profile_photo }} style={styles.avatar} />
                ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                        <AppText style={styles.avatarText}>
                            {doctor.full_name ? doctor.full_name.charAt(0).toUpperCase() : "?"}
                        </AppText>
                    </View>
                )}
            </View>
            <View>
              <AppText style={styles.doctorName}>Dr. {doctor.full_name || t("unknown_doctor")}</AppText>
              <AppText style={styles.dateText}>{formattedDate}</AppText>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
            <AppText style={[styles.statusText, { color: getStatusColor(item.status) }]}>
              {t(item.status.toLowerCase()) || item.status}
            </AppText>
          </View>
        </View>

        {item.cattles && item.cattles.length > 0 && (
          <View style={styles.cattleContainer}>
            <AppText style={styles.cattleLabel}>{t("cattle")}:</AppText>
            <AppText style={styles.cattleText}>
              {item.cattles.map(c => c.name || c.breed).join(", ")}
            </AppText>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={appointments}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator size="small" color="#10B981" style={{ marginVertical: 16 }} />
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <AppText style={styles.emptyText}>{t("no_appointments_found")}</AppText>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  doctorInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarPlaceholder: {
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#4B5563",
  },
  doctorName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 4,
  },
  dateText: {
    fontSize: 13,
    color: "#6B7280",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "bold",
  },
  cattleContainer: {
    flexDirection: "row",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  cattleLabel: {
    fontSize: 14,
    color: "#6B7280",
    marginRight: 6,
  },
  cattleText: {
    fontSize: 14,
    color: "#374151",
    flex: 1,
  },
  emptyContainer: {
    padding: 32,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
  },
});
