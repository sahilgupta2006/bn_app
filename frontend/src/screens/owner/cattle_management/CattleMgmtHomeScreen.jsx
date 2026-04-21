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

import AppText from "../../../components/AppText";
import { useTranslation } from 'react-i18next';

import FeedingMilkChart from '../../../components/FeedingMilkChart';

export default function CattleMgmtHomeScreen() {
  const { t } = useTranslation();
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
      Alert.alert('Error', err?.error || t('failed_load_owner'));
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
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!owner) {
    return (
      <View style={styles.center}>
        <AppText>{t('unable_load_data')}</AppText>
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
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
     
      
      <View style={styles.content}>
        <AppText style={styles.greeting}>
          {t('hello')}{owner.full_name}! 👋
        </AppText>

        <AppText style={styles.subtext}>
          {t('herd_status_today')}
        </AppText>

        {/* Stats Section */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <AppText style={styles.statNumber}>{totalCattles}</AppText>
            <AppText style={styles.statLabel}>{t('total_cattle')}</AppText>
          </View>

          <View style={[styles.statCard, { borderLeftColor: '#FF5252' }]}>
            <AppText style={styles.statNumber}>{inMilk}</AppText>
            <AppText style={styles.statLabel}>{t('in_milk_stat')}</AppText>
          </View>
        </View>

        {/* Action Card */}
        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.9}
          onPress={() => navigation.navigate("HerdStatus")}
        >
          <View>
            <AppText style={styles.actionTitle}>{t('view_herd_status')}</AppText>
            <AppText style={styles.actionSub}>
              {t('manage_cattle_sub')}
            </AppText>
          </View>
          <AppText style={styles.actionEmoji}>🐄</AppText>
        </TouchableOpacity>

      </View>
    </ScrollView>
  );
}

/* ---------- Styles (UNCHANGED) ---------- */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  content: { padding: 20 },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  greeting: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1A1C1E',
  },
  subtext: {
    fontSize: 16,
    color: '#6C727A',
    marginBottom: 25,
  },

  statsRow: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 25,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFF',
    padding: 20,
    borderRadius: 20,
    borderLeftWidth: 5,
    borderLeftColor: '#2196F3',
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1A1C1E',
  },
  statLabel: {
    fontSize: 12,
    color: '#6C727A',
    fontWeight: '600',
    marginTop: 4,
  },

  actionCard: {
    backgroundColor: '#1A1C1E',
    padding: 25,
    borderRadius: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
  },
  actionSub: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 4,
  },
  actionEmoji: {
    fontSize: 30,
  },
});
