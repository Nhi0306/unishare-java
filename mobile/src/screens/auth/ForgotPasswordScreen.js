import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import * as api from '../../api/unishare';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import AuthRecoveryLayout from '../../components/AuthRecoveryLayout';
import { colors, radius } from '../../theme';

export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit() {
    if (!email.trim()) {
      setError('Vui lòng nhập email tài khoản.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const result = await api.forgotPassword(email.trim());

      navigation.navigate('ResetPassword', {
        email: email.trim(),
        notice: result?.message
          ?? 'Nếu email tồn tại, mã đặt lại mật khẩu đã được gửi.',
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthRecoveryLayout
      heroSubtitle="Nhập email đã đăng ký, UniShare sẽ gửi mã xác nhận 6 số để đặt lại mật khẩu."
      heroTitle={'Quên mật khẩu?\nKhông sao cả.'}
      onBack={() => navigation.goBack()}
      subtitle="Nếu email tồn tại, mã xác nhận sẽ được gửi đi. Mã có hiệu lực 15 phút."
      title="Quên mật khẩu"
    >
      {error ? (
        <View style={styles.errorBox}>
          <Ionicons color={colors.danger} name="alert-circle-outline" size={18} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <AppInput
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        label="Email"
        onChangeText={setEmail}
        onSubmitEditing={handleSubmit}
        placeholder="ban@unishare.edu.vn"
        returnKeyType="send"
        value={email}
      />

      <AppButton
        loading={loading}
        loadingTitle="Đang gửi mã..."
        onPress={handleSubmit}
        style={styles.submit}
        title="Gửi mã đặt lại mật khẩu"
      />

      <View style={styles.switchRow}>
        <Text style={styles.switchText}>Đã nhớ mật khẩu?</Text>
        <Pressable hitSlop={8} onPress={() => navigation.goBack()}>
          <Text style={styles.link}>Đăng nhập</Text>
        </Pressable>
      </View>
    </AuthRecoveryLayout>
  );
}

const styles = StyleSheet.create({
  errorBox: {
    alignItems: 'flex-start',
    backgroundColor: colors.dangerLight,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    padding: 11,
  },
  errorText: {
    color: colors.danger,
    flex: 1,
    fontSize: 14,
    lineHeight: 19,
  },
  submit: {
    marginTop: 4,
  },
  switchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
    marginTop: 18,
    paddingHorizontal: 4,
  },
  switchText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  link: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
});
