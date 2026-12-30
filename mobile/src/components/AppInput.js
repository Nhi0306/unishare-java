import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius } from '../theme';

export default function AppInput({
  label,
  error,
  secureTextEntry = false,
  multiline = false,
  style,
  inputStyle,
  ...props
}) {
  const [hidden, setHidden] = useState(secureTextEntry);

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View
        style={[
          styles.inputWrapper,
          multiline && styles.multilineWrapper,
          error && styles.inputError,
        ]}
      >
        <TextInput
          {...props}
          multiline={multiline}
          placeholderTextColor={colors.muted}
          secureTextEntry={secureTextEntry ? hidden : false}
          style={[styles.input, multiline && styles.multilineInput, inputStyle]}
          textAlignVertical={multiline ? 'top' : 'center'}
        />

        {secureTextEntry ? (
          <Pressable
            accessibilityLabel={hidden ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
            hitSlop={10}
            onPress={() => setHidden((value) => !value)}
          >
            <Ionicons
              color={colors.muted}
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={20}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  inputWrapper: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 52,
    paddingHorizontal: 14,
  },
  multilineWrapper: {
    alignItems: 'flex-start',
    minHeight: 120,
    paddingVertical: 12,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    includeFontPadding: false,
    paddingVertical: 0,
  },
  multilineInput: {
    minHeight: 96,
    paddingVertical: 0,
  },
  inputError: {
    borderColor: colors.danger,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    lineHeight: 19,
    marginTop: 6,
  },
});
