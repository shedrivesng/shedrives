// Tier artwork shown in the booking flow instead of a generic car icon. Keyed
// by the `ride_types.id` from the backend. require() needs static literal paths,
// so this map is the single place that resolves a tier id to its bundled image.
import type { ImageSourcePropType } from 'react-native';

export const RIDE_TYPE_IMAGES: Record<string, ImageSourcePropType> = {
  sheElite: require('../../assets/images/sheelite.webp'),
  sheComfort: require('../../assets/images/shecomfort.webp'),
  sheGo: require('../../assets/images/shego.webp'),
};

// Falls back to SheGo art for an unknown/legacy tier id so the UI never blanks.
export function rideTypeImage(id: string): ImageSourcePropType {
  return RIDE_TYPE_IMAGES[id] ?? RIDE_TYPE_IMAGES.sheGo;
}
