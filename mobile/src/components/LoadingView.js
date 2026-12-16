import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';

export default function LoadingView({ message = 'Đang tải dữ liệu...' }) {
  return (
    <View style={styles.wrapper}>
      <ActivityIndicator color={colors.primary} size="large" />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  message: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 12,
  },
});
