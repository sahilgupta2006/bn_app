import { Alert, Linking } from 'react-native';
import apiClient from '../api/client';

/**
 * Generates a short-lived one-time token for a document URL 
 * and opens it securely in the device's native browser/PDF viewer.
 * This keeps the main JWT perfectly safe from URLs and completely
 * bypasses buggy native React Native downloaders.
 * 
 * @param {string} url 
 */
export const openAuthenticatedUrl = async (url, errorMessage = 'Cannot open document') => {
  if (!url) return;
  
  try {
    // We send a POST request to our API with the JWT auth headers handled automatically by apiClient
    const res = await apiClient.post('/documents/generate-view-token', { url });
    
    if (res.data && res.data.token) {
      const secureUrl = `${url}?t=${res.data.token}`;
      await Linking.openURL(secureUrl);
    } else {
      throw new Error("No token returned");
    }
  } catch (err) {
    console.error("Failed to generate secure document token", err);
    Alert.alert("Error", errorMessage);
  }
};
