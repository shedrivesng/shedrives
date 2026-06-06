import { LocationPermissionSheet as SharedLocationPermissionSheet } from "@shedrives/ui/components/shared/location-permission-sheet";

type Props = {
  visible: boolean;
  onClose: () => void;
  onAllow: () => void;
};

// Driver-flavoured wrapper around the shared sheet — same behaviour as the
// rider, just speaking to the driver's context (nearby ride requests).
export function LocationPermissionSheet(props: Props) {
  return (
    <SharedLocationPermissionSheet
      {...props}
      subtitle="We need your location to find nearby ride requests."
      helperText="Your location is only used to match you with nearby requests and keep you safe"
    />
  );
}
