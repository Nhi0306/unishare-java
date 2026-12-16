import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';

export default function Logo({ size = 38, light = false, showText = true }) {
  const iconBackground = light ? '#FFFFFF' : colors.primary;
  const letterColor = light ? colors.primary : '#FFFFFF';
  const textColor = light ? '#FFFFFF' : colors.primary;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.icon,
          {
            width: size,
            height: size,
            borderRadius: size * 0.3,
            backgroundColor: iconBackground,
          },
        ]}
      >
        <Text style={[styles.letter, { fontSize: size * 0.52, color: letterColor }]}>
          U
        </Text>
      </View>

      {showText ? (
        <Text style={[styles.text, { color: textColor, fontSize: size * 0.55 }]}>
          UniShare
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontWeight: '900',
  },
  text: {
    fontWeight: '800',
    letterSpacing: -0.6,
  },
});
