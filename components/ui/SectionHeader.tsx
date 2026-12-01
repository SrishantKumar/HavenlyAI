import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { SPACING } from '../../theme';
import { Heading, Body } from './Typography';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  style?: ViewStyle;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  right,
  style,
}) => {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.left}>
        <Heading variant="headline">{title}</Heading>
        {subtitle ? (
          <Body variant="captionRegular" tone="secondary" style={styles.subtitle}>
            {subtitle}
          </Body>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  left: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  subtitle: {
    marginTop: 2,
  },
  right: {
    flexShrink: 0,
  },
});

export default SectionHeader;
