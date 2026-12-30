import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import * as api from '../../api/unishare';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import AuthRecoveryLayout from '../../components/AuthRecoveryLayout';
import { colors, radius } from '../../theme';

export default function ResetPasswordScreen({ navigation, route }) {
  const [email, setEmail] = useState(route.params?.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const notice = route.params?.notice;

  async function handleSubmit() {
    if (!email.trim() || !code.trim() || !password || !passwordConfirmation) {
      setError('Vui lòng điền đầy đủ email, mã xác nhận và mật khẩu mới.');
      return;
    }

    if (!/^\d{6}$/.test(code.trim())) {
      setError('Mã xác nhận phải gồm đúng 6 chữ số.');
      return;
    }

    if (password.length < 8) {
      setError('Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }

    if (password !== passwordConfirmation) {
      setError('Mật khẩu nhập lại không khớp.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const result = await api.resetPassword({
        email: email.trim(),
        code: code.trim(),
        password,
        passwordConfirmation,
      });

      Alert.alert(
        'Đặt lại thành công',
        result?.message ?? 'Bạn có thể đăng nhập bằng mật khẩu mới.',
        [
          {
            text: 'Đăng nhập',
            onPress: () => navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            }),
          },
        ],
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthRecoveryLayout
      heroSubtitle="Nhập mã 6 số đã gửi đến email của bạn, sau đó chọn mật khẩu mới."
      heroTitle={'Đặt lại mật khẩu.\nBảo vệ tài khoản.'}
      onBack={() => navigation.goBack()}
      subtitle="Mã xác nhận chỉ dùng được một lần và có hiệu lực trong 15 phút."
      title="Đặt lại mật khẩu"
    >
      {notice ? (
        <View style={styles.noticeBox}>
          <Ionicons color={colors.primary} name="mail-outline" size={18} />
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}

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
        placeholder="ban@unishare.edu.vn"
        returnKeyType="next"
        value={email}
      />

      <AppInput
        autoCapitalize="none"
        keyboardType="number-pad"
        label="Mã xác nhận"
        maxLength={6}
        onChangeText={setCode}
        placeholder="123456"
        returnKeyType="next"
        value={code}
      />

      <AppInput
        autoCapitalize="none"
        label="Mật khẩu mới"
        onChangeText={setPassword}
        placeholder="Ít nhất 8 ký tự"
        returnKeyType="next"
        secureTextEntry
        value={password}
      />

      <AppInput
        autoCapitalize="none"
        label="Nhập lại mật khẩu mới"
        onChangeText={setPasswordConfirmation}
        onSubmitEditing={handleSubmit}
        placeholder="Nhập lại mật khẩu"
        returnKeyType="go"
        secureTextEntry
        value={passwordConfirmation}
      />

      <AppButton
        loading={loading}
        loadingTitle="Đang đặt lại..."
        onPress={handleSubmit}
        style={styles.submit}
        title="Đặt lại mật khẩu"
      />

      <View style={styles.switchRow}>
        <Text style={styles.switchText}>Chưa nhận được mã?</Text>
        <Pressable
          hitSlop={8}
          onPress={() => navigation.navigate('ForgotPassword')}
        >
          <Text style={styles.link}>Gửi lại</Text>
        </Pressable>
      </View>
    </AuthRecoveryLayout>
  );
}

const styles = StyleSheet.create({
  noticeBox: {
    alignItems: 'flex-start',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    padding: 11,
  },
  noticeText: {
    color: colors.primaryDark,
    flex: 1,
    fontSize: 14,
    lineHeight: 19,
  },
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
