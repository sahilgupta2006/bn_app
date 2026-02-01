import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { ownerApi } from '../../../api/owners';

import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

export default function CattleMgmtHomeScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [owner, setOwner] = useState(null);

  const navigation = useNavigation();

  const fetchOwner = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await ownerApi.getMe();
      setOwner(data);
    } catch (err) {
      Alert.alert('Error', err?.error || 'Failed to load owner data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // 🔥 Auto refresh whenever screen is focused
  useFocusEffect(
    useCallback(() => {
      fetchOwner(true);
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchOwner(true);
  };

  if (loading && !owner) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!owner) {
    return (
      <View style={styles.center}>
        <Text style={{color: colors.textSecondary}}>Unable to load data</Text>
      </View>
    );
  }

  // Safe fallbacks (DB fields)
  const totalCattles = owner.total_cattles ?? 0;
  const inMilk = owner.in_milk ?? 0;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
      }
    >
     
      
      <View style={styles.content}>
        <FadeInView delay={100}>
            <Text style={[styles.greeting, theme.fonts.headlineMedium]}>
            Hello, {owner.full_name}! 👋
            </Text>

            <Text style={[styles.subtext, theme.fonts.bodyMedium]}>
            Here is your herd&apos;s status today.
            </Text>
        </FadeInView>

        {/* Stats Section */}
        <FadeInView delay={200} style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, theme.fonts.displaySmall]}>{totalCattles}</Text>
            <Text style={[styles.statLabel, theme.fonts.labelMedium]}>Total Cattle</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: colors.error }]}>
            <Text style={[styles.statNumber, theme.fonts.displaySmall]}>{inMilk}</Text>
            <Text style={[styles.statLabel, theme.fonts.labelMedium]}>In Milk</Text>
          </View>
        </FadeInView>

        {/* Action Card */}
        <FadeInView delay={300}>
            <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.9}
            onPress={() => navigation.navigate("HerdStatus")}
            >
            <View>
                <Text style={[styles.actionTitle, theme.fonts.titleMedium]}>View Herd Status</Text>
                <Text style={[styles.actionSub, theme.fonts.bodySmall]}>
                Manage cattle, add or remove animals
                </Text>
            </View>
            <Icon name="cow" size={32} color={colors.white} />
            </TouchableOpacity>
        </FadeInView>

      </View>
    </ScrollView>
  );
}

/* ---------- Styles (UNCHANGED) ---------- */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20 },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  greeting: {
    color: colors.textPrimary,
  },
  subtext: {
    color: colors.textSecondary,
    marginBottom: 25,
  },

  statsRow: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 25,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 20,
    borderRadius: theme.roundness,
    borderLeftWidth: 5,
    borderLeftColor: colors.primary,
    elevation: 3,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statNumber: {
    color: colors.textPrimary,
  },
  statLabel: {
    color: colors.textSecondary,
    marginTop: 4,
  },

  actionCard: {
    backgroundColor: colors.primary,
    padding: 25,
    borderRadius: theme.roundness,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  actionTitle: {
    color: colors.white,
  },
  actionSub: {
    color: colors.lightGray,
    marginTop: 4,
  },
  actionEmoji: {
    fontSize: 30,
  },
});
