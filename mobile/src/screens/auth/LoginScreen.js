import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../../auth/AuthContext';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import Logo from '../../components/Logo';
import { cardShadow, colors, radius } from '../../theme';

export default function LoginScreen({ navigation }) {
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit() {
    if (!email.trim() || !password) {
      setError('Vui lòng nhập email và mật khẩu.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await signIn(email, password);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <LinearGradient
            colors={[colors.navy, '#1E40AF', colors.primary]}
            end={{ x: 1, y: 1 }}
            start={{ x: 0, y: 0 }}
            style={styles.hero}
          >
            <View style={styles.orbOne} />
            <View style={styles.orbTwo} />

            <SafeAreaView edges={['top']} style={styles.heroSafe}>
              <Logo light size={42} />

              <View style={styles.heroText}>
                <Text style={styles.heroTitle}>
                  Chia sẻ tri thức,{'\n'}kết nối sinh viên.
                </Text>
                <Text style={styles.heroSubtitle}>
                  Kho tài liệu học tập và cộng đồng yêu cầu tài liệu của UniShare.
                </Text>
              </View>
            </SafeAreaView>
          </LinearGradient>

          <View style={styles.card}>
            <Text style={styles.title}>Đăng nhập</Text>
            <Text style={styles.subtitle}>Chào mừng bạn trở lại UniShare.</Text>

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
              label="Mật khẩu"
              onChangeText={setPassword}
              onSubmitEditing={handleSubmit}
              placeholder="Nhập mật khẩu"
              returnKeyType="go"
              secureTextEntry
              value={password}
            />

            <AppButton
              loading={loading}
              loadingTitle="Đang đăng nhập..."
              onPress={handleSubmit}
              style={styles.submit}
              title="Đăng nhập"
            />

            <Pressable
              hitSlop={8}
              onPress={() => navigation.navigate('ForgotPassword')}
              style={styles.forgotRow}
            >
              <Text style={styles.link}>Quên mật khẩu?</Text>
            </Pressable>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>Chưa có tài khoản?</Text>
              <Pressable hitSlop={8} onPress={() => navigation.navigate('Register')}>
                <Text style={styles.link}>Đăng ký ngay</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: colors.background,
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  hero: {
    minHeight: 320,
    overflow: 'hidden',
    paddingBottom: 58,
  },
  heroSafe: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 18,
  },
  orbOne: {
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 180,
    borderWidth: 1,
    height: 360,
    position: 'absolute',
    right: -130,
    top: -120,
    width: 360,
  },
  orbTwo: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 120,
    bottom: -90,
    height: 240,
    left: -80,
    position: 'absolute',
    width: 240,
  },
  heroText: {
    paddingBottom: 10,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 37,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 12,
    maxWidth: 320,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    marginHorizontal: 18,
    marginTop: -44,
    padding: 22,
    ...cardShadow,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 28,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
    marginTop: 6,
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
  forgotRow: {
    alignItems: 'center',
    marginTop: 16,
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
