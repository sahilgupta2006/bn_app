import axios from "axios";
import auth from "@react-native-firebase/auth";
import { MOCK_DATA } from "./mockData";

const USE_MOCK = true; // Set to true to bypass backend

const apiClient = axios.create({
  baseURL: "http://10.0.2.2:3000/api", // Android Emulator Localhost
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

if (USE_MOCK) {
  apiClient.interceptors.request.use(async (config) => {
    console.log(`[MOCK] ${config.method.toUpperCase()} ${config.url}`);
    
    // Find matching mock data
    // Handle query params? For now exact match or simple startsWith
    let mockResponse = null;
    
    // Simple matching logic
    for (const key in MOCK_DATA) {
        if (config.url.includes(key)) {
            mockResponse = MOCK_DATA[key];
            break;
        }
    }

    if (mockResponse) {
        // Return a promise that resolves to the mock response
        // We need to throw an error to bypass the actual network request, 
        // BUT axios interceptors are for modifying config. 
        // To mock, it's better to use an adapter.
    }
    return config;
  });
  
  // Replace adapter to return mock data
  apiClient.defaults.adapter = async (config) => {
    console.log(`[MOCK ADAPTER] ${config.method.toUpperCase()} ${config.url}`);
    
    let mockResponse = null;
    for (const key in MOCK_DATA) {
        if (config.url.includes(key)) {
            mockResponse = MOCK_DATA[key];
            break;
        }
    }

    if (mockResponse) {
        return {
            data: mockResponse,
            status: 200,
            statusText: "OK",
            headers: {},
            config,
            request: {}
        };
    }
    
    // Fallback to default adapter if no mock data found (or return 404)
    // For now, return 404 mock to avoid crashing
    console.warn(`[MOCK] No data found for ${config.url}`);
    return {
        data: { error: "Mock data not found" },
        status: 404,
        statusText: "Not Found",
        headers: {},
        config,
        request: {}
    };
  };
}

// REQUEST: attach Firebase JWT (only if not mocking or if we want to simulate it)
if (!USE_MOCK) {
    apiClient.interceptors.request.use(
      async (config) => {
        const user = auth().currentUser;
        if (user) {
          const token = await user.getIdToken();
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );
}

// RESPONSE: normalize backend errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalizedError = {
      status: error.response?.status,
      error: error.response?.data?.error || "UNKNOWN_ERROR",
    };
    return Promise.reject(normalizedError);
  }
);

export default apiClient;
