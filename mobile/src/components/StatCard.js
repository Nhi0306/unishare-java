import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../theme';

export default function StatCard({
  background = colors.primaryLight,
  color = colors.primary,
  icon,
  label,
  onPress,
  value,
}) {
  const content = (
    <>
      <View style={styles.header}>
        <View style={[styles.iconCircle, { backgroundColor: background }]}>
          <Ionicons color={color} name={icon} size={20} />
        </View>

        {onPress ? (
          <Ionicons color={colors.muted} name="chevron-forward" size={16} />
        ) : null}
      </View>

      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </>
  );

  if (!onPress) {
    return <View style={styles.card}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityLabel={`${label}: ${value}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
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
  pressed: {
    opacity: 0.75,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  iconCircle: {
    alignItems: 'center',
    borderRadius: radius.md,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  value: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 0,
  },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 3,
  },
});
