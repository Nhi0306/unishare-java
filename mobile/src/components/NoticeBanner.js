import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../theme';

const variants = {
  success: {
    background: colors.successLight,
    color: colors.success,
    icon: 'checkmark-circle-outline',
  },
  error: {
    background: colors.dangerLight,
    color: colors.danger,
    icon: 'alert-circle-outline',
  },
  warning: {
    background: colors.warningLight,
    color: colors.warning,
    icon: 'information-circle-outline',
  },
  info: {
    background: colors.primaryLight,
    color: colors.primaryDark,
    icon: 'information-circle-outline',
  },
};

export default function NoticeBanner({ type = 'info', title, message, onClose }) {
  const palette = variants[type] ?? variants.info;

  if (!title && !message) return null;

  return (
    <View style={[styles.banner, { backgroundColor: palette.background }]}>
      <Ionicons color={palette.color} name={palette.icon} size={19} style={styles.icon} />

      <View style={styles.textBlock}>
        {title ? (
          <Text style={[styles.title, { color: palette.color }]}>{title}</Text>
        ) : null}
        {message ? (
          <Text style={[styles.message, { color: palette.color }]}>{message}</Text>
        ) : null}
      </View>

      {onClose ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onClose}>
          <Ionicons color={palette.color} name="close" size={17} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignItems: 'flex-start',
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 9,
    marginTop: 12,
    padding: 12,
  },
  icon: {
    marginTop: 1,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    fontSize: 12,
    fontWeight: '900',
  },
  message: {
    fontSize: 11,
    lineHeight: 17,
    marginTop: 2,
  },
});
