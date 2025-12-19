import AsyncStorage from "@react-native-async-storage/async-storage";

const TOKEN_KEY = "AUTH_TOKEN";
const ROLE_KEY = "USER_ROLE";

export async function saveAuth(token, role) {
  await AsyncStorage.multiSet([
    [TOKEN_KEY, token],
    [ROLE_KEY, role],
  ]);
}

export async function loadAuth() {
  const [[, token], [, role]] = await AsyncStorage.multiGet([
    TOKEN_KEY,
    ROLE_KEY,
  ]);

  if (!token || !role) return null;

  return {
    token,
    role,
  };
}

export async function clearAuth() {
  await AsyncStorage.multiRemove([TOKEN_KEY, ROLE_KEY]);
}
