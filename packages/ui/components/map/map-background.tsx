import { StyleSheet } from 'react-native';
import MapView, { type Region } from 'react-native-maps';

export const PORT_HARCOURT_REGION: Region = {
  latitude: 4.8156,
  longitude: 7.0498,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

type Props = {
  region?: Region;
  children?: React.ReactNode;
};

export function MapBackground({ region = PORT_HARCOURT_REGION, children }: Props) {
  return (
    <MapView style={StyleSheet.absoluteFillObject} initialRegion={region}>
      {children}
    </MapView>
  );
}
