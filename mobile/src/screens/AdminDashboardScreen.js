import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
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
import ErrorView from '../components/ErrorView';
import LoadingView from '../components/LoadingView';
import Screen from '../components/Screen';
import StatCard from '../components/StatCard';
import { cardShadow, colors, radius } from '../theme';
import { formatDateTime, getFirstName } from '../utils/format';

function PendingRow({ item, icon, subtitle, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.pendingRow, pressed && styles.pressed]}
    >
      <View style={styles.pendingIcon}>
        <Ionicons color={colors.warning} name={icon} size={17} />
      </View>

      <View style={styles.pendingText}>
        <Text numberOfLines={1} style={styles.pendingTitle}>
          {item.title}
        </Text>
        <Text numberOfLines={1} style={styles.pendingSubtitle}>
          {subtitle}
        </Text>
      </View>

      <Ionicons color={colors.muted} name="chevron-forward" size={16} />
    </Pressable>
  );
}

export default function AdminDashboardScreen({ navigation }) {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchDashboard = useCallback(async (mode = 'load') => {
    if (mode === 'refresh') {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError(null);

    try {
      const result = await api.getAdminDashboard();
      setDashboard(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchDashboard();
    }, [fetchDashboard]),
  );

  const stats = dashboard?.stats ?? {};
  const pendingDocuments = dashboard?.pending_documents ?? [];
  const pendingRequests = dashboard?.pending_requests ?? [];

  if (loading && !dashboard) {
    return (
      <Screen>
        <LoadingView message="Đang tải bảng điều khiển quản trị..." />
      </Screen>
    );
  }

  if (error && !dashboard) {
    return (
      <Screen>
        <ErrorView message={error} onRetry={() => fetchDashboard()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={() => fetchDashboard('refresh')}
            refreshing={refreshing}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroBadge}>
              <Ionicons color="#FFFFFF" name="shield-checkmark" size={13} />
              <Text style={styles.heroBadgeText}>ADMIN</Text>
            </View>
            <Text style={styles.heroDate}>{formatDateTime(new Date())}</Text>
          </View>

          <Text style={styles.heroGreeting}>Xin chào, {getFirstName(user?.name)}</Text>
          <Text style={styles.heroTitle}>Trung tâm kiểm duyệt</Text>
          <Text style={styles.heroSubtitle}>
            Duyệt tài liệu và yêu cầu tìm tài liệu ngay trên điện thoại. Khóa duyệt
            bảo đảm mỗi bản ghi chỉ được xử lý bởi một quản trị viên.
          </Text>
        </View>

        <View style={styles.statsRow}>
          <StatCard
            background={colors.primaryLight}
            color={colors.primary}
            icon="people-outline"
            label="Sinh viên"
            value={stats.total_students ?? 0}
          />
          <StatCard
            background={colors.purpleLight}
            color={colors.purple}
            icon="document-text-outline"
            label="Tài liệu"
            value={stats.total_documents ?? 0}
          />
          <StatCard
            background={colors.warningLight}
            color={colors.warning}
            icon="hourglass-outline"
            label="Tài liệu chờ"
            value={stats.pending_documents ?? 0}
          />
          <StatCard
            background={colors.successLight}
            color={colors.success}
            icon="chatbubbles-outline"
            label="Yêu cầu chờ"
            value={stats.pending_requests ?? 0}
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Tài liệu chờ duyệt</Text>
            <Pressable onPress={() => navigation.navigate('AdminDocuments')}>
              <Text style={styles.sectionAction}>Xem tất cả</Text>
            </Pressable>
          </View>

          <View style={styles.pendingCard}>
            {pendingDocuments.length === 0 ? (
              <View style={styles.emptyRow}>
                <Ionicons color={colors.success} name="checkmark-done-circle" size={20} />
                <Text style={styles.emptyText}>Không còn tài liệu nào chờ duyệt.</Text>
              </View>
            ) : (
              pendingDocuments.slice(0, 4).map((document, index) => (
                <View key={document.id}>
                  {index > 0 ? <View style={styles.divider} /> : null}
                  <PendingRow
                    icon="document-text-outline"
                    item={document}
                    onPress={() => navigation.navigate('AdminDocuments')}
                    subtitle={`${document.uploader?.name || 'Sinh viên'} · ${
                      document.category?.name || 'Chưa phân loại'
                    }`}
                  />
                </View>
              ))
            )}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Yêu cầu chờ duyệt</Text>
            <Pressable onPress={() => navigation.navigate('AdminRequests')}>
              <Text style={styles.sectionAction}>Xem tất cả</Text>
            </Pressable>
          </View>

          <View style={styles.pendingCard}>
            {pendingRequests.length === 0 ? (
              <View style={styles.emptyRow}>
                <Ionicons color={colors.success} name="checkmark-done-circle" size={20} />
                <Text style={styles.emptyText}>Không còn yêu cầu nào chờ duyệt.</Text>
              </View>
            ) : (
              pendingRequests.slice(0, 4).map((request, index) => (
                <View key={request.id}>
                  {index > 0 ? <View style={styles.divider} /> : null}
                  <PendingRow
                    icon="chatbubble-ellipses-outline"
                    item={request}
                    onPress={() => navigation.navigate('AdminRequests')}
                    subtitle={request.user?.name || 'Sinh viên UniShare'}
                  />
                </View>
              ))
            )}
          </View>
        </View>

        <View style={styles.lockCard}>
          <View style={styles.lockIcon}>
            <Ionicons color={colors.primary} name="lock-closed-outline" size={19} />
          </View>
          <View style={styles.lockText}>
            <Text style={styles.lockTitle}>Cơ chế khóa duyệt</Text>
            <Text style={styles.lockDescription}>
              Khi nhiều admin cùng bấm duyệt, chỉ một người nhận kết quả thành công.
              Người đến sau sẽ được thông báo bản ghi đã được xử lý bởi ai và lúc nào.
            </Text>
          </View>
        </View>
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
  hero: {
    backgroundColor: colors.navy,
    borderRadius: radius.xl,
    padding: 18,
    ...cardShadow,
  },
  heroTopRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  heroDate: {
    color: '#CBD5E1',
    fontSize: 10,
    fontWeight: '600',
  },
  heroGreeting: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 16,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.6,
    marginTop: 3,
  },
  heroSubtitle: {
    color: '#CBD5E1',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
    marginTop: 16,
  },
  section: {
    marginTop: 24,
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  sectionAction: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  pendingCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...cardShadow,
  },
  pendingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 11,
    padding: 13,
  },
  pressed: {
    opacity: 0.7,
  },
  pendingIcon: {
    alignItems: 'center',
    backgroundColor: colors.warningLight,
    borderRadius: radius.sm,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  pendingText: {
    flex: 1,
  },
  pendingTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  pendingSubtitle: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 2,
  },
  emptyRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
    padding: 16,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    backgroundColor: '#F1F5F9',
    height: 1,
    marginLeft: 58,
  },
  lockCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    flexDirection: 'row',
    gap: 11,
    marginTop: 22,
    padding: 14,
  },
  lockIcon: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.sm,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  lockText: {
    flex: 1,
  },
  lockTitle: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '900',
  },
  lockDescription: {
    color: colors.primaryDark,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 3,
  },
});
