import { StyleSheet, Text, View, TextInput, FlatList, Image, TouchableOpacity, RefreshControl, Alert, PermissionsAndroid, Linking } from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import Geolocation from "react-native-geolocation-service";
import { doctorApi } from '../../../api/doctors';

/* ---------------- DUMMY DATA ---------------- */

const DUMMY_DATA = [
  {
    phone_number: "1",
    doctor_name: "Sahil Gupta",
    email: "sahil@vetcare.com",
    rating: 4.6,
    type: "Vet Doctor",
    speciality: "Vet Doctor",
    address: "IIIT Allahabad, Prayagraj, UP"
  },
  {
    phone_number: "2",
    doctor_name: "Avin Malpani",
    email: "avin@vetcare.com",
    rating: 4.3,
    type: "Vet Professional",
    speciality: "Vet Professional",
    address: "Civil Lines, Prayagraj, UP"
  },
  {
    phone_number: "3",
    doctor_name: "Shivam Kumar",
    email: "shivam@vetcare.com",
    rating: 4.8,
    type: "Artificial Inseminator Technician",
    speciality: "Artificial Inseminator Technician",
    address: "Naini, Prayagraj, UP"
  },
  {
    phone_number: "4",
    doctor_name: "Vivek Nair",
    email: "vivek@vetcare.com",
    rating: 4.4,
    type: "Vet Doctor",
    speciality: "Vet Doctor",
    address: "Jhunsi, Prayagraj, UP"
  },
  {
    phone_number: "5",
    doctor_name: "Rakesh Mali",
    email: "rakesh@vetcare.com",
    rating: 4.1,
    type: "Vet Professional",
    speciality: "Vet Professional",
    address: "Katra, Prayagraj, UP"
  }
];

/* ---------------- CARDS ---------------- */

const DoctorCard = ({ doctor, navigation }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() =>
        navigation.navigate("ViewDoctor", { doctor })
      }
    >
      <View style={styles.smallCard}>
        <Image 
          source={{ uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRMcL4AEbLTIBKLFW09-AXSjpXEPXAVBHF5Qw&s" }}
          style={styles.avatarStyle}
        />
        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.cardName}>
          {doctor.doctor_name}
        </Text>
        <Text style={styles.cardSub}>{doctor.phone_number}</Text>
      </View>
    </TouchableOpacity>
  );
};

const DoctorListCard = ({ doctor, navigation }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      style={{ marginBottom: 8 }}
      onPress={() =>
        navigation.navigate("ViewDoctor", { doctor })
      }
    >
      <View style={styles.listCard}>
        <Image 
          source={{ uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRMcL4AEbLTIBKLFW09-AXSjpXEPXAVBHF5Qw&s" }}
          style={[styles.avatarStyle, { marginRight: 10 }]}
        />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} ellipsizeMode="tail" style={styles.cardName}>
            {doctor.full_name}
          </Text>
          <Text style={styles.cardSub}></Text>
        </View>
        <Icon name="chevron-right" size={20} color="#9CA3AF" />
      </View>
    </TouchableOpacity>
  );
};

/* ---------------- SCREEN ---------------- */

export default function FindDoctorsScreen({ navigation }) {
  const [searchString, setSearchString] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [locationPermissionGranted, setLocationPermissionGranted] = useState(false);
  const [coords, setCoords] = useState({lat:null, lng:null});

  const [nearbyDoctors, setNearbyDoctors] = useState([]);

  const filteredData = DUMMY_DATA.filter(d =>
    d.doctor_name.toLowerCase().includes(searchString.toLowerCase())
  );

  const SECTIONS = [
    { type: "HEADER" },
    { type: "LIST" },
    { type: "TITLE" },
    { type: "NEARBY" }
  ];

  const checkPermissions = async () => {
    const b = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);

    if (b) {
      setLocationPermissionGranted(true);
      return true;
    }

    return false;
  };

  const askForPermissions = async () => {
    const status = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);

    if (status === PermissionsAndroid.RESULTS.GRANTED) {
      setLocationPermissionGranted(true);
      return true;
    } else {
      setLocationPermissionGranted(false);
      return false;
    }
  }

  const fetchCoordinates = async () => {
    if (!locationPermissionGranted) {
      return;
    }

    const temp = {lat: null, lng: null};  
 
    Geolocation.getCurrentPosition(async (position) => {
      temp.lat = position.coords.latitude;
      temp.lng = position.coords.longitude;
      // Linking.openSettings();

      setCoords(temp);
    },
    (error) => {
      Alert.alert("Error fetching your coordinates", error.error || error.message || "UNKNOWN_ERROR");
    }, 
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 300000,
      showLocationDialog: true
    });

  };

  useEffect(() => {
      const asyncFetch = async () => {
        if (!coords.lat || !coords.lng) {
          return;
        }

        try {
          const nearbyDoctors = await doctorApi.getNearby({distKm: 5, lat: coords.lat, lng: coords.lng});
          setRefreshing(false);
          setNearbyDoctors(nearbyDoctors);
        } catch (error) {
          setRefreshing(false);
          Alert.alert("Error fetching the nearby doctors", error.error || error.message || "UNKNOWN_ERROR");
        }
      }
      
      asyncFetch();
  }, [coords]);

  const fetchData = useCallback(async () => {
      setRefreshing(true);

      if (!locationPermissionGranted) {
        const b = await checkPermissions();
        if (!b) await askForPermissions();
      }

      await fetchCoordinates();

    }, [locationPermissionGranted]);

  useEffect(() => {
    const func = async () => {
      setRefreshing(true);

      if (!locationPermissionGranted) {
        const b = await checkPermissions();
        if (!b) await askForPermissions();
      }

      await fetchCoordinates();
    }

    func();
  }, [locationPermissionGranted]);

  const renderSection = ({ item }) => {
    switch (item.type) {

      case "HEADER":
        return (
          <View style={styles.searchRow}>
            <TextInput 
              style={styles.searchBarStyle}
              placeholderTextColor="#9CA3AF"
              placeholder="Search a doctor..."
              value={searchString}
              onChangeText={(v) => setSearchString(v)}
            />
            <TouchableOpacity style={styles.searchIconStyle}>
              <Icon name="magnify" size={22} color="#111827" />
            </TouchableOpacity>
          </View>
        );

      case "LIST":
        return (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Doctors You Might Know</Text>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.kmText}>5 KM</Text>
                <Text
                  style={styles.linkText}
                  onPress={() => navigation.navigate("Map")}
                >
                  Show On Map
                </Text>
              </View>
            </View>

            <FlatList
              data={filteredData}
              horizontal
              showsHorizontalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={{ width: 10 }} />}
              renderItem={({ item }) => (
                <DoctorCard doctor={item} navigation={navigation} />
              )}
              keyExtractor={(item, index) => `${item.phone_number}-${index}`}
            />
          </>
        );

      case "TITLE":
        return (
          <Text style={[styles.sectionTitle, { marginVertical: 14 }]}>
            Doctors Nearby You
          </Text>
        );

      case "NEARBY":
        if (nearbyDoctors.length > 0) {
          return (
            <FlatList
              data={nearbyDoctors}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <DoctorListCard doctor={item} navigation={navigation} />
              )}
              keyExtractor={(item, index) => `${item.phone_number}-${index}`}
          />
          );
        } else {
          return (
            <View style={{
              alignItems: "center",
              justifyContent: "center"
            }}>
              <Text>No Nearby Doctors Found!</Text>
            </View>
          )
        }
        
      default:
        return null;
    }
  };

  return (
    <FlatList
      data={SECTIONS}
      refreshControl={(
        <RefreshControl 
        onRefresh={() => fetchData()}
        refreshing={refreshing}/>
      )}
      renderItem={renderSection}
      keyExtractor={(item, index) => `${item.type}-${index}`}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    />
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: "#F7F8FA"
  },

  /* Search */

  searchRow: {
    flexDirection: "row",
    marginBottom: 16
  },

  searchBarStyle: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    fontSize: 14,
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2
  },

  searchIconStyle: {
    marginLeft: 8,
    padding: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2
  },

  /* Sections */

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827"
  },

  kmText: {
    fontSize: 12,
    color: "#6B7280"
  },

  linkText: {
    fontSize: 12,
    color: "#2563EB",
    marginTop: 2
  },

  /* Cards */

  smallCard: {
    width: 90,
    height: 120,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 8,
    alignItems: "center",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3
  },

  listCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2
  },

  avatarStyle: {
    width: 42,
    height: 42,
    borderRadius: 21
  },

  cardName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111827",
    marginTop: 6
  },

  cardSub: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2
  }
});
