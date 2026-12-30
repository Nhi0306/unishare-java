import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import * as api from '../api/unishare';
import AppButton from '../components/AppButton';
import EmptyState from '../components/EmptyState';
import Screen from '../components/Screen';
import StatusBadge from '../components/StatusBadge';
import SummaryBlock from '../components/SummaryBlock';
import { cardShadow, colors, radius } from '../theme';
import { formatDate, formatFileSize } from '../utils/format';

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons color={colors.primary} name={icon} size={15} />
      </View>

      <Text style={styles.infoLabel}>{label}</Text>
      <Text numberOfLines={2} style={styles.infoValue}>
        {value}
      </Text>
    </View>
  );
}

export default function DocumentDetailScreen({ route }) {
  const initialDocument = route.params?.document;
  const [document, setDocument] = useState(initialDocument);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!initialDocument?.id) return undefined;

    let active = true;

    api
      .getDocument(initialDocument.id)
      .then((result) => {
        if (active && result?.data) {
          setDocument(result.data);
        }
      })
      .catch(() => {
        // Keep the list payload visible if the refresh fails.
      });

    return () => {
      active = false;
    };
  }, [initialDocument?.id]);

  const summaryStatus = document?.summary_status;

  useEffect(() => {
    if (!initialDocument?.id) return undefined;
    if (summaryStatus !== 'queued' && summaryStatus !== 'processing') {
      return undefined;
    }

    let active = true;

    const timer = setTimeout(() => {
      api
        .getDocument(initialDocument.id)
        .then((result) => {
          if (active && result?.data) {
            setDocument(result.data);
          }
        })
        .catch(() => {
          // Keep current data; next status refresh may retry if still processing.
        });
    }, 3000);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [initialDocument?.id, summaryStatus]);

  async function handleDownload() {
    setDownloading(true);

    try {
      await api.downloadDocument(document);
    } catch (downloadError) {
      Alert.alert('Không thể tải tài liệu', downloadError.message);
    } finally {
      setDownloading(false);
    }
  }

  if (!document) {
    return (
      <Screen edges={['left', 'right']}>
        <EmptyState
          icon="document-outline"
          message="Không tìm thấy thông tin tài liệu."
          title="Tài liệu không tồn tại"
        />
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryText}>
              {document.category?.name || 'Chưa phân loại'}
            </Text>
          </View>

          <StatusBadge status={document.status} />
        </View>

        <Text style={styles.title}>{document.title}</Text>
        <Text style={styles.date}>Đăng ngày {formatDate(document.created_at)}</Text>

        <View style={styles.highlightRow}>
          <View style={styles.highlight}>
            <Ionicons color={colors.primary} name="download-outline" size={18} />
            <View>
              <Text style={styles.highlightValue}>{document.download_count || 0}</Text>
              <Text style={styles.highlightLabel}>Lượt tải</Text>
            </View>
          </View>

          <View style={styles.highlight}>
            <Ionicons color={colors.purple} name="layers-outline" size={18} />
            <View>
              <Text style={styles.highlightValue}>
                {formatFileSize(document.file_size)}
              </Text>
              <Text style={styles.highlightLabel}>Dung lượng</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Mô tả</Text>
          <Text style={styles.description}>
            {document.description || 'Tài liệu này chưa có mô tả.'}
          </Text>
        </View>

        <SummaryBlock document={document} />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Thông tin tài liệu</Text>

          <InfoRow
            icon="person-outline"
            label="Người đăng"
            value={document.uploader?.name || 'UniShare'}
          />
          <InfoRow
            icon="folder-outline"
            label="Danh mục"
            value={document.category?.name || 'Chưa phân loại'}
          />
          <InfoRow
            icon="document-outline"
            label="Tên file"
            value={document.file_name}
          />
          <InfoRow
            icon="calendar-outline"
            label="Ngày đăng"
            value={formatDate(document.created_at)}
          />
        </View>

        {document.download_url ? (
          <AppButton
            icon="download-outline"
            loading={downloading}
            onPress={handleDownload}
            title="Tải & mở tài liệu"
          />
        ) : (
          <View style={styles.pendingBox}>
            <Ionicons color={colors.warning} name="time-outline" size={20} />
            <Text style={styles.pendingText}>
              Tài liệu đang chờ Admin duyệt nên chưa thể tải xuống.
            </Text>
          </View>
        )}

        <Text style={styles.note}>
          Tài liệu được chia sẻ bởi cộng đồng UniShare. Hãy tôn trọng bản quyền và
          sử dụng cho mục đích học tập.
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 36,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  categoryPill: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    flexShrink: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  categoryText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    color: colors.text,
    fontSize: 25,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 33,
    marginTop: 14,
  },
  date: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 6,
  },
  highlightRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  highlight: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 13,
    ...cardShadow,
  },
  highlightValue: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  highlightLabel: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: 14,
    padding: 16,
    ...cardShadow,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  description: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  infoRow: {
    alignItems: 'center',
    borderTopColor: '#F1F5F9',
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 9,
    paddingVertical: 9,
  },
  infoIcon: {
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  infoLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
    width: 82,
  },
  infoValue: {
    color: colors.text,
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
  },
  pendingBox: {
    alignItems: 'flex-start',
    backgroundColor: colors.warningLight,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 9,
    marginTop: 18,
    padding: 14,
  },
  pendingText: {
    color: colors.warning,
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  note: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 18,
    textAlign: 'center',
  },
});
