import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import * as api from '../api/unishare';
import AppButton from '../components/AppButton';
import EmptyState from '../components/EmptyState';
import ErrorView from '../components/ErrorView';
import LoadingView from '../components/LoadingView';
import NoticeBanner from '../components/NoticeBanner';
import Screen from '../components/Screen';
import StatusBadge from '../components/StatusBadge';
import SummaryBlock from '../components/SummaryBlock';
import { cardShadow, colors, radius } from '../theme';
import { formatDateTime, formatFileSize } from '../utils/format';

const filters = [
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'approved', label: 'Đã duyệt' },
  { key: 'rejected', label: 'Từ chối' },
  { key: '', label: 'Tất cả' },
];

function AdminDocumentCard({
  document,
  busyAction,
  downloading,
  onApprove,
  onReject,
  onDownload,
  onRegenerate,
  regenerating,
}) {
  const pending = document.status === 'pending';
  const approving = busyAction === `approve-${document.id}`;
  const rejecting = busyAction === `reject-${document.id}`;

  return (
    <View style={styles.card}>
      <View style={styles.cardTopRow}>
        <View style={styles.categoryPill}>
          <Text numberOfLines={1} style={styles.categoryText}>
            {document.category?.name || 'Chưa phân loại'}
          </Text>
        </View>
        <StatusBadge status={document.status} />
      </View>

      <Text style={styles.cardTitle}>{document.title}</Text>

      {document.description ? (
        <Text numberOfLines={3} style={styles.cardDescription}>
          {document.description}
        </Text>
      ) : null}

      <SummaryBlock
        document={document}
        isAdmin
        onRegenerate={onRegenerate}
        regenerating={regenerating}
      />

      <View style={styles.metaRow}>
        <Ionicons color={colors.muted} name="person-outline" size={13} />
        <Text numberOfLines={1} style={styles.metaText}>
          {document.uploader?.name || 'Sinh viên UniShare'}
        </Text>
        <Ionicons
          color={colors.muted}
          name="calendar-outline"
          size={13}
          style={styles.metaIcon}
        />
        <Text style={styles.metaText}>{formatDateTime(document.created_at)}</Text>
      </View>

      <View style={styles.metaRow}>
        <Ionicons color={colors.muted} name="document-outline" size={13} />
        <Text numberOfLines={1} style={styles.metaText}>
          {document.file_name}
        </Text>
        <Text style={styles.metaDot}>·</Text>
        <Text style={styles.metaText}>{formatFileSize(document.file_size)}</Text>
      </View>

      {document.reviewed_by ? (
        <View style={styles.reviewerNote}>
          <Ionicons color={colors.primary} name="shield-checkmark-outline" size={14} />
          <Text style={styles.reviewerText}>
            {document.status === 'approved' ? 'Đã duyệt' : 'Đã từ chối'} bởi{' '}
            <Text style={styles.reviewerName}>{document.reviewed_by.name}</Text>
            {document.reviewed_at ? ` · ${formatDateTime(document.reviewed_at)}` : ''}
          </Text>
        </View>
      ) : null}

      <View style={styles.cardActions}>
        <AppButton
          compact
          disabled={Boolean(busyAction)}
          icon="download-outline"
          loading={downloading}
          onPress={onDownload}
          title="Tải"
          variant="outline"
        />

        {pending ? (
          <>
            <AppButton
              compact
              disabled={Boolean(busyAction)}
              icon="checkmark-outline"
              loading={approving}
              onPress={onApprove}
              style={styles.approveButton}
              title="Duyệt"
            />
            <AppButton
              compact
              disabled={Boolean(busyAction)}
              icon="close-outline"
              loading={rejecting}
              onPress={onReject}
              title="Từ chối"
              variant="danger"
            />
          </>
        ) : null}
      </View>
    </View>
  );
}

export default function AdminDocumentsScreen() {
  const [filter, setFilter] = useState('pending');
  const [documents, setDocuments] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busyAction, setBusyAction] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [regeneratingId, setRegeneratingId] = useState(null);

  const fetchDocuments = useCallback(
    async (targetPage = 1, mode = 'replace') => {
      const silent = mode === 'silent';

      if (mode === 'replace') {
        setLoading(true);
      } else if (mode === 'append') {
        setLoadingMore(true);
      }

      if (!silent) {
        setError(null);
      }

      try {
        const result = await api.getAdminDocuments({ status: filter, page: targetPage });
        const items = result.data ?? [];

        if (mode === 'append') {
          setDocuments((current) => [...current, ...items]);
        } else {
          setDocuments(items);
        }

        setError(null);
        setPage(result.meta?.current_page ?? targetPage);
        setLastPage(result.meta?.last_page ?? 1);
        setTotal(result.meta?.total ?? items.length);
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        if (!silent) {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    [filter],
  );

  useFocusEffect(
    useCallback(() => {
      fetchDocuments(1, 'replace');
    }, [fetchDocuments]),
  );

  const hasPendingSummaries = documents.some((item) =>
    ['none', 'queued', 'processing'].includes(item.summary_status || 'none'),
  );

  useEffect(() => {
    if (!hasPendingSummaries || loading) return undefined;

    const timer = setTimeout(() => {
      fetchDocuments(1, 'silent');
    }, 3000);

    return () => clearTimeout(timer);
  }, [documents, fetchDocuments, hasPendingSummaries, loading]);

  async function decide(document, action) {
    setBusyAction(`${action}-${document.id}`);
    setNotice(null);

    try {
      const result =
        action === 'approve'
          ? await api.approveAdminDocument(document.id)
          : await api.rejectAdminDocument(document.id);

      setNotice({
        type: 'success',
        title: action === 'approve' ? 'Phê duyệt thành công' : 'Đã từ chối tài liệu',
        message: result.message,
      });

      await fetchDocuments(1, 'replace');
    } catch (requestError) {
      const conflict = requestError.status === 409;

      setNotice({
        type: conflict ? 'warning' : 'error',
        title: conflict ? 'Tài liệu đã được xử lý' : 'Không thể xử lý tài liệu',
        message: requestError.message,
      });

      if (conflict) {
        await fetchDocuments(1, 'replace');
      }
    } finally {
      setBusyAction(null);
    }
  }

  function confirmDecision(document, action) {
    const run = () => decide(document, action);

    if (Platform.OS === 'web') {
      run();
      return;
    }

    Alert.alert(
      action === 'approve' ? 'Phê duyệt tài liệu' : 'Từ chối tài liệu',
      `Bạn có chắc muốn ${
        action === 'approve' ? 'phê duyệt' : 'từ chối'
      } "${document.title}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: action === 'approve' ? 'Duyệt' : 'Từ chối',
          style: action === 'reject' ? 'destructive' : 'default',
          onPress: run,
        },
      ],
    );
  }

  async function handleDownload(document) {
    setDownloadingId(document.id);

    try {
      await api.downloadDocument(document);
    } catch (downloadError) {
      setNotice({
        type: 'error',
        title: 'Không thể tải tài liệu',
        message: downloadError.message,
      });
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleRegenerateSummary(document) {
    setRegeneratingId(document.id);
    setNotice(null);

    try {
      const result = await api.regenerateAdminDocumentSummary(document.id);

      setNotice({
        type: result?.queued ? 'success' : 'warning',
        title: result?.queued ? 'Đã xếp hàng tóm tắt' : 'Chưa thể tóm tắt',
        message:
          result?.message ||
          (result?.queued
            ? 'AI đang tạo tóm tắt, màn hình sẽ tự cập nhật khi xong.'
            : 'Không thể bắt đầu tóm tắt lúc này.'),
      });

      await fetchDocuments(1, 'replace');
    } catch (requestError) {
      setNotice({
        type: 'error',
        title: 'Không thể tạo tóm tắt',
        message: requestError.message,
      });
    } finally {
      setRegeneratingId(null);
    }
  }

  function handleRefresh() {
    setRefreshing(true);
    fetchDocuments(1, 'replace');
  }

  function handleLoadMore() {
    if (loading || loadingMore || page >= lastPage) return;
    fetchDocuments(page + 1, 'append');
  }

  function renderHeader() {
    return (
      <View style={styles.header}>
        <Text style={styles.eyebrow}>KIỂM DUYỆT</Text>
        <Text style={styles.title}>Tài liệu sinh viên</Text>
        <Text style={styles.subtitle}>
          Duyệt hoặc từ chối tài liệu. Nếu một admin khác vừa xử lý, bạn sẽ nhận
          thông báo ngay trên màn hình.
        </Text>

        <ScrollView
          contentContainerStyle={styles.filterRow}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {filters.map((item) => {
            const active = filter === item.key;

            return (
              <Pressable
                key={item.key || 'all'}
                onPress={() => setFilter(item.key)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[styles.filterText, active && styles.filterTextActive]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.resultText}>
          {total} tài liệu · {loading ? 'đang tải...' : 'cập nhật mới nhất'}
        </Text>

        {notice ? (
          <NoticeBanner
            message={notice.message}
            onClose={() => setNotice(null)}
            title={notice.title}
            type={notice.type}
          />
        ) : null}

        {error && documents.length > 0 ? (
          <Text style={styles.inlineError}>{error}</Text>
        ) : null}
      </View>
    );
  }

  function renderEmpty() {
    if (loading) {
      return <LoadingView message="Đang tải tài liệu..." />;
    }

    if (error) {
      return <ErrorView message={error} onRetry={() => fetchDocuments(1, 'replace')} />;
    }

    return (
      <EmptyState
        icon="checkmark-done-outline"
        message={
          filter === 'pending'
            ? 'Mọi tài liệu đã được xử lý. Bạn có thể chuyển sang bộ lọc khác.'
            : 'Chưa có tài liệu phù hợp với bộ lọc.'
        }
        title={filter === 'pending' ? 'Không còn tài liệu chờ duyệt' : 'Không có tài liệu'}
      />
    );
  }

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.listContent}
        data={documents}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator color={colors.primary} style={styles.footerLoader} />
          ) : null
        }
        ListHeaderComponent={renderHeader}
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
          <AdminDocumentCard
            busyAction={busyAction}
            document={item}
            downloading={downloadingId === item.id}
            onApprove={() => confirmDecision(item, 'approve')}
            onDownload={() => handleDownload(item)}
            onRegenerate={() => handleRegenerateSummary(item)}
            onReject={() => confirmDecision(item, 'reject')}
            regenerating={regeneratingId === item.id}
          />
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
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  title: {
    color: colors.text,
    fontSize: 27,
    fontWeight: '700',
    letterSpacing: 0,
    marginTop: 3,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 14,
  },
  filterChip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  resultText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  inlineError: {
    color: colors.danger,
    fontSize: 12,
    marginTop: 8,
  },
  footerLoader: {
    marginVertical: 18,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: 12,
    padding: 15,
    ...cardShadow,
  },
  cardTopRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  categoryPill: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    flexShrink: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  categoryText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 22,
  },
  cardDescription: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 6,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    marginTop: 8,
  },
  metaIcon: {
    marginLeft: 8,
  },
  metaText: {
    color: colors.muted,
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  metaDot: {
    color: colors.muted,
    fontSize: 12,
  },
  reviewerNote: {
    alignItems: 'flex-start',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 7,
    marginTop: 11,
    padding: 10,
  },
  reviewerText: {
    color: colors.primaryDark,
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  reviewerName: {
    fontWeight: '700',
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 13,
  },
  approveButton: {
    backgroundColor: colors.successLight,
    borderColor: colors.successLight,
  },
});
