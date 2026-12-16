import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../theme';

export default function StatCard({ icon, value, label, color = colors.primary, background = colors.primaryLight }) {
  return (
    <View style={styles.card}>
      <View style={[styles.iconCircle, { backgroundColor: background }]}>
        <Ionicons color={color} name={icon} size={20} />
      </View>

      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 14,
    width: '48%',
  },
  iconCircle: {
    alignItems: 'center',
    borderRadius: radius.md,
    height: 38,
    justifyContent: 'center',
    marginBottom: 10,
    width: 38,
  },
  value: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },
});
