import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../theme';
import AppButton from './AppButton';

export default function ErrorView({ message, onRetry }) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.iconCircle}>
        <Ionicons color={colors.danger} name="cloud-offline-outline" size={30} />
      </View>

      <Text style={styles.title}>Không tải được dữ liệu</Text>
      <Text style={styles.message}>{message}</Text>

      {onRetry ? (
        <AppButton
          compact
          icon="refresh-outline"
          onPress={onRetry}
          style={styles.action}
          title="Thử lại"
          variant="secondary"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 42,
  },
  iconCircle: {
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderRadius: radius.pill,
    height: 64,
    justifyContent: 'center',
    marginBottom: 16,
    width: 64,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    textAlign: 'center',
  },
  action: {
    marginTop: 18,
  },
});
