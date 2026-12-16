import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import * as api from '../api/unishare';
import AppButton from '../components/AppButton';
import EmptyState from '../components/EmptyState';
import ErrorView from '../components/ErrorView';
import LoadingView from '../components/LoadingView';
import RequestCard from '../components/RequestCard';
import Screen from '../components/Screen';
import { colors, radius } from '../theme';

export default function RequestsScreen({ navigation, route }) {
  const [tab, setTab] = useState(
    route.params?.initialTab === 'mine' ? 'mine' : 'community',
  );
  const [requests, setRequests] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (route.params?.initialTab) {
      setTab(route.params.initialTab);
      navigation.setParams({ initialTab: undefined });
    }
  }, [navigation, route.params?.initialTab]);

  const fetchRequests = useCallback(
    async (targetPage = 1, mode = 'replace') => {
      if (mode === 'replace') {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      setError(null);

      try {
        const fetcher = tab === 'mine' ? api.getMyRequests : api.getRequests;
        const result = await fetcher(targetPage);
        const items = result.data ?? [];

        if (mode === 'append') {
          setRequests((current) => [...current, ...items]);
        } else {
          setRequests(items);
        }

        setPage(result.meta?.current_page ?? targetPage);
        setLastPage(result.meta?.last_page ?? 1);
        setTotal(result.meta?.total ?? items.length);
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [tab],
  );

  useFocusEffect(
    useCallback(() => {
      fetchRequests(1, 'replace');
    }, [fetchRequests]),
  );

  function handleRefresh() {
    setRefreshing(true);
    fetchRequests(1, 'replace');
  }

  function handleLoadMore() {
    if (loading || loadingMore || page >= lastPage) return;
    fetchRequests(page + 1, 'append');
  }

  function renderEmpty() {
    if (loading) {
      return <LoadingView message="Đang tải yêu cầu..." />;
    }

    if (error) {
      return <ErrorView message={error} onRetry={() => fetchRequests(1, 'replace')} />;
    }

    return (
      <EmptyState
        actionLabel={tab === 'mine' ? 'Tạo yêu cầu' : undefined}
        icon="chatbubbles-outline"
        message={
          tab === 'mine'
            ? 'Hãy gửi yêu cầu đầu tiên để cộng đồng cùng hỗ trợ.'
            : 'Các yêu cầu đã được duyệt sẽ xuất hiện tại đây.'
        }
        onAction={
          tab === 'mine' ? () => navigation.navigate('CreateRequest') : undefined
        }
        title={
          tab === 'mine' ? 'Bạn chưa có yêu cầu nào' : 'Chưa có yêu cầu nào'
        }
      />
    );
  }

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.listContent}
        data={requests}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator color={colors.primary} style={styles.footerLoader} />
          ) : null
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.eyebrow}>CỘNG ĐỒNG</Text>
            <Text style={styles.title}>Yêu cầu tài liệu</Text>
            <Text style={styles.subtitle}>
              Đăng yêu cầu để cộng đồng UniShare giúp bạn tìm tài liệu phù hợp.
            </Text>

            <AppButton
              compact
              icon="add-outline"
              onPress={() => navigation.navigate('CreateRequest')}
              style={styles.createButton}
              title="Tạo yêu cầu"
            />

            <View style={styles.segment}>
              <Pressable
                onPress={() => setTab('community')}
                style={[
                  styles.segmentButton,
                  tab === 'community' && styles.segmentActive,
                ]}
              >
                <Ionicons
                  color={tab === 'community' ? colors.primary : colors.muted}
                  name="people-outline"
                  size={15}
                />
                <Text
                  style={[
                    styles.segmentText,
                    tab === 'community' && styles.segmentTextActive,
                  ]}
                >
                  Cộng đồng
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setTab('mine')}
                style={[styles.segmentButton, tab === 'mine' && styles.segmentActive]}
              >
                <Ionicons
                  color={tab === 'mine' ? colors.primary : colors.muted}
                  name="person-outline"
                  size={15}
                />
                <Text
                  style={[
                    styles.segmentText,
                    tab === 'mine' && styles.segmentTextActive,
                  ]}
                >
                  Của tôi
                </Text>
              </Pressable>
            </View>

            <Text style={styles.resultText}>
              {total} yêu cầu {tab === 'mine' ? 'của bạn' : 'đã được duyệt'}
            </Text>

            {error && requests.length > 0 ? (
              <Text style={styles.inlineError}>{error}</Text>
            ) : null}
          </View>
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={handleRefresh}
            refreshing={refreshing}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => (
          <RequestCard request={item} showStatus={tab === 'mine'} />
        )}
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: 110,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  header: {
    marginBottom: 14,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  title: {
    color: colors.text,
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: -0.7,
    marginTop: 3,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  createButton: {
    alignSelf: 'flex-start',
    marginTop: 14,
  },
  segment: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
    marginTop: 16,
    padding: 4,
  },
  segmentButton: {
    alignItems: 'center',
    borderRadius: radius.sm,
    flex: 1,
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
    minHeight: 36,
  },
  segmentActive: {
    backgroundColor: colors.primaryLight,
  },
  segmentText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  resultText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 12,
  },
  inlineError: {
    color: colors.danger,
    fontSize: 11,
    marginTop: 8,
  },
  footerLoader: {
    marginVertical: 18,
  },
});
