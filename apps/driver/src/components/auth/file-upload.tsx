import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  label?: string;
  hint?: string;
  value: string | null;
  onChange: (uri: string | null) => void;
  showRemove?: boolean;
  variant?: 'box' | 'compact';
};

function isImageUri(uri: string | null): boolean {
  if (!uri) return false;
  return /\.(jpe?g|png|gif|webp|heic|heif)(\?|$)/i.test(uri);
}

function fileNameFromUri(uri: string | null): string {
  if (!uri) return '';
  return decodeURIComponent(uri.split('/').pop()?.split('?')[0] ?? 'Document');
}

// Accepts both image files and PDFs via expo-document-picker.
// Same API surface as ImageUpload (value: string | null) so it slots in cleanly.
export function FileUpload({
  label,
  hint,
  value,
  onChange,
  showRemove = true,
  variant = 'box',
}: Props) {
  const pick = useCallback(async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf'],
      multiple: false,
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets.length > 0) {
      onChange(result.assets[0].uri);
    }
  }, [onChange]);

  const isImage = isImageUri(value);
  const fileName = fileNameFromUri(value);

  if (variant === 'compact') {
    return (
      <View style={styles.wrap}>
        {label ? <Text style={styles.label}>{label}</Text> : null}
        {value ? (
          <View style={styles.compactSelected}>
            <Ionicons
              name={isImage ? 'image' : 'document-text'}
              size={20}
              color={Colors.primary}
            />
            <Text style={styles.compactFileName} numberOfLines={1}>
              {fileName}
            </Text>
            <Pressable onPress={pick} hitSlop={8} style={styles.compactReplaceBtn}>
              <Text style={styles.compactReplaceText}>Replace</Text>
            </Pressable>
            {showRemove ? (
              <Pressable onPress={() => onChange(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={20} color={Colors.danger} />
              </Pressable>
            ) : null}
          </View>
        ) : (
          <Pressable onPress={pick} style={styles.compactPill}>
            <Ionicons name="add" size={18} color={Colors.black} />
            <Text style={styles.compactPillText}>Upload file</Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable onPress={pick} style={styles.box}>
        {value ? (
          isImage ? (
            <Image source={{ uri: value }} style={styles.preview} contentFit="cover" />
          ) : (
            <View style={styles.docPreview}>
              <Ionicons name="document-text" size={48} color={Colors.primary} />
              <Text style={styles.docName} numberOfLines={1}>
                {fileName}
              </Text>
            </View>
          )
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="cloud-upload-outline" size={28} color={Colors.primary} />
            <Text style={styles.hint}>{hint ?? 'Tap to upload (PDF, JPG, PNG)'}</Text>
          </View>
        )}
      </Pressable>
      {value && showRemove ? (
        <Pressable onPress={() => onChange(null)} hitSlop={8} style={styles.removeBtn}>
          <Text style={styles.removeText}>Remove</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm },
  label: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.black },
  box: {
    height: 140,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderStyle: 'dashed',
    backgroundColor: Colors.inputBackground,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: { alignItems: 'center', gap: Spacing.xs, paddingHorizontal: Spacing.md },
  preview: { width: '100%', height: '100%' },
  docPreview: { alignItems: 'center', gap: Spacing.xs, paddingHorizontal: Spacing.md },
  docName: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.black,
    maxWidth: '90%',
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  removeBtn: { alignSelf: 'flex-start' },
  removeText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.danger },
  compactPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: 12,
    paddingHorizontal: Spacing.lg,
    borderRadius: 999,
    backgroundColor: Colors.lightGray,
  },
  compactPillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  compactSelected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
    borderRadius: 999,
    backgroundColor: Colors.lightGray,
  },
  compactFileName: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  compactReplaceBtn: {
    paddingHorizontal: Spacing.xs,
  },
  compactReplaceText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
    textDecorationLine: 'underline',
  },
});
