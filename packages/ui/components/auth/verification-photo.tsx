import { Ionicons } from '@expo/vector-icons';
import FaceDetection from '@react-native-ml-kit/face-detection';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

type Props = {
  // Called once the user accepts the photo. `base64` is provided so the caller
  // can upload it (the photo is reviewed by the SheDrives team). `base64` is
  // optional so existing callers that only need the uri still work.
  onDone: (photoUri: string, base64?: string | null) => void;
  description?: string;
};

const DEFAULT_NOTE =
  "Take a clear, live photo of yourself. We use this to verify your identity, and it becomes your SheDrives profile picture — look straight at the camera with your full face visible.";

export function VerificationPhoto({ onDone, description }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [facing, setFacing] = useState<CameraType>('front');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [faceError, setFaceError] = useState<string | null>(null);

  const note = description ?? DEFAULT_NOTE;

  // Permission state still loading.
  if (!permission) return <View style={styles.root} />;

  // Camera not allowed yet.
  if (!permission.granted) {
    return (
      <View style={styles.permission}>
        <View style={styles.permIcon}>
          <Ionicons name="camera-outline" size={40} color={Colors.primary} />
        </View>
        <Text style={styles.permTitle}>Camera access needed</Text>
        <Text style={styles.permBody}>{note}</Text>
        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
          onPress={requestPermission}>
          <Text style={styles.primaryBtnText}>Allow camera access</Text>
        </Pressable>
      </View>
    );
  }

  const capture = async () => {
    if (capturing || detecting) return;
    setCapturing(true);
    setFaceError(null);
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.6, base64: true });
      if (!photo?.uri) return;

      // Confirm the shot actually contains a visible face, so the verification
      // team is never handed a blank or obscured photo. If the detector itself
      // can't run (e.g. before a native rebuild), we fail open rather than block.
      setDetecting(true);
      let hasFace = true;
      try {
        const faces = await FaceDetection.detect(photo.uri, {
          performanceMode: 'accurate',
          minFaceSize: 0.15,
        });
        hasFace = faces.length > 0;
      } catch {
        hasFace = true;
      } finally {
        setDetecting(false);
      }

      if (!hasFace) {
        setFaceError('We couldn’t see your face clearly. Center your face in the oval and try again.');
        return;
      }

      setPhotoUri(photo.uri);
      setPhotoBase64(photo.base64 ?? null);
    } catch {
      // Ignore — the shutter can be tapped before the camera is ready.
    } finally {
      setCapturing(false);
    }
  };

  // Preview the captured photo with retake / use actions.
  if (photoUri) {
    return (
      <View style={styles.root}>
        <View style={styles.frame}>
          <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        </View>
        <Text style={styles.note}>{note}</Text>
        <View style={styles.previewActions}>
          <Pressable
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            onPress={() => {
              setPhotoUri(null);
              setPhotoBase64(null);
            }}>
            <Ionicons name="camera-reverse-outline" size={18} color={Colors.black} />
            <Text style={styles.secondaryBtnText}>Retake</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.usePhotoBtn, pressed && styles.pressed]}
            onPress={() => onDone(photoUri, photoBase64)}>
            <Text style={styles.primaryBtnText}>Use photo</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // Live camera with shutter + flip.
  return (
    <View style={styles.root}>
      <View style={styles.frame}>
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing={facing} />
        <View style={[styles.oval, faceError && styles.ovalError]} pointerEvents="none" />
        {detecting ? (
          <View style={styles.detectOverlay} pointerEvents="none">
            <ActivityIndicator color={Colors.white} />
            <Text style={styles.detectText}>Checking for your face…</Text>
          </View>
        ) : null}
      </View>
      {faceError ? (
        <Text style={styles.errorText}>{faceError}</Text>
      ) : (
        <Text style={styles.note}>{note}</Text>
      )}
      <View style={styles.captureBar}>
        <View style={styles.sideSlot} />
        <Pressable
          style={styles.shutter}
          onPress={capture}
          disabled={capturing || detecting}
          hitSlop={8}>
          <View style={styles.shutterInner} />
        </Pressable>
        <Pressable
          style={styles.sideSlot}
          hitSlop={8}
          onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}>
          <Ionicons name="camera-reverse-outline" size={28} color={Colors.black} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  frame: {
    width: 280,
    height: 360,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: Colors.black,
  },
  oval: {
    position: 'absolute',
    top: 40,
    left: 50,
    right: 50,
    bottom: 60,
    borderWidth: 3,
    borderColor: Colors.white,
    borderRadius: 999,
    opacity: 0.9,
  },
  note: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  errorText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.danger,
    textAlign: 'center',
  },
  ovalError: {
    borderColor: Colors.danger,
  },
  detectOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  detectText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.white,
  },
  captureBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: 240,
  },
  sideSlot: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.primary,
  },
  previewActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    alignSelf: 'stretch',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: Colors.lightGray,
  },
  secondaryBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  usePhotoBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  permission: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
  },
  permIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  permTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
    textAlign: 'center',
  },
  permBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  primaryBtn: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  primaryBtnText: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
});
