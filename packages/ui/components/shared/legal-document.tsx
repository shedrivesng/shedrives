import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '../../constants/theme';

export type LegalBlock =
  | { type: 'p'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'subheading'; number?: string; text: string };

export type LegalSection = {
  number: string;
  title: string;
  blocks: LegalBlock[];
};

export type LegalDocument = {
  title: string;
  app: string;
  effectiveDate: string;
  sections: LegalSection[];
  closing?: string;
};

type Props = { doc: LegalDocument };

export function LegalDocumentView({ doc }: Props) {
  return (
    <View style={styles.root}>
      {/* <Text style={styles.title}>{doc.title}</Text> */}
      <Text style={styles.app}>{doc.app}</Text>
      <Text style={styles.effectiveDate}>Effective Date: {doc.effectiveDate}</Text>
      {doc.sections.map((section) => (
        <View key={section.number} style={styles.section}>
          <Text style={styles.heading}>
            {section.number}. {section.title}
          </Text>
          {section.blocks.map((block, i) => renderBlock(block, `${section.number}-${i}`))}
        </View>
      ))}
      {doc.closing ? <Text style={styles.closing}>{doc.closing}</Text> : null}
    </View>
  );
}

function renderBlock(block: LegalBlock, key: string) {
  if (block.type === 'p') {
    return (
      <Text key={key} style={styles.paragraph}>
        {block.text}
      </Text>
    );
  }
  if (block.type === 'bullets') {
    return (
      <View key={key} style={styles.bullets}>
        {block.items.map((item, i) => (
          <View key={i} style={styles.bulletRow}>
            <Text style={styles.bulletDot}>•</Text>
            <Text style={styles.bulletText}>{item}</Text>
          </View>
        ))}
      </View>
    );
  }
  if (block.type === 'subheading') {
    return (
      <Text key={key} style={styles.subHeading}>
        {block.number ? `${block.number} ` : ''}
        {block.text}
      </Text>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  root: {
    gap: Spacing.lg,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 26,
    color: Colors.black,
  },
  app: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
    letterSpacing: 0.6,
    marginTop: -8,
  },
  effectiveDate: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    marginBottom: Spacing.sm,
  },
  section: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  heading: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.black,
  },
  subHeading: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
    marginTop: Spacing.sm,
  },
  paragraph: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.darkGray,
  },
  bullets: {
    gap: 6,
    marginTop: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: 8,
    paddingLeft: 4,
  },
  bulletDot: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.primary,
  },
  bulletText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.darkGray,
  },
  closing: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    lineHeight: 22,
    color: Colors.black,
    marginTop: Spacing.lg,
  },
});
