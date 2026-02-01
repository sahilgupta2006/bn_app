import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert
} from "react-native";
import { ownerApi } from "../../api/owners";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';
import { globalStyles } from '../../theme/styles';
import FadeInView from '../../components/animations/FadeInView';

const Card = ({ title, descr, iconName, onPress, color = colors.primary, delay = 0 }) => {
  return (
    <FadeInView delay={delay} style={{width: '48%', marginBottom: 16}}>
      <TouchableOpacity 
        style={[styles.tile, { borderColor: color }]} 
        onPress={onPress} 
        activeOpacity={0.9}
      >
        <View style={[styles.iconCircle, { backgroundColor: color + "15" }]}>
          <Icon name={iconName} size={36} color={color} />
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.tileTitle, theme.fonts.titleMedium, {color: colors.textPrimary}]}>{title}</Text>
          <Text style={[styles.tileDesc, theme.fonts.bodySmall, {color: colors.gray}]}>{descr}</Text>
        </View>
      </TouchableOpacity>
    </FadeInView>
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
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: colors.background}]}
      contentContainerStyle={{paddingBottom: 40}}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
      }
    >
      <View style={styles.header}>
        <View>
          <Text style={[theme.fonts.headlineSmall, {color: colors.textPrimary}]}>
            Hello, {owner.full_name}
          </Text>
          <Text style={[theme.fonts.bodyMedium, {color: colors.gray}]}>
            Welcome back to your farm
          </Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate("Settings")}>
           <Icon name="cog-outline" size={28} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={[theme.fonts.displayMedium, {color: colors.primary, fontWeight: 'bold'}]}>
            {owner.total_cattles}
          </Text>
          <Text style={[theme.fonts.labelMedium, {color: colors.gray, textTransform: 'uppercase'}]}>
            Total Cattle
          </Text>
        </View>
        <View style={[styles.statBox, {borderLeftWidth: 1, borderLeftColor: colors.border}]}>
          <Text style={[theme.fonts.displayMedium, {color: colors.secondary, fontWeight: 'bold'}]}>
            {owner.in_milk}
          </Text>
          <Text style={[theme.fonts.labelMedium, {color: colors.gray, textTransform: 'uppercase'}]}>
            In Milk
          </Text>
        </View>
      </View>

      <View style={styles.grid}>
        <Card
          title="Doctor Consultation"
          descr="Find Nearby Vets"
          iconName="stethoscope"
          color={colors.tileRed}
          delay={100}
          onPress={() => navigation.navigate("DoctorDiscovery")}
        />

        <Card
          title="Cattle Management"
          descr="View / Add cattle"
          iconName="cow"
          color={colors.tileGreen}
          delay={200}
          onPress={() => navigation.navigate("CattleMgmtStack")}
        />

        <Card
          title="Milk Production"
          descr="Record Daily Milk"
          iconName="water"
          color={colors.tileBlue}
          delay={300}
          onPress={() => {}}
        />

        <Card
          title="Feed Management"
          descr="Track Feed Stock"
          iconName="barley"
          color={colors.tileOrange}
          delay={400}
          onPress={() => {}}
        />

        <Card
          title="Cattle Trading"
          descr="Buy / Sell Cattle"
          iconName="handshake"
          color={colors.tilePurple}
          delay={500}
          onPress={() => {}}
        />
        
        <Card
          title="Reports"
          descr="Health & Milk Stats"
          iconName="file-chart"
          color={colors.tileTeal}
          delay={600}
          onPress={() => {}}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingBottom: 10,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 30,
    borderRadius: theme.roundness,
    paddingVertical: 20,
    elevation: 2,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  tile: {
    backgroundColor: colors.surface,
    borderRadius: theme.roundness,
    padding: 16,
    height: 160,
    justifyContent: 'space-between',
    elevation: 3,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    borderTopWidth: 4, 
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  tileTitle: {
    marginBottom: 4,
  },
  tileDesc: {
    opacity: 0.8,
  },
});
