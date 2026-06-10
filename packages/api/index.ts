// Shared data layer for both apps. Import from '@shedrives/api'.
export { supabase } from './src/client';
export {
  startPhoneSignUp,
  startPhoneLogin,
  verifyPhoneOtp,
  signOut,
  getSession,
  sendEmailVerification,
  confirmEmailVerification,
  type SignUpDetails,
  type UserRole,
} from './src/auth';
export {
  getMyProfile,
  updateMyProfile,
  saveRiderKyc,
  type Profile,
  type RiderKycInput,
} from './src/profiles';
export {
  listSavedPlaces,
  createSavedPlace,
  deleteSavedPlace,
  type SavedPlace,
  type NewSavedPlace,
} from './src/saved-places';
export {
  listTrustedContacts,
  createTrustedContact,
  deleteTrustedContact,
  type TrustedContact,
} from './src/contacts';
export { uploadAvatar, removeAvatar, uploadSelfie } from './src/storage';
export { listRideTypes, type RideType } from './src/ride-types';
export { getDemoDriver, type DemoDriver } from './src/drivers';
export {
  createRide,
  completeRide,
  cancelRide,
  listMyRides,
  getRide,
  type Ride,
  type NewRide,
  type RideStatus,
} from './src/rides';
export {
  createRating,
  createComplaint,
  getRiderStats,
  type RiderStats,
} from './src/reviews';
export {
  listScheduledRides,
  createScheduledRide,
  deleteScheduledRide,
  type ScheduledRideRow,
  type NewScheduledRide,
} from './src/scheduled-rides';
