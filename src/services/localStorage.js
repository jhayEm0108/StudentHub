import AsyncStorage from '@react-native-async-storage/async-storage';

export async function loadData(key, fallback = []) {
  try {
    const json = await AsyncStorage.getItem(key);
    return json != null ? JSON.parse(json) : fallback;
  } catch (error) {
    console.warn('Failed to load data for', key, error);
    return fallback;
  }
}

export async function saveData(key, value) {
  try {
    const json = JSON.stringify(value);
    await AsyncStorage.setItem(key, json);
  } catch (error) {
    console.warn('Failed to save data for', key, error);
  }
}

export async function removeData(key) {
  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.warn('Failed to remove data for', key, error);
  }
}
