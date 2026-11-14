import AsyncStorage from '@react-native-async-storage/async-storage';

export const storageKeys = {
  session: '@ubuntupay/session/v1',
  accounts: '@ubuntupay/accounts/v1',
  onboarded: '@ubuntupay/onboarded/v1',
  preferences: '@ubuntupay/preferences/v1',
  draft: '@ubuntupay/draft/v1',
  userData: (userId: string) => `@ubuntupay/data/v1/${userId}`,
};

export async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Persistence is best-effort; the session continues in memory.
  }
}

export async function removeKey(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // Ignore storage failures.
  }
}
