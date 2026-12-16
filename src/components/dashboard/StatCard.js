import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS } from '../../constants/theme';

export default function StatCard({ title, value, unit }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>

      <View style={styles.row}>
        <Text style={styles.value}>{value}</Text>
        <Text style={styles.unit}>{unit}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    padding: SPACING.medium,
    borderRadius: RADIUS.medium,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.medium,
  },

  title: {
    color: COLORS.gray,
    fontSize: 14,
    marginBottom: 8,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },

  value: {
    color: COLORS.primaryDark,
    fontSize: 26,
    fontWeight: 'bold',
  },

  unit: {
    color: COLORS.gray,
    fontSize: 14,
    marginLeft: 5,
  },
});