import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cardShadow, colors, radius } from '../theme';
import Logo from './Logo';

export default function AuthRecoveryLayout({
  title,
  subtitle,
  heroTitle,
  heroSubtitle,
  onBack,
  children,
}) {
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
              <View style={styles.topRow}>
                <Logo light size={42} />

                <Pressable
                  accessibilityRole="button"
                  hitSlop={10}
                  onPress={onBack}
                  style={styles.backButton}
                >
                  <Ionicons color="#FFFFFF" name="arrow-back" size={16} />
                  <Text style={styles.backText}>Đăng nhập</Text>
                </Pressable>
              </View>

              <View style={styles.heroText}>
                <Text style={styles.heroTitle}>{heroTitle}</Text>
                <Text style={styles.heroSubtitle}>{heroSubtitle}</Text>
              </View>
            </SafeAreaView>
          </LinearGradient>

          <View style={styles.card}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            {children}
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
    minHeight: 315,
    overflow: 'hidden',
    paddingBottom: 58,
  },
  heroSafe: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 18,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  backText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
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
    fontSize: 27,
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
});
