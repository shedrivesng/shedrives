// Shared data layer for both apps. Import from '@shedrives/api'.
export { supabase, uniqueTopic, getUserId } from './src/client';
export {
  startPhoneSignUp,
  startPhoneLogin,
  verifyPhoneOtp,
  isIdentityBlocked,
  isIdentityRegistered,
  getPhoneRole,
  startGoogleOAuth,
  finishGoogleOAuth,
  emailPendingVerification,
  discardGoogleOnlyAccount,
  startPhoneLink,
  confirmPhoneLink,
  signOut,
  deleteMyAccount,
  getSession,
  sendEmailVerification,
  confirmEmailVerification,
  type SignUpDetails,
  type UserRole,
} from './src/auth';
export {
  getMyProfile,
  updateMyProfile,
  getEmailUpdatesPref,
  setEmailUpdatesPref,
  saveRiderKyc,
  verifyNin,
  getPayoutAccount,
  savePayoutAccount,
  listBanks,
  resolveAccountName,
  type Profile,
  type RiderKycInput,
  type NinVerification,
  type PayoutAccount,
  type Bank,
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
  createTrustedContacts,
  updateTrustedContact,
  deleteTrustedContact,
  type TrustedContact,
} from './src/contacts';
export { uploadAvatar, removeAvatar, uploadSelfie } from './src/storage';
export {
  uploadAvatarToCloudinary,
  uploadSelfieToCloudinary,
  uploadDriverDocsToCloudinary,
  destroyAvatarOnCloudinary,
  getSignedDocUrls,
  type CloudinaryAsset,
  type DriverDocUpload,
} from './src/cloudinary';
export { saveDriverKyc, type DriverKycInput, type DocInput } from './src/driver-kyc';
export { getMyVehicle, type MyVehicle } from './src/vehicles';
export { listRideTypes, getMyRideType, listTiersWithDrivers, type RideType } from './src/ride-types';
export {
  TRAFFIC_SPEED_KMH,
  TRAFFIC_RATE_FACTOR,
  RIDE_RATE_PER_MIN,
  ratePerMinuteFor,
  isInTraffic,
  effectiveRatePerMin,
  estimateFare,
} from './src/pricing';
export { getDemoDriver, assignDemoDriver, type DemoDriver } from './src/drivers';
export {
  createRide,
  listAvailableRequests,
  acceptRide,
  markArrived,
  startRide,
  updateDriverLocation,
  updateRidePickup,
  updatePickupNotes,
  completeRide,
  cancelRide,
  getMyActiveRide,
  getDriverActiveRide,
  listMyRides,
  listDriverRides,
  getRide,
  getDriverStats,
  type Ride,
  type NewRide,
  type RideStatus,
  type DriverStats,
} from './src/rides';
export {
  createRating,
  createComplaint,
  getRiderStats,
  getDriverRatingSummary,
  type RiderStats,
  type DriverRatingSummary,
  type DriverRatingReview,
} from './src/reviews';
export { reportRider } from './src/reports';
export {
  getMyReferral,
  listMyReferrals,
  getReferralBonus,
  claimReferralBonus,
  type MyReferral,
  type ReferredDriver,
  type ReferralBonus,
} from './src/referrals';
export {
  getDriverEarnings,
  type EarningsRange,
  type DriverEarnings,
  type EarningsBreakdown,
} from './src/earnings';
export {
  getDriverScore,
  type DriverScore,
  type ScoreFactor,
} from './src/driver-score';
export {
  listScheduledRides,
  listAllScheduledRides,
  getMyUpcomingScheduledRide,
  createScheduledRide,
  claimScheduledRide,
  deleteScheduledRide,
  type ScheduledRideRow,
  type NewScheduledRide,
} from './src/scheduled-rides';
export {
  initializeDescheduleFee,
  verifyDescheduleFee,
  type DescheduleFeeSession,
  type DescheduleFeeResult,
} from './src/ride-fees';
export {
  getMySubscription,
  getDriverEntitlement,
  initializeSubscription,
  verifySubscription,
  cancelMySubscription,
  getSavedCard,
  getPaymentInstrument,
  listSubscriptionPayments,
  type DriverEntitlement,
  type EntitlementSource,
  type DriverSubscription,
  type SavedCard,
  type PaymentInstrument,
  type PaymentMethod,
  type MandateStatus,
  type SubscriptionPlanId,
  type SubscriptionState,
  type SubscriptionPayment,
  type SubscriptionPaymentStatus,
  type CheckoutSession,
} from './src/subscriptions';
export { sendSosAlert, type SosResult } from './src/sos';
export {
  getCurrentUserId,
  listMessages,
  sendMessage,
  subscribeToMessages,
  subscribeToPresence,
  type ChatMessage,
} from './src/messages';
