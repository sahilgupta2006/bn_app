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
  ActivityIndicator,
} from "react-native";
import { useMemo, useEffect, useRef, useState } from "react";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import AppText from "../../../components/AppText";


import BottomSheet, {BottomSheetView} from "@gorhom/bottom-sheet";
import { FlatList } from "react-native-gesture-handler";

import Geolocation from "react-native-geolocation-service";
import Image from "react-native-image-fallback";
import { doctorApi } from "../../../api/doctors";
import { useTranslation } from 'react-i18next';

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
        imageStyle={{ borderRadius: 10 }}
      >
        <Image
          source={{ uri: doctor.profile_photo }}
          style={styles.image}
          resizeMode="cover"
        />
      </ImageBackground>

      <AppText numberOfLines={1} style={styles.cardName}>
        {doctor.full_name}
      </AppText>
      <AppText style={styles.cardSub}>{doctor.phone_number}</AppText>
    </TouchableOpacity>
  );
};

const DoctorListCard = ({ doctor, navigation }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      style={styles.listCard}
      onPress={() => navigation.navigate("ViewDoctor", { doctor })}
    >
      <ImageBackground
        source={FALLBACK_IMAGE}
        style={styles.imageWrapperList}
        resizeMode="contain"
        imageStyle={{ borderRadius: 10 }}
      >
        <Image
          source={{ uri: doctor.profile_photo }}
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
          <View style={{flexDirection: "row", alignItems: "center", flex: 1}}>
              <AppText numberOfLines={1} style={[styles.cardName, { flexShrink: 1 }]}>
                {doctor.full_name}
              </AppText>
              {doctor.reviewed ? (
                <Icon name="shield-check" size={14} color="#10B981" style={{marginLeft: 4}} />
              ) : (
                <Icon name="shield-alert-outline" size={14} color="#F87171" style={{marginLeft: 4}} />
              )}
              <View style={{flexDirection: "row", alignItems: "center", marginLeft: 8, backgroundColor: "#E5E7EB", paddingHorizontal: 4, borderRadius: 4}}>
              <Icon name="check-circle" size={12} color="#10B981" />
              <AppText style={{fontSize: 10, marginLeft: 2, color: "#374151"}}>{doctor.completed_appointments_count || 0}</AppText>
            </View>
          </View>
          <AppText style={styles.cardSub}>
            {Math.round(doctor.distance)} m
          </AppText>
        </View>

        <FlatList
          data={doctor.specifications}
          keyExtractor={(item, i) => `${item}-${i}`}
          renderItem={({ item }) => (
            <View style={styles.tag}>
              <AppText style={styles.tagText}>{item}</AppText>
            </View>
          )}
        />
      </View>

      <Icon name="chevron-right" size={20} color="#9CA3AF" />
    </TouchableOpacity>
  );
};

/* ---------------- SCREEN ---------------- */

export default function FindDoctorsScreen({ navigation }) {
  const { t } = useTranslation();
  const [searchString, setSearchString] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [nearbyDoctors, setNearbyDoctors] = useState([]);

  const [searchResults, setSearchResults] = useState([]);
  const [searchActive, setSearchActive] = useState(false);

  const [doctorSpecs, setDoctorSpecs] = useState([]);

  const [hasMoreNearby, setHasMoreNearby] = useState(true);
  const [loadingMoreNearby, setLoadingMoreNearby] = useState(false);
  const [nearbyOffset, setNearbyOffset] = useState(0);

  const [hasMoreSearch, setHasMoreSearch] = useState(true);
  const [loadingMoreSearch, setLoadingMoreSearch] = useState(false);
  const [searchOffset, setSearchOffset] = useState(0);

  const [allDoctors, setAllDoctors] = useState([]);
  const [hasMoreAll, setHasMoreAll] = useState(true);
  const [loadingMoreAll, setLoadingMoreAll] = useState(false);
  const [allOffset, setAllOffset] = useState(0);

  const [favoriteDoctors, setFavoriteDoctors] = useState([]);

  const LIMIT = 20;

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
        Alert.alert(t('location_error'), err.message || t('unknown_error')),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const handleActivateSearch = () => {
    const b = searchActive;
    setSearchActive(!b);
  }

  const handleSearchString = async (isLoadMore = false) => {
    try {
      const currentOffset = isLoadMore === true ? searchOffset : 0;
      if (isLoadMore === true) setLoadingMoreSearch(true);
      else setRefreshing(true);
      
      const res = await doctorApi.searchDoctor({
          doctorName: searchString, 
          categories: doctorSpecs,
          limit: LIMIT,
          offset: currentOffset
      });

      if (isLoadMore === true) {
          setSearchResults(prev => [...prev, ...res.data]);
      } else {
          setSearchResults(res.data);
      }
      setHasMoreSearch(res.hasMore);
      setSearchOffset(currentOffset + LIMIT);
    } catch (error) {
      Alert.alert(t('err_fetch_doctors'), error.error || error.message || t('err_server'));
    } finally {
        setRefreshing(false);
        setLoadingMoreSearch(false);
    }
  };

  useEffect(() => {
    fetchCoordinates();
  }, []);

  useEffect(() => {
    // Alert.alert("BottomSheet ref:", String(bottomSheetRef.current));
  }, []);

  const loadNearby = async (isLoadMore = false) => {
      if (!coords.lat || !coords.lng) return;
      if (isLoadMore && loadingMoreNearby) return;
      
      try {
        const currentOffset = isLoadMore === true ? nearbyOffset : 0;
        if (isLoadMore === true) setLoadingMoreNearby(true);
        else setRefreshing(true);

        const res = await doctorApi.getNearby({
          lat: coords.lat,
          lng: coords.lng,
          distKm: range,
          limit: LIMIT,
          offset: currentOffset
        });
        
        if (isLoadMore === true) {
            setNearbyDoctors(prev => [...prev, ...res.data]);
        } else {
            setNearbyDoctors(res.data);
        }
        setHasMoreNearby(res.hasMore);
        setNearbyOffset(currentOffset + LIMIT);
      } catch (e) {
        Alert.alert("Error", t('failed_fetch_nearby_docs', 'Failed to fetch nearby doctors'));
      } finally {
        if (isLoadMore === true) setLoadingMoreNearby(false);
        else setRefreshing(false);
      }
  };

  const loadFavorites = async () => {
      try {
          const res = await doctorApi.getFavoriteDoctors(20, 0);
          setFavoriteDoctors(res.data);
      } catch (e) {
          console.error("Failed to load favorites", e);
      }
  };

  useEffect(() => {
    loadFavorites();
  }, []);

    const loadAllDoctors = async (isLoadMore = false) => {
        if (isLoadMore && loadingMoreAll) return;
        
        try {
          const currentOffset = isLoadMore === true ? allOffset : 0;
          if (isLoadMore === true) setLoadingMoreAll(true);
          else setRefreshing(true);

          const res = await doctorApi.getAllDoctors(LIMIT, currentOffset);
          
          if (isLoadMore === true) {
              setAllDoctors(prev => [...prev, ...res.data]);
          } else {
              setAllDoctors(res.data);
          }
          setHasMoreAll(res.hasMore);
          setAllOffset(currentOffset + LIMIT);
        } catch (e) {
          Alert.alert("Error", t('err_fetch_doctors', 'Failed to fetch doctors'));
        } finally {
          if (isLoadMore === true) setLoadingMoreAll(false);
          else setRefreshing(false);
        }
    };

    useEffect(() => {
      if (!coords.lat || !coords.lng || !range) return;
      loadNearby(false);
      loadAllDoctors(false);
    }, [coords, range]);

  const handleLoadMore = () => {
      if (searchResults.length > 0) {
          if (!loadingMoreSearch && hasMoreSearch) {
              handleSearchString(true);
          }
      } else {
          if (!loadingMoreAll && hasMoreAll) {
              loadAllDoctors(true);
          }
      }
  };

  const handleRangeClick = () => {
    if (!bottomSheetRef.current) return;
    // Alert.alert("test")

    bottomSheetRef.current?.snapToIndex(0);
    // Alert.alert("test")
    
  }

  const SECTIONS = ["HEADER", "FAVORITES", "TITLE", "NEARBY", "ALL_TITLE", "ALL_DOCTORS"];
  const DOCTOR_SPECS = [
    t('spec_gen_vet'),
    t('spec_field'),
    t('spec_ai'),
    t('spec_pd'),
    t('spec_estrus'),
    t('spec_surgery'),
    t('spec_infert'),
    t('spec_semen'),
    t('spec_mastitis'),
    t('spec_nutrition'),
    t('spec_ortho'),
    t('spec_cert'),
    t('spec_insur')
  ];

  const renderSection = ({ item }) => {
    switch (item) {
      case "HEADER":
        return (
          <View>
            <View style={styles.searchRow}>
              <View style={styles.searchBar}>
                <TextInput
                  style={styles.searchBar}
                  placeholderTextColor={"gray"}
                  placeholder={t('search_doctor_ph')}
                  value={searchString}
                  // onFocus={() => handleActivateSearch()}
                  onChangeText={(v) => setSearchString(v)}
                />
                <FlatList 
                data={DOCTOR_SPECS}
                horizontal
                renderItem={({item}) => (
                  <TouchableOpacity style={[{backgroundColor: "#e7e5e8", padding: 5, borderRadius: 5, marginLeft: 2}, (doctorSpecs.includes(item)) && {backgroundColor: "#2563eb"}]}
                  onPress={() => {
                    setDoctorSpecs(prev =>
                    prev.includes(item)
                      ? prev.filter(x => x !== item)
                      : [...prev, item]
                  );
                  }}>
                    <Text style={(doctorSpecs.includes(item) && {color: "#ffffff"})}>{item}</Text>
                  </TouchableOpacity>)}
              />
              </View>
              <View style={{flexDirection: "column", alignItems: "space-between"}}>
                  <TouchableOpacity>
                    <Icon onPress={() => handleSearchString(false)} style={{backgroundColor: "#ffffff", padding: 8, borderRadius: 5, elevation: 2}} name="magnify" size={22} color="#111827" />
                  </TouchableOpacity>
                  {(searchResults.length > 0) && (<TouchableOpacity>
                    <Icon onPress={() => {
                      setSearchString("");
                      setSearchResults((prev) => {return []});
                      }} style={{backgroundColor: "#ffffff", padding: 8, borderRadius: 5, elevation: 2}} name="close" size={22} color="#111827" />
                  </TouchableOpacity>)}
              </View>
            </View>
            {(searchResults.length > 0) && (<View>
              <Text style={styles.sectionTitle}>{t('search_results')}</Text>
              <FlatList
              scrollEnabled={false}
              data={searchResults}
              keyExtractor={(item, i) => `${item.phone_number}-${i}`}
              renderItem={({ item }) => (
                <DoctorListCard doctor={item} navigation={navigation} />
              )}
            />
            </View>)}
            
          </View>
        );

      case "FAVORITES":
        if (searchResults.length === 0 && favoriteDoctors.length > 0) {
          return (
          <>
            <AppText style={styles.sectionTitle}>{t('favorite_doctors')}</AppText>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={favoriteDoctors}
              keyExtractor={(item, i) => `${item.phone_number}-${i}`}
              renderItem={({ item }) => (
                <DoctorCard doctor={item} navigation={navigation} />
              )}
            />
          </>
        );
        } else return null;
        

      case "TITLE":
        if (searchResults.length === 0) return (
          <View style={styles.titleRow}>
            <AppText style={styles.sectionTitle}>{t('doctors_nearby_you')}</AppText>
              <View style={{flexDirection: "row"}}>
                <TouchableOpacity onPress={handleRangeClick}>
                  <AppText style={[styles.linkText, {color: "gray", marginRight: 8}]}>{range} {t('km')}</AppText>
                </TouchableOpacity>

              <TouchableOpacity onPress={() => navigation.navigate("DoctorsOnMap", {nearbyDoctors})}>
                {/* <View style={{flexDirection: "row"}}> */}
                  <AppText style={styles.linkText}>{t('show_on_map')}</AppText>
                {/* </View> */}
              </TouchableOpacity>
              </View>
            
          </View>
        );
        else return null;

        case "NEARBY":
          if (searchResults.length === 0) return (
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={nearbyDoctors}
              keyExtractor={(item, i) => `${item.phone_number}-${i}`}
              renderItem={({ item }) => (
                <DoctorCard doctor={item} navigation={navigation} />
              )}
              onEndReached={() => {
                  if (hasMoreNearby && !loadingMoreNearby) loadNearby(true);
              }}
              onEndReachedThreshold={0.5}
            />
          );
          else return null;

        case "ALL_TITLE":
          if (searchResults.length === 0) return (
            <View style={styles.titleRow}>
              <AppText style={styles.sectionTitle}>{t('all_doctors', 'All Doctors')}</AppText>
            </View>
          );
          else return null;

        case "ALL_DOCTORS":
          if (searchResults.length === 0) return (
            <FlatList
              scrollEnabled={false}
              data={allDoctors}
              keyExtractor={(item, i) => `${item.phone_number}-all-${i}`}
              renderItem={({ item }) => (
                <DoctorListCard doctor={item} navigation={navigation} />
              )}
            />
          );
          else return null;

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
        />
      }
      contentContainerStyle={styles.container}
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.5}
      ListFooterComponent={
          (loadingMoreSearch || loadingMoreNearby) ? (
              <ActivityIndicator size="small" color="#2563EB" style={{marginVertical: 16}} />
          ) : null
      }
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
                backgroundColor: range === item ? "#2563EB" : "#FFF",
                paddingVertical: 12,
                paddingHorizontal: 16,
                marginRight: 10,
                borderRadius: 10,
                elevation: 3,
              }}
            >
              <AppText
                style={{
                  color: range === item ? "#FFF" : "#000",
                  fontWeight: "600",
                }}
              >
                {item} {t('km')}
              </AppText>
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
    backgroundColor: "#F7F8FA",
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },

  searchBar: {
    flex: 1,
    backgroundColor: "#FFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 8,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginVertical: 12,
  },

  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  linkText: {
    fontSize: 12,
    color: "#2563EB",
  },

  smallCard: {
    width: 100,
    backgroundColor: "#FFF",
    borderRadius: 14,
    padding: 8,
    alignItems: "center",
    marginRight: 10,
  },

  listCard: {
    flexDirection: "row",
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    alignItems: "center",
  },

  imageWrapperSmall: {
    width: 80,
    height: 80,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#EEE",
    marginBottom: 6,
  },

  imageWrapperList: {
    width: 42,
    height: 42,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#EEE",
  },

  image: {
    width: "100%",
    height: "100%",
  },

  cardName: {
    fontSize: 13,
    fontWeight: "700",
  },

  cardSub: {
    fontSize: 11,
    color: "#6B7280",
  },

  tag: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginBottom: 4,
    alignSelf: "flex-start",
  },

  tagText: {
    fontSize: 10,
    color: "#374151",
  },
});
