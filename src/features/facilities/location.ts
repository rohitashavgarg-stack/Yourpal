import { Linking } from 'react-native';

// Where the facilities are: inside the club. Sample point (the same one the check-in map uses); the real one comes from the gym.
export const CLUB = { name: 'Wulf Fitness', latitude: 26.9122, longitude: 75.729 };

/** Opens the phone's maps app with directions to the club. On the web it opens Google Maps in a new tab. */
export function openDirections(onFail?: () => void) {
  const url = `https://www.google.com/maps/dir/?api=1&destination=${CLUB.latitude},${CLUB.longitude}`;
  Linking.openURL(url).catch(() => onFail?.());
}
