import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { doctorApi } from "../../api/doctors";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';
import FadeInView from '../../components/animations/FadeInView';

const Card = ({ title, descr, iconName, onPress, delay = 0 }) => {
  return (
    <FadeInView delay={delay} style={{ marginBottom: 16 }}>
      <TouchableOpacity
        style={styles.card}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <View style={styles.cardContent}>
          <View style={styles.textContainer}>
            <Text style={[styles.cardTitle, theme.fonts.titleMedium, { color: colors.textPrimary }]}>{title}</Text>
            <Text style={[styles.cardDesc, theme.fonts.bodySmall, { color: colors.gray }]}>{descr}</Text>
          </View>
          <View style={[styles.iconContainer, { backgroundColor: colors.secondary + "15" }]}>
            <Icon name={iconName} size={32} color={colors.secondary} />
          </View>
        </View>
      </TouchableOpacity>
    </FadeInView>
  );
};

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
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!doctor) {
    return (
      <View style={styles.center}>
        <Text style={{color: colors.gray}}>Unable to load data</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
      }
    >
      <View style={styles.content}>

        <FadeInView delay={100} style={styles.greetingWrapper}>
          <Text style={[styles.greetingText, theme.fonts.headlineSmall, {color: colors.textPrimary}]}>
            Hello, Dr. {doctor.full_name?.split(' ')[0]}! 👋
          </Text>
          <Text style={[styles.subtext, theme.fonts.bodyMedium, {color: colors.gray}]}>
            Here is your daily summary
          </Text>
        </FadeInView>

        <Card
          title="Previous Medical Visits"
          descr="View your past consultations"
          iconName="clipboard-text-clock"
          delay={200}
          onPress={() => {}}
        />

        <Card
          title="Schedule Appointment"
          descr="Schedule a new medical visit"
          iconName="calendar-plus"
          delay={300}
          onPress={() => {}}
        />
        
        <Card
          title="My Profile"
          descr="Manage your licenses and qualifications"
          iconName="account-details"
          delay={400}
          onPress={() => {}}
        />

      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: colors.background 
  },
  content: { 
    padding: 24 
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background
  },
  greetingWrapper: {
    marginBottom: 24,
  },
  greetingText: {
    marginBottom: 4,
  },
  subtext: {
    marginBottom: 10,
  },
  card: {
    backgroundColor: colors.surface,
    padding: 20,
    borderRadius: theme.roundness,
    elevation: 3,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    borderLeftWidth: 4,
    borderLeftColor: colors.secondary,
  },
  cardContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  textContainer: {
    flex: 1,
    paddingRight: 10,
  },
  cardTitle: {
    marginBottom: 4,
    fontWeight: 'bold',
  },
  cardDesc: {
    opacity: 0.8,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
