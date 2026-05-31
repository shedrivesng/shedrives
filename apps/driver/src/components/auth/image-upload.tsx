import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useCallback } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  variant?: 'avatar' | 'document';
  label?: string;
  hint?: string;
  value: string | null;
  onChange: (uri: string | null) => void;
  showRemove?: boolean;
};

// Profile photo (circular) and document (boxed) uploader backed by the device
// photo library. Mock-only for now — we just keep the local file URI in state.
export function ImageUpload({
  variant = 'document',
  label,
  hint,
  value,
  onChange,
  showRemove = true,
}: Props) {
  const pick = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo access to upload an image.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: variant === 'avatar' ? [1, 1] : [4, 3],
      quality: 0.7,
    });
    if (!result.canceled && result.assets.length > 0) {
      onChange(result.assets[0].uri);
    }
  }, [onChange, variant]);

  if (variant === 'avatar') {
    return (
      <View style={styles.avatarWrap}>
        <Pressable onPress={pick} style={styles.avatar}>
          {value ? (
            <Image source={{ uri: value }} style={styles.avatarImage} contentFit="cover" />
          ) : (
            <Ionicons name="camera" size={26} color={Colors.primary} />
          )}
          <View style={styles.avatarBadge}>
            <Ionicons name="add" size={16} color={Colors.white} />
          </View>
        </Pressable>
        {label ? <Text style={styles.avatarLabel}>{label}</Text> : null}
      </View>
    );
  }

  return (
    <View style={styles.docWrap}>
      {label ? <Text style={styles.docLabel}>{label}</Text> : null}
      <Pressable onPress={pick} style={styles.docBox}>
        {value ? (
          <Image source={{ uri: value }} style={styles.docPreview} contentFit="cover" />
        ) : (
          <View style={styles.docPlaceholder}>
            <Ionicons name="cloud-upload-outline" size={24} color={Colors.primary} />
            <Text style={styles.docHint}>{hint ?? 'Tap to upload'}</Text>
          </View>
        )}
      </Pressable>
      {value && showRemove ? (
        <Pressable onPress={() => onChange(null)} hitSlop={8} style={styles.removeBtn}>
          <Text style={styles.docRemove}>Remove</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  avatarWrap: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.pillBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 48,
  },
  avatarBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  avatarLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  docWrap: {
    gap: Spacing.sm,
  },
  docLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  docBox: {
    height: 120,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderStyle: 'dashed',
    backgroundColor: Colors.inputBackground,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docPlaceholder: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  docPreview: {
    width: '100%',
    height: '100%',
  },
  docHint: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  removeBtn: {
    alignSelf: 'flex-start',
  },
  docRemove: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.danger,
  },
});
