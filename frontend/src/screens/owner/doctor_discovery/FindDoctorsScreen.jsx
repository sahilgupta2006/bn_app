import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Alert,
  PermissionsAndroid,
  ImageBackground,
} from "react-native";
import { useMemo, useEffect, useRef, useState } from "react";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import BottomSheet, {BottomSheetView} from "@gorhom/bottom-sheet";
import { FlatList } from "react-native-gesture-handler";

import Geolocation from "react-native-geolocation-service";
import Image from "react-native-image-fallback";
import { doctorApi } from "../../../api/doctors";

import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";

const FALLBACK_IMAGE = require("../../../assets/profile_placeholder.jpg");

/* ---------------- CARDS ---------------- */

const DoctorCard = ({ doctor, navigation }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => navigation.navigate("ViewDoctor", { doctor })}
      style={styles.smallCard}
    >
      <ImageBackground
        source={FALLBACK_IMAGE}
        style={styles.imageWrapperSmall}
        resizeMode="contain"
        imageStyle={{ borderRadius: theme.roundness }}
      >
        <Image
          source={{ uri: doctor.photo }}
          style={styles.image}
          resizeMode="cover"
        />
      </ImageBackground>

      <Text numberOfLines={1} style={[styles.cardName, theme.fonts.labelLarge]}>
        {doctor.full_name}
      </Text>
      <Text style={[styles.cardSub, theme.fonts.bodySmall]}>{doctor.phone_number}</Text>
    </TouchableOpacity>
  );
};

const DoctorListCard = ({ doctor, navigation }) => {
  return (
    <FadeInView>
        <TouchableOpacity
        activeOpacity={0.8}
        style={styles.listCard}
        onPress={() => navigation.navigate("ViewDoctor", { doctor })}
        >
        <ImageBackground
            source={FALLBACK_IMAGE}
            style={styles.imageWrapperList}
            resizeMode="contain"
            imageStyle={{ borderRadius: theme.roundness }}
        >
            <Image
            source={{ uri: doctor.photo }}
            style={styles.image}
            resizeMode="cover"
            />
        </ImageBackground>

        <View style={{ flex: 1, marginLeft: 10 }}>
            <View
            style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginBottom: 4,
            }}
            >
            <Text numberOfLines={1} style={[styles.cardName, theme.fonts.titleSmall]}>
                {doctor.full_name}
            </Text>
            <Text style={[styles.cardSub, theme.fonts.bodySmall]}>
                {Math.round(doctor.distance)} m
            </Text>
            </View>

            <FlatList
            data={[
                "General Veterinary Practice",
                "Artificial Insemination [AI]",
                "Surgery",
            ]}
            keyExtractor={(item, i) => `${item}-${i}`}
            renderItem={({ item }) => (
                <View style={styles.tag}>
                <Text style={[styles.tagText, theme.fonts.labelSmall]}>{item}</Text>
                </View>
            )}
            />
        </View>

        <Icon name="chevron-right" size={20} color={colors.gray} />
        </TouchableOpacity>
    </FadeInView>
  );
};

/* ---------------- SCREEN ---------------- */

export default function FindDoctorsScreen({ navigation }) {
  const [searchString, setSearchString] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [nearbyDoctors, setNearbyDoctors] = useState([]);

  const snapPoints = useMemo(() => ["90%"], []);
  const bottomSheetRef = useRef(null);
  const [range, setRange] = useState(5);

  const fetchCoordinates = async () => {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
    );

    if (granted !== PermissionsAndroid.RESULTS.GRANTED) return;

    Geolocation.getCurrentPosition(
      (pos) =>
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }),
      (err) =>
        Alert.alert("Location error", err.message || "Unknown error"),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  useEffect(() => {
    fetchCoordinates();
  }, []);

  useEffect(() => {
    // Alert.alert("BottomSheet ref:", String(bottomSheetRef.current));
  }, []);

  useEffect(() => {
    if (!coords.lat || !coords.lng || !range) return;

    const load = async () => {
      try {
        const res = await doctorApi.getNearby({
          lat: coords.lat,
          lng: coords.lng,
          distKm: range,
        });
        setNearbyDoctors(res);
      } catch (e) {
        Alert.alert("Error", "Failed to fetch nearby doctors");
      }
    };

    load();
  }, [coords, range]);

  const handleRangeClick = () => {
    if (!bottomSheetRef.current) return;
    // Alert.alert("test")

    bottomSheetRef.current?.snapToIndex(0);
    // Alert.alert("test")
    
  }

  const SECTIONS = ["HEADER", "FAVORITES", "TITLE", "NEARBY"];

  const renderSection = ({ item }) => {
    switch (item) {
      case "HEADER":
        return (
          <FadeInView delay={100} style={styles.searchRow}>
            <TextInput
              style={[styles.searchBar, theme.fonts.bodyMedium]}
              placeholderTextColor={colors.gray}
              placeholder="Search a doctor..."
              value={searchString}
              onChangeText={setSearchString}
            />
            <Icon style={{backgroundColor: colors.surface, padding: 8, borderRadius: 5, elevation: 2}} name="magnify" size={22} color={colors.textPrimary} />
          </FadeInView>
        );

      case "FAVORITES":
        return (
          <FadeInView delay={200}>
            <Text style={[styles.sectionTitle, theme.fonts.titleMedium]}>Favorite Doctors</Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={nearbyDoctors}
              keyExtractor={(item, i) => `${item.phone_number}-${i}`}
              renderItem={({ item }) => (
                <DoctorCard doctor={item} navigation={navigation} />
              )}
            />
          </FadeInView>
        );

      case "TITLE":
        return (
          <FadeInView delay={300} style={styles.titleRow}>
            <Text style={[styles.sectionTitle, theme.fonts.titleMedium]}>Doctors Nearby You</Text>
              <View style={{flexDirection: "row"}}>
                <TouchableOpacity onPress={handleRangeClick}>
                  <Text style={[styles.linkText, {color: colors.gray, marginRight: 8}]}>{range} KM</Text>
                </TouchableOpacity>

              <TouchableOpacity onPress={() => navigation.navigate("DoctorsOnMap", {nearbyDoctors})}>
                {/* <View style={{flexDirection: "row"}}> */}
                  <Text style={styles.linkText}>Show on Map</Text>
                {/* </View> */}
              </TouchableOpacity>
              </View>
            
          </FadeInView>
        );

      case "NEARBY":
        return (
          <FlatList
            scrollEnabled={false}
            data={nearbyDoctors}
            keyExtractor={(item, i) => `${item.phone_number}-${i}`}
            renderItem={({ item }) => (
              <DoctorListCard doctor={item} navigation={navigation} />
            )}
          />
        );

      default:
        return null;
    }
  };

    return (
  <View style={{ flex: 1 }}>
    <FlatList
      data={SECTIONS}
      keyExtractor={(item, i) => `${item}-${i}`}
      renderItem={renderSection}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={fetchCoordinates}
          colors={[colors.primary]}
        />
      }
      contentContainerStyle={styles.container}
    />

    <BottomSheet
      ref={bottomSheetRef}
      snapPoints={snapPoints}
      index={-1}
      enablePanDownToClose
    >
      <BottomSheetView style={{ padding: 16 }}>
        <FlatList
          data={[5, 10, 15, 20, 25]}
          horizontal
          keyExtractor={(item) => item.toString()}
          contentContainerStyle={{ paddingVertical: 10 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => setRange(item)}
              style={{
                backgroundColor: range === item ? colors.primary : colors.surface,
                paddingVertical: 12,
                paddingHorizontal: 16,
                marginRight: 10,
                borderRadius: theme.roundness,
                elevation: 3,
              }}
            >
              <Text
                style={{
                  color: range === item ? colors.white : colors.textPrimary,
                  fontWeight: "600",
                }}
              >
                {item} KM
              </Text>
            </TouchableOpacity>
          )}
        />
      </BottomSheetView>
    </BottomSheet>

  </View>
);

    

}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: colors.background,
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },

  searchBar: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: theme.roundness,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 8,
    color: colors.textPrimary,
    elevation: 2,
  },

  sectionTitle: {
    marginVertical: 12,
    color: colors.textSecondary,
  },

  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  linkText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: 'bold',
  },

  smallCard: {
    width: 100,
    backgroundColor: colors.surface,
    borderRadius: theme.roundness,
    padding: 8,
    alignItems: "center",
    marginRight: 10,
    elevation: 2,
  },

  listCard: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: theme.roundness,
    padding: 12,
    marginBottom: 10,
    alignItems: "center",
    elevation: 1,
  },

  imageWrapperSmall: {
    width: 80,
    height: 80,
    borderRadius: theme.roundness,
    overflow: "hidden",
    backgroundColor: colors.background,
    marginBottom: 6,
  },

  imageWrapperList: {
    width: 42,
    height: 42,
    borderRadius: theme.roundness,
    overflow: "hidden",
    backgroundColor: colors.background,
  },

  image: {
    width: "100%",
    height: "100%",
  },

  cardName: {
    color: colors.textPrimary,
    marginTop: 4,
  },

  cardSub: {
    color: colors.textSecondary,
  },

  tag: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginBottom: 4,
    alignSelf: "flex-start",
    backgroundColor: colors.background,
  },

  tagText: {
    color: colors.textSecondary,
  },
});
