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

import FeedingMilkChart from '../../../components/FeedingMilkChart';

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
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!owner) {
    return (
      <View style={styles.center}>
        <Text>Unable to load data</Text>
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
        <FeedingMilkChart />

        {/* rest of your OwnerHome UI */}
      </View>
      
      <View style={styles.content}>
        <Text style={styles.greeting}>
          Hello, {owner.full_name}! 👋
        </Text>

        <Text style={styles.subtext}>
          Here is your herd&apos;s status today.
        </Text>

        {/* Stats Section */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{totalCattles}</Text>
            <Text style={styles.statLabel}>Total Cattle</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: '#FF5252' }]}>
            <Text style={styles.statNumber}>{inMilk}</Text>
            <Text style={styles.statLabel}>In Milk</Text>
          </View>
        </View>

        {/* Action Card */}
        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.9}
          onPress={() => navigation.navigate("HerdStatus")}
        >
          <View>
            <Text style={styles.actionTitle}>View Herd Status</Text>
            <Text style={styles.actionSub}>
              Manage cattle, add or remove animals
            </Text>
          </View>
          <Text style={styles.actionEmoji}>🐄</Text>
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
