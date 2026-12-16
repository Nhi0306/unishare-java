import { StyleSheet, Text, View } from 'react-native';

import { radius } from '../theme';
import { statusMeta } from '../utils/format';

export default function StatusBadge({ status, label, style }) {
  const meta = statusMeta(status);

  return (
    <View style={[styles.badge, { backgroundColor: meta.background }, style]}>
      <Text style={[styles.text, { color: meta.color }]}>
        {label ?? meta.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  text: {
    fontSize: 11,
    fontWeight: '800',
  },
});
