import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Dimensions,
  SafeAreaView,
} from 'react-native';

const { width } = Dimensions.get('window');

// Dummy data for your cattle
const DUMMY_CATTLE = [
  {
    id: '1',
    tag: 'TAG-4022',
    breed: 'Holstein',
    status: 'Grazing',
    lastUpdate: '2 mins ago',
    health: 'Good',
  },
  {
    id: '2',
    tag: 'TAG-8812',
    breed: 'Jersey',
    status: 'Resting',
    lastUpdate: '15 mins ago',
    health: 'Check Needed',
  },
  {
    id: '3',
    tag: 'TAG-1009',
    breed: 'Angus',
    status: 'Stable',
    lastUpdate: '1 hour ago',
    health: 'Good',
  },
];

const OwnerMapScreen = () => {
  const renderCattleItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.tagWrapper}>
          <Text style={styles.tagEmoji}>🐮</Text>
          <View>
            <Text style={styles.tagName}>{item.tag}</Text>
            <Text style={styles.tagSub}>{item.breed}</Text>
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: item.health === 'Good' ? '#E8F5E9' : '#FFF3E0' }]}>
          <Text style={[styles.statusText, { color: item.health === 'Good' ? '#2E7D32' : '#EF6C00' }]}>
            {item.health}
          </Text>
        </View>
      </View>
      
      <View style={styles.cardFooter}>
        <Text style={styles.footerText}>📍 {item.status}</Text>
        <Text style={styles.footerText}>🕒 {item.lastUpdate}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* MAP VIEW PLACEHOLDER */}
      <View style={styles.mapArea}>
        <View style={styles.mapPlaceholder}>
          <Text style={styles.mapIcon}>🗺️</Text>
          <Text style={styles.mapText}>Interactive Map Loading...</Text>
          <Text style={styles.mapSubText}>GPS tracking active for {DUMMY_CATTLE.length} animals</Text>
        </View>
        
        {/* Floating Search Bar */}
        <View style={styles.floatingSearch}>
          <Text style={styles.searchText}>🔍 Search cattle tag...</Text>
        </View>
      </View>

      {/* CATTLE LIST SECTION (Bottom Sheet Look) */}
      <View style={styles.listSection}>
        <View style={styles.handle} />
        
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Live Tracking</Text>
          <TouchableOpacity style={styles.refreshBtn}>
            <Text style={styles.refreshBtnText}>Refresh</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={DUMMY_CATTLE}
          renderItem={renderCattleItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  mapArea: {
    height: '45%',
    width: '100%',
    backgroundColor: '#E2E8F0',
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapIcon: {
    fontSize: 50,
    marginBottom: 10,
  },
  mapText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#475569',
  },
  mapSubText: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 5,
  },
  floatingSearch: {
    position: 'absolute',
    top: 20,
    alignSelf: 'center',
    width: width * 0.9,
    backgroundColor: '#FFF',
    padding: 15,
    borderRadius: 15,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  searchText: {
    color: '#94A3B8',
    fontWeight: '500',
  },
  listSection: {
    flex: 1,
    backgroundColor: '#FFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -30, // Overlays on the map
    paddingHorizontal: 20,
  },
  handle: {
    width: 40,
    height: 5,
    backgroundColor: '#E2E8F0',
    borderRadius: 10,
    alignSelf: 'center',
    marginVertical: 15,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  listTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1E293B',
  },
  refreshBtn: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
  },
  refreshBtnText: {
    color: '#2196F3',
    fontWeight: '700',
    fontSize: 13,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tagWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagEmoji: {
    fontSize: 24,
    marginRight: 12,
  },
  tagName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  tagSub: {
    fontSize: 12,
    color: '#64748B',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  footerText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
});

export default OwnerMapScreen;