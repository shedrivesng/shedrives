import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  value: string[];
  onChange: (uris: string[]) => void;
  max?: number;
};

function isImageUri(uri: string): boolean {
  return /\.(jpe?g|png|gif|webp|heic|heif)(\?|$)/i.test(uri);
}

// Grid uploader for KYC fields that accept several files (e.g. multiple angles
// of the vehicle). Added files show as thumbnails; a trailing "add" tile opens
// the device files (not the gallery) until `max` is reached. Mock-only — we
// keep local file URIs in state.
export function MultiFileUpload({ value, onChange, max = 4 }: Props) {
  const remaining = max - value.length;

  const pick = useCallback(async () => {
    if (remaining <= 0) return;
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf'],
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (result.canceled || result.assets.length === 0) return;
    const incoming = result.assets.map((a) => a.uri);
    onChange([...value, ...incoming].slice(0, max));
  }, [remaining, value, onChange, max]);

  const removeAt = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <View style={styles.grid}>
      {value.map((uri, index) => (
        <View key={`${uri}-${index}`} style={styles.tile}>
          {isImageUri(uri) ? (
            <Image source={{ uri }} style={styles.thumb} contentFit="cover" />
          ) : (
            <View style={styles.docThumb}>
              <Ionicons name="document-text" size={28} color={Colors.primary} />
            </View>
          )}
          <Pressable
            onPress={() => removeAt(index)}
            hitSlop={6}
            style={styles.removeBadge}>
            <Ionicons name="close" size={14} color={Colors.white} />
          </Pressable>
        </View>
      ))}

      {remaining > 0 ? (
        <Pressable onPress={pick} style={[styles.tile, styles.addTile]}>
          <Ionicons name="add" size={26} color={Colors.primary} />
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  tile: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: Radius.md,
    overflow: 'hidden',
    backgroundColor: Colors.inputBackground,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  docThumb: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTile: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderStyle: 'dashed',
  },
  addText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
});
