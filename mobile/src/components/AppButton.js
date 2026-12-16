import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius } from '../theme';

const variantStyles = {
  primary: {
    background: colors.primary,
    border: colors.primary,
    text: '#FFFFFF',
  },
  secondary: {
    background: colors.primaryLight,
    border: colors.primaryLight,
    text: colors.primaryDark,
  },
  outline: {
    background: colors.surface,
    border: colors.border,
    text: colors.text,
  },
  ghost: {
    background: 'transparent',
    border: 'transparent',
    text: colors.primary,
  },
  danger: {
    background: colors.dangerLight,
    border: colors.dangerLight,
    text: colors.danger,
  },
};

export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
  textStyle,
  compact = false,
}) {
  const palette = variantStyles[variant] ?? variantStyles.primary;
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.compact,
        {
          backgroundColor: palette.background,
          borderColor: palette.border,
        },
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} size="small" />
      ) : (
        <>
          {icon ? (
            <Ionicons color={palette.text} name={icon} size={compact ? 16 : 18} />
          ) : null}
          <Text
            style={[
              styles.text,
              compact && styles.compactText,
              { color: palette.text },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: 18,
  },
  compact: {
    minHeight: 38,
    paddingHorizontal: 12,
  },
  text: {
    fontSize: 15,
    fontWeight: '700',
  },
  compactText: {
    fontSize: 13,
  },
  pressed: {
    opacity: 0.75,
  },
  disabled: {
    opacity: 0.55,
  },
});
