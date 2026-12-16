import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
import { cardShadow, colors, radius } from '../theme';
import { formatDateTime } from '../utils/format';

const filters = [
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'approved', label: 'Đã duyệt' },
  { key: 'rejected', label: 'Từ chối' },
  { key: '', label: 'Tất cả' },
];

function AdminRequestCard({
  request,
  busyAction,
  onApprove,
  onReject,
}) {
  const pending = request.status === 'pending';
  const approving = busyAction === `approve-${request.id}`;

  return (
    <View style={styles.card}>
      <View style={styles.cardTopRow}>
        <View style={styles.categoryPill}>
          <Text numberOfLines={1} style={styles.categoryText}>
            {request.category?.name || 'Chưa phân loại'}
          </Text>
        </View>
        <StatusBadge status={request.status} />
      </View>

      <Text style={styles.cardTitle}>{request.title}</Text>
      <Text numberOfLines={4} style={styles.cardDescription}>
        {request.description}
      </Text>

      <View style={styles.metaRow}>
        <Ionicons color={colors.muted} name="person-outline" size={13} />
        <Text numberOfLines={1} style={styles.metaText}>
          {request.user?.name || 'Sinh viên UniShare'}
        </Text>
        <Ionicons
          color={colors.muted}
          name="calendar-outline"
          size={13}
          style={styles.metaIcon}
        />
        <Text style={styles.metaText}>{formatDateTime(request.created_at)}</Text>
      </View>

      {request.reviewed_by ? (
        <View style={styles.reviewerNote}>
          <Ionicons color={colors.primary} name="shield-checkmark-outline" size={14} />
          <Text style={styles.reviewerText}>
            {request.status === 'approved' ? 'Đã duyệt' : 'Đã từ chối'} bởi{' '}
            <Text style={styles.reviewerName}>{request.reviewed_by.name}</Text>
            {request.reviewed_at ? ` · ${formatDateTime(request.reviewed_at)}` : ''}
          </Text>
        </View>
      ) : null}

      {request.status === 'rejected' && request.admin_note ? (
        <View style={styles.adminNote}>
          <Ionicons color={colors.danger} name="information-circle-outline" size={14} />
          <Text style={styles.adminNoteText}>{request.admin_note}</Text>
        </View>
      ) : null}

      {pending ? (
        <View style={styles.cardActions}>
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
            onPress={onReject}
            title="Từ chối"
            variant="danger"
          />
        </View>
      ) : null}
    </View>
  );
}

export default function AdminRequestsScreen() {
  const [filter, setFilter] = useState('pending');
  const [requests, setRequests] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busyAction, setBusyAction] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchRequests = useCallback(
    async (targetPage = 1, mode = 'replace') => {
      if (mode === 'replace') {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      setError(null);

      try {
        const result = await api.getAdminRequests({ status: filter, page: targetPage });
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
    [filter],
  );

  useFocusEffect(
    useCallback(() => {
      fetchRequests(1, 'replace');
    }, [fetchRequests]),
  );

  async function approve(request) {
    setBusyAction(`approve-${request.id}`);
    setNotice(null);

    try {
      const result = await api.approveAdminRequest(request.id);

      setNotice({
        type: 'success',
        title: 'Phê duyệt thành công',
        message: result.message,
      });

      await fetchRequests(1, 'replace');
    } catch (requestError) {
      const conflict = requestError.status === 409;

      setNotice({
        type: conflict ? 'warning' : 'error',
        title: conflict ? 'Yêu cầu đã được xử lý' : 'Không thể xử lý yêu cầu',
        message: requestError.message,
      });

      if (conflict) {
        await fetchRequests(1, 'replace');
      }
    } finally {
      setBusyAction(null);
    }
  }

  function confirmApprove(request) {
    if (Platform.OS === 'web') {
      approve(request);
      return;
    }

    Alert.alert(
      'Phê duyệt yêu cầu',
      `Bạn có chắc muốn phê duyệt "${request.title}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Duyệt', onPress: () => approve(request) },
      ],
    );
  }

  function openReject(request) {
    setNotice(null);
    setNote('');
    setRejecting(request);
  }

  function closeReject() {
    if (submitting) return;
    setRejecting(null);
    setNote('');
  }

  async function submitReject() {
    if (!rejecting || !note.trim()) return;

    setSubmitting(true);

    try {
      const result = await api.rejectAdminRequest(rejecting.id, note.trim());

      setRejecting(null);
      setNote('');
      setNotice({
        type: 'success',
        title: 'Đã từ chối yêu cầu',
        message: result.message,
      });

      await fetchRequests(1, 'replace');
    } catch (requestError) {
      const conflict = requestError.status === 409;

      setRejecting(null);
      setNotice({
        type: conflict ? 'warning' : 'error',
        title: conflict ? 'Yêu cầu đã được xử lý' : 'Không thể xử lý yêu cầu',
        message: requestError.message,
      });

      if (conflict) {
        await fetchRequests(1, 'replace');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleRefresh() {
    setRefreshing(true);
    fetchRequests(1, 'replace');
  }

  function handleLoadMore() {
    if (loading || loadingMore || page >= lastPage) return;
    fetchRequests(page + 1, 'append');
  }

  function renderHeader() {
    return (
      <View style={styles.header}>
        <Text style={styles.eyebrow}>KIỂM DUYỆT</Text>
        <Text style={styles.title}>Yêu cầu tìm tài liệu</Text>
        <Text style={styles.subtitle}>
          Phê duyệt hoặc từ chối bài viết của sinh viên. Khi có tranh chấp, chỉ
          một admin xử lý thành công và những người sau nhận thông báo cụ thể.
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
          {total} yêu cầu · {loading ? 'đang tải...' : 'cập nhật mới nhất'}
        </Text>

        {notice ? (
          <NoticeBanner
            message={notice.message}
            onClose={() => setNotice(null)}
            title={notice.title}
            type={notice.type}
          />
        ) : null}

        {error && requests.length > 0 ? (
          <Text style={styles.inlineError}>{error}</Text>
        ) : null}
      </View>
    );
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
        icon="checkmark-done-outline"
        message={
          filter === 'pending'
            ? 'Mọi yêu cầu đã được xử lý. Bạn có thể chuyển sang bộ lọc khác.'
            : 'Chưa có yêu cầu phù hợp với bộ lọc.'
        }
        title={filter === 'pending' ? 'Không còn yêu cầu chờ duyệt' : 'Không có yêu cầu'}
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
          <AdminRequestCard
            busyAction={busyAction}
            onApprove={() => confirmApprove(item)}
            onReject={() => openReject(item)}
            request={item}
          />
        )}
        showsVerticalScrollIndicator={false}
      />

      <Modal
        animationType="fade"
        onRequestClose={closeReject}
        transparent
        visible={Boolean(rejecting)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Từ chối yêu cầu</Text>
            <Text numberOfLines={2} style={styles.modalSubtitle}>
              {rejecting?.title}
            </Text>

            <Text style={styles.modalLabel}>Lý do từ chối *</Text>
            <TextInput
              autoFocus
              maxLength={1000}
              multiline
              onChangeText={setNote}
              placeholder="Ví dụ: Nội dung chưa rõ ràng, vui lòng bổ sung thông tin."
              placeholderTextColor={colors.muted}
              style={styles.modalInput}
              value={note}
            />
            <Text style={styles.modalHint}>{note.length}/1000 ký tự</Text>

            <View style={styles.modalActions}>
              <AppButton
                compact
                disabled={submitting}
                onPress={closeReject}
                style={styles.modalButton}
                title="Hủy"
                variant="outline"
              />
              <AppButton
                compact
                disabled={!note.trim() || submitting}
                loading={submitting}
                onPress={submitReject}
                style={styles.modalButton}
                title="Từ chối"
                variant="danger"
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    fontSize: 12,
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
    fontSize: 11,
    fontWeight: '800',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  resultText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  inlineError: {
    color: colors.danger,
    fontSize: 11,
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
    backgroundColor: colors.purpleLight,
    borderRadius: radius.pill,
    flexShrink: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  categoryText: {
    color: colors.purple,
    fontSize: 11,
    fontWeight: '800',
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  cardDescription: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    marginTop: 9,
  },
  metaIcon: {
    marginLeft: 8,
  },
  metaText: {
    color: colors.muted,
    flexShrink: 1,
    fontSize: 11,
    fontWeight: '600',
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
    fontSize: 10,
    lineHeight: 16,
  },
  reviewerName: {
    fontWeight: '900',
  },
  adminNote: {
    alignItems: 'flex-start',
    backgroundColor: colors.dangerLight,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 7,
    marginTop: 10,
    padding: 10,
  },
  adminNoteText: {
    color: colors.danger,
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 13,
  },
  approveButton: {
    backgroundColor: colors.successLight,
    borderColor: colors.successLight,
  },
  modalBackdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(15,23,42,0.55)',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 18,
    width: '100%',
  },
  modalTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  modalSubtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
  },
  modalLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 16,
  },
  modalInput: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.text,
    fontSize: 13,
    marginTop: 7,
    minHeight: 100,
    padding: 12,
    textAlignVertical: 'top',
  },
  modalHint: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 5,
    textAlign: 'right',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 16,
  },
  modalButton: {
    flex: 1,
  },
});
