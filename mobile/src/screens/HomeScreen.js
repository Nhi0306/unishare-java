import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import * as api from '../api/unishare';
import { useAuth } from '../auth/AuthContext';
import DocumentCard from '../components/DocumentCard';
import EmptyState from '../components/EmptyState';
import ErrorView from '../components/ErrorView';
import LoadingView from '../components/LoadingView';
import Logo from '../components/Logo';
import RequestCard from '../components/RequestCard';
import Screen from '../components/Screen';
import SectionHeader from '../components/SectionHeader';
import StatCard from '../components/StatCard';
import { cardShadow, colors, radius } from '../theme';
import { getFirstName, getInitials } from '../utils/format';

const quickActions = [
  {
    label: 'Thư viện',
    icon: 'library-outline',
    color: colors.primary,
    background: colors.primaryLight,
    target: 'Library',
  },
  {
    label: 'Đăng tài liệu',
    icon: 'cloud-upload-outline',
    color: colors.success,
    background: colors.successLight,
    target: 'Upload',
  },
  {
    label: 'Tài liệu của tôi',
    icon: 'folder-open-outline',
    color: colors.purple,
    background: colors.purpleLight,
    target: 'MyDocuments',
  },
  {
    label: 'Yêu cầu',
    icon: 'chatbubbles-outline',
    color: colors.warning,
    background: colors.warningLight,
    target: 'Requests',
  },
];

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const firstFocus = useRef(true);

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError(null);

    try {
      const dashboard = await api.getDashboard();
      setData(dashboard);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(firstFocus.current);
      firstFocus.current = false;
    }, [load]),
  );

  function handleRefresh() {
    setRefreshing(true);
    load(false);
  }

  if (loading && !data) {
    return (
      <Screen>
        <LoadingView message="Đang tải bảng điều khiển..." />
      </Screen>
    );
  }

  if (error && !data) {
    return (
      <Screen>
        <ErrorView message={error} onRetry={() => load(true)} />
      </Screen>
    );
  }

  const stats = data?.stats ?? {};
  const recentDocuments = data?.recent_documents ?? [];
  const recentRequests = data?.recent_requests ?? [];

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={handleRefresh}
            refreshing={refreshing}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topbar}>
          <Logo size={34} />

          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
          </View>
        </View>

        <Text style={styles.eyebrow}>XIN CHÀO</Text>
        <Text style={styles.greeting}>{getFirstName(user?.name)} 👋</Text>
        <Text style={styles.greetingSub}>
          Hôm nay bạn muốn khám phá điều gì?
        </Text>

        <LinearGradient
          colors={[colors.navy, '#1D4ED8']}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={styles.hero}
        >
          <View style={styles.heroOrb} />

          <Text style={styles.heroEyebrow}>UNISHARE MOBILE</Text>
          <Text style={styles.heroTitle}>Tài liệu hay đang chờ bạn.</Text>
          <Text style={styles.heroSubtitle}>
            {stats.library_documents ?? 0} tài liệu đã được cộng đồng chia sẻ.
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Library')}
            style={({ pressed }) => [styles.heroButton, pressed && styles.pressed]}
          >
            <Text style={styles.heroButtonText}>Khám phá thư viện</Text>
            <Ionicons color={colors.primary} name="arrow-forward" size={16} />
          </Pressable>
        </LinearGradient>

        <View style={styles.statsGrid}>
          <StatCard
            icon="folder-open-outline"
            label="Tài liệu của tôi"
            value={stats.my_documents ?? 0}
          />
          <StatCard
            background={colors.warningLight}
            color={colors.warning}
            icon="time-outline"
            label="Đang chờ duyệt"
            value={stats.pending_documents ?? 0}
          />
          <StatCard
            background={colors.purpleLight}
            color={colors.purple}
            icon="library-outline"
            label="Tài liệu thư viện"
            value={stats.library_documents ?? 0}
          />
          <StatCard
            background={colors.successLight}
            color={colors.success}
            icon="chatbubbles-outline"
            label="Yêu cầu của tôi"
            value={stats.my_requests ?? 0}
          />
        </View>

        <SectionHeader style={styles.section} title="Truy cập nhanh" />

        <View style={styles.quickGrid}>
          {quickActions.map((action) => (
            <Pressable
              key={action.target}
              accessibilityRole="button"
              onPress={() => navigation.navigate(action.target)}
              style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
            >
              <View style={[styles.quickIcon, { backgroundColor: action.background }]}>
                <Ionicons color={action.color} name={action.icon} size={19} />
              </View>

              <Text style={styles.quickLabel}>{action.label}</Text>
              <Ionicons color={colors.muted} name="chevron-forward" size={15} />
            </Pressable>
          ))}
        </View>

        <SectionHeader
          actionLabel="Xem tất cả"
          onAction={() => navigation.navigate('Library')}
          style={styles.section}
          subtitle="Được cập nhật từ cộng đồng"
          title="Tài liệu mới"
        />

        {recentDocuments.length > 0 ? (
          recentDocuments.map((document) => (
            <DocumentCard
              key={document.id}
              compact
              document={document}
              onPress={() => navigation.navigate('DocumentDetail', { document })}
            />
          ))
        ) : (
          <EmptyState
            actionLabel="Đăng tài liệu đầu tiên"
            icon="document-text-outline"
            message="Thư viện chưa có tài liệu nào. Hãy chia sẻ tài liệu của bạn."
            onAction={() => navigation.navigate('Upload')}
            title="Thư viện đang trống"
          />
        )}

        {recentRequests.length > 0 ? (
          <>
            <SectionHeader
              actionLabel="Xem tất cả"
              onAction={() => navigation.navigate('Requests')}
              style={styles.section}
              subtitle="Những tài liệu sinh viên đang tìm"
              title="Yêu cầu cộng đồng"
            />

            {recentRequests.slice(0, 2).map((request) => (
              <RequestCard key={request.id} request={request} />
            ))}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 110,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  topbar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 2,
    height: 42,
    justifyContent: 'center',
    width: 42,
    ...cardShadow,
  },
  avatarText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '900',
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  greeting: {
    color: colors.text,
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: -0.7,
    marginTop: 3,
  },
  greetingSub: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4,
  },
  hero: {
    borderRadius: radius.xl,
    marginTop: 18,
    overflow: 'hidden',
    padding: 20,
  },
  heroOrb: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 100,
    height: 200,
    position: 'absolute',
    right: -70,
    top: -70,
    width: 200,
  },
  heroEyebrow: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: 8,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  heroButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 6,
    marginTop: 16,
    minHeight: 38,
    paddingHorizontal: 14,
  },
  heroButtonText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  section: {
    marginBottom: 12,
    marginTop: 26,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 9,
    padding: 12,
    width: '48%',
    ...cardShadow,
  },
  quickIcon: {
    alignItems: 'center',
    borderRadius: radius.md,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  quickLabel: {
    color: colors.text,
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.75,
  },
});
