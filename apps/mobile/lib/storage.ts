import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

type ExpoClientStorage = Pick<
  typeof SecureStore,
  'setItem' | 'setItemAsync' | 'getItem' | 'getItemAsync'
>;

/** SecureStore is native-only; web uses localStorage so Expo web export still works. */
const webStorage: ExpoClientStorage = {
  getItem(key) {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  },
  setItem(key, value) {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  },
  async getItemAsync(key) {
    return webStorage.getItem(key);
  },
  async setItemAsync(key, value) {
    webStorage.setItem(key, value);
  },
};

export const authStorage: ExpoClientStorage =
  Platform.OS === 'web' ? webStorage : SecureStore;
