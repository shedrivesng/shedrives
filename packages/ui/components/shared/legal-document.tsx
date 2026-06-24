import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

// A single line inside a card. `label` (optional) is rendered bold inline before
// the text — used for the second/third columns of a source table (e.g. "Examples").
export type LegalCardLine = { label?: string; text: string };

// One card = one row of a source table, rendered stacked for mobile: the first
// column becomes the bold `title`, the rest become `lines`.
export type LegalCard = { title: string; lines: LegalCardLine[] };

export type LegalBlock =
  | { type: 'p'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'subheading'; number?: string; text: string }
  // Structured cards: the mobile-friendly stand-in for a multi-column table.
  | { type: 'cards'; items: LegalCard[] }
  // A highlighted single note (Warning / Zero Tolerance / Important), tinted by tone.
  | { type: 'callout'; tone?: 'info' | 'warning' | 'danger'; title?: string; text: string };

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
  if (block.type === 'cards') {
    return (
      <View key={key} style={styles.cards}>
        {block.items.map((card, i) => (
          <View key={i} style={styles.card}>
            <Text style={styles.cardTitle}>{card.title}</Text>
            {card.lines.map((line, j) => (
              <Text key={j} style={styles.cardLine}>
                {line.label ? <Text style={styles.cardLabel}>{line.label}: </Text> : null}
                {line.text}
              </Text>
            ))}
          </View>
        ))}
      </View>
    );
  }
  if (block.type === 'callout') {
    const tone = block.tone ?? 'info';
    const toneBox =
      tone === 'danger' ? styles.calloutDanger : tone === 'warning' ? styles.calloutWarning : styles.calloutInfo;
    const toneTitle =
      tone === 'danger'
        ? styles.calloutTitleDanger
        : tone === 'warning'
          ? styles.calloutTitleWarning
          : styles.calloutTitleInfo;
    return (
      <View key={key} style={[styles.callout, toneBox]}>
        {block.title ? <Text style={[styles.calloutTitle, toneTitle]}>{block.title}</Text> : null}
        <Text style={styles.calloutText}>{block.text}</Text>
      </View>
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
  // Structured cards: one per source-table row, stacked for mobile.
  cards: {
    gap: Spacing.sm,
    marginTop: 2,
  },
  card: {
    gap: 3,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  cardLine: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: Colors.darkGray,
  },
  cardLabel: {
    fontFamily: Fonts.semiBold,
    color: Colors.black,
  },
  // Highlighted single note, with a tinted background + accent left border.
  callout: {
    borderRadius: Radius.md,
    borderLeftWidth: 3,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    gap: 3,
  },
  calloutInfo: {
    backgroundColor: Colors.pillBackground,
    borderLeftColor: Colors.primary,
  },
  calloutWarning: {
    backgroundColor: '#FCF4E2',
    borderLeftColor: '#C8881B',
  },
  calloutDanger: {
    backgroundColor: '#FCEDED',
    borderLeftColor: Colors.danger,
  },
  calloutTitle: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  calloutTitleInfo: { color: Colors.primary },
  calloutTitleWarning: { color: '#9A6612' },
  calloutTitleDanger: { color: Colors.danger },
  calloutText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: Colors.darkGray,
  },
});
