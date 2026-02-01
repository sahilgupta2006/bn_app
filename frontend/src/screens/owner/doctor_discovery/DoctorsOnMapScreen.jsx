import React, { useCallback, useRef, useState, useEffect } from 'react';
import {
  StyleSheet,
  Dimensions,
  Alert,
  View,
  ToastAndroid,
  Linking,
  Image,
  Text,
  ActivityIndicator
} from 'react-native';

// import Location from "react-native-location";

import MapView, { Marker } from "react-native-maps"; 
import { PermissionsAndroid, Platform } from 'react-native';
const { width } = Dimensions.get('window');

import Geolocation from "react-native-geolocation-service";
import { useFocusEffect } from '@react-navigation/native';
import { colors } from "../../../theme/colors";

function notifyMessage(msg) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(msg, ToastAndroid.SHORT)
  } else {
    AlertIOS.alert(msg);
  }
}

export default function DoctorsOnMapScreen({ navigation, route }) {
  const { nearbyDoctors = [] } = route.params || {};

  const [coordinates, setCoordinates] = useState({ lat: null, lng: null});
  const [mapReady, setMapReady] = useState(false);

  const mapRef = useRef(null);
  
  const openDirections = (lat, lng, label='Destination') => {
    const scheme = Platform.select({
        ios: 'maps:0,0?q=',
        android: 'geo:0,0?q='
    });

    const latLng = `${lat},${lng}`;
    const url = Platform.select({
        ios: `${scheme}${label}${latLng}`,
        android: `${scheme}${latLng}${label}`
    });

    Linking.openURL(url).catch((error) => {
        Alert.alert("Error", error);
    });
  };

  const requestPermissions = async () => {
      if (Platform.OS !== 'android') return true;
  
      const initB = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
  
      if (!initB) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
  
        return result === PermissionsAndroid.RESULTS.GRANTED;
      }
      
      return true;
    };

  const checkPermissions = async () => {
      try {
        const granted = await requestPermissions();
        // if (granted === true) Linking.openSettings();
        if (!granted) {
          Alert.alert("Permissions not granted", "Please enable location permission from settings to continue.", 
            [{
              text: "Cancel",
              onPress: () => {navigation.goBack();},
              style: 'cancel'
            },
          {
            text: "Take Me to Settings",
            onPress: () => {Linking.openSettings()},
            style: 'default'
          }]);
  
          return await requestPermissions();
        } else {
            return true;
        }
  
      } catch (error) {
        Alert.alert("Permissions not granted", "There was an error granting location permission to the app.");
      }
    };
  
  
    const fetchLocation = async () => {
      try {
        Geolocation.getCurrentPosition((location) => {
          const { latitude, longitude } = location.coords;
          setCoordinates({lat: latitude, lng:longitude});
        },
        (error) => {
          Alert.alert("Error in getting your current location", error);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
          showLocationDialog: true
        }
      );
      } catch (error) {
        Alert.alert("Error in knowing your current location", error.message || "UNKNOWN_ERROR");
      }
    };

    useFocusEffect(useCallback(() => {
            const func = async () => {
                const b = await checkPermissions();
                if (b) fetchLocation();
            }
            func();
        }, []));
        
  
    useEffect(() => {
      if (!mapReady) return;
  
      mapRef.current?.animateToRegion(
        {
          latitude: coordinates.lat,
          longitude: coordinates.lng,
          latitudeDelta: 0.01,
          longitudeDelta: 0.02,
        },
        800
      );
    }, [coordinates, mapReady]);

  useEffect(() => {
    console.log("Doctors received:", nearbyDoctors);
    // notifyMessage("Press on doctor icon to get directions.");
    notifyMessage("Press on doctor icon to view doctor profile.");

  }, []);

//   useEffect(() => {})

    
    return (
        <View style={{flex: 1}}>
            {
                (coordinates.lat === null || coordinates.lng === null) ?
                (
                    <ActivityIndicator size="large" color={colors.primary} />
                ) 
                : (
                    <MapView
                    ref={mapRef}
                    style={{ flex: 1 }}
                    // initialRegion={{
                    //     latitude: coordinates.lat,
                    //     longitude: coordinates.lng,
                    //     latitudeDelta: 0.05,
                    //     longitudeDelta: 0.05,
                    // }}
                    onMapReady={() => setMapReady(true)}
                    showsUserLocation
                    >
                    {/* User marker */}
                    <Marker
                        coordinate={{
                        latitude: coordinates.lat,
                        longitude: coordinates.lng,
                        }}
                    />

                    {/* Doctor markers */}
                    {nearbyDoctors.map((doc) => (
                        <Marker
                            key={doc.id}
                            coordinate={{
                            latitude: Number(doc.lat),
                            longitude: Number(doc.lng),
                            }}
                            draggable={false}
                            onPress={() => openDirections(doc.lat, doc.lng, `To ${doc.full_name}`)}
                        >
                            <View style={styles.markerWrapper}>
                            {/* Marker bubble */}
                            <View style={styles.markerContainer}>
                                <Image
                                source={{ uri: doc.profile_photo }}
                                style={styles.markerImage}
                                />
                            </View>

                            {/* Always-visible label */}
                            <View style={styles.labelContainer}>
                                <Text numberOfLines={1} style={styles.labelText}>
                                {doc.full_name}
                                </Text>
                                <Text style={styles.subLabelText}>
                                {Math.round(doc.distance)} m
                                </Text>
                            </View>
                            </View>
                        </Marker>
                        ))}

                    </MapView>
                )
            }
        </View>
    );
  
}

const styles = StyleSheet.create({
    markerContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    elevation: 5, // Android shadow
  },
  markerImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  markerWrapper: {
  alignItems: "center",
},

labelContainer: {
  marginTop: 4,
  backgroundColor: colors.surface,
  paddingHorizontal: 6,
  paddingVertical: 2,
  borderRadius: 6,
  elevation: 4,
},

labelText: {
  fontSize: 11,
  fontWeight: "600",
  color: colors.textPrimary,
  maxWidth: 120,
  textAlign: "center",
},

subLabelText: {
  fontSize: 10,
  color: colors.textSecondary,
  textAlign: "center",
},

});
