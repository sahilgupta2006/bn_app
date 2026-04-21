import React, { useCallback, useRef, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  StyleSheet,
  Dimensions,
  Alert,
  Linking,
} from 'react-native';

// import Location from "react-native-location";

import MapView, { Marker } from "react-native-maps"; 
import { PermissionsAndroid, Platform } from 'react-native';
const { width } = Dimensions.get('window');

import Geolocation from "react-native-geolocation-service";
import { useFocusEffect } from '@react-navigation/native';

import AppText from "../../components/AppText";


export default function OwnerMapScreen({navigation}) {
  const { t } = useTranslation();
  const [coordinates, setCoordinates] = useState({ lat: 37.42, lng: -122.08 });
  const [mapReady, setMapReady] = useState(false);

  const mapRef = useRef(null);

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
      Alert.alert("Error in knowing your current location", error.message || "Could not reach the server");
    }
  };

  useFocusEffect(
    useCallback(async () => {
      if (!mapReady) return;
      const b = await checkPermissions();
      if (b) fetchLocation();
    }, [mapReady])
  );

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


  return (
    <MapView
    ref={mapRef}
    style={styles.mapViewContainer}
    initialRegion={{
      latitude: coordinates.lat,
      longitude: coordinates.lng,
      latitudeDelta: 0.01,
      longitudeDelta: 0.02
    }}
    onMapReady={() => setMapReady(true)}
    showsUserLocation={true}>
      <Marker
      coordinate={{latitude: coordinates.lat, longitude: coordinates.lng}}>
      </Marker>
    </MapView>
  );
};

const styles = StyleSheet.create({
  mapViewContainer: {
    flex: 1
  }
});