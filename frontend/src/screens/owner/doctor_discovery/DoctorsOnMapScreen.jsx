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

import AppText from "../../../components/AppText";

// import Location from "react-native-location";

import MapView, { Marker } from "react-native-maps"; 
import { PermissionsAndroid, Platform } from 'react-native';
const { width } = Dimensions.get('window');

import Geolocation from "react-native-geolocation-service";
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

function notifyMessage(msg) {
  if (Platform.OS === 'android') {
    ToastAndroid.show(msg, ToastAndroid.SHORT)
  } else {
    AlertIOS.alert(msg);
  }
}

export default function DoctorsOnMapScreen({ navigation, route }) {
  const { t } = useTranslation();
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
          Alert.alert(t('permissions_not_granted'), t('enable_location_perm'), 
            [{
              text: t('cancel'),
              onPress: () => {navigation.goBack();},
              style: 'cancel'
            },
          {
            text: t('take_me_settings'),
            onPress: () => {Linking.openSettings()},
            style: 'default'
          }]);
  
          return await requestPermissions();
        } else {
            return true;
        }
  
      } catch (error) {
        Alert.alert(t('permissions_not_granted'), t('err_grant_location'));
      }
    };
  
  
    const fetchLocation = async () => {
      try {
        Geolocation.getCurrentPosition((location) => {
          const { latitude, longitude } = location.coords;
          setCoordinates({lat: latitude, lng:longitude});
        },
        (error) => {
          Alert.alert(t('err_get_location'), error);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
          showLocationDialog: true
        }
      );
      } catch (error) {
        Alert.alert(t('err_know_location'), error.message || t('err_server'));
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
    notifyMessage(t('press_doc_icon_view'));

  }, []);

//   useEffect(() => {})

    
    return (
        <View style={{flex: 1}}>
            {
                (coordinates.lat === null || coordinates.lng === null) ?
                (
                    <ActivityIndicator size="large" color="#000000" />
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
                            onPress={() => openDirections(doc.lat, doc.lng, `${t('to_prefix')}${doc.full_name}`)}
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
                                <AppText numberOfLines={1} style={styles.labelText}>
                                {doc.full_name}
                                </AppText>
                                <View style={{flexDirection: "row", justifyContent: "center", alignItems: "center"}}>
                                    <AppText style={styles.subLabelText}>
                                    {Math.round(doc.distance)} m • 
                                    </AppText>
                                    <AppText style={[styles.subLabelText, {color: "#10B981", marginLeft: 2, fontWeight: "bold"}]}>
                                    ✓ {doc.completed_appointments_count || 0}
                                    </AppText>
                                </View>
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
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#2563EB",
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
  backgroundColor: "white",
  paddingHorizontal: 6,
  paddingVertical: 2,
  borderRadius: 6,
  elevation: 4,
},

labelText: {
  fontSize: 11,
  fontWeight: "600",
  color: "#111",
  maxWidth: 120,
  textAlign: "center",
},

subLabelText: {
  fontSize: 10,
  color: "#555",
  textAlign: "center",
},

});
