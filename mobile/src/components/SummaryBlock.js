import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../theme';
import { formatDateTime } from '../utils/format';
import AppButton from './AppButton';

const STATUS_LABELS = {
  none: 'Chưa tóm tắt',
  queued: 'Đang xếp hàng',
  processing: 'Đang tóm tắt',
  ready: 'Sẵn sàng',
  failed: 'Lỗi tóm tắt',
  no_text: 'Không đủ chữ',
};

function statusTone(status) {
  if (status === 'ready') return styles.badgeReady;
  if (status === 'failed' || status === 'no_text') return styles.badgeError;
  return styles.badgePending;
}

export default function SummaryBlock({
  document,
  isAdmin = false,
  onRegenerate,
  regenerating = false,
}) {
  if (!document) return null;

  const status = document.summary_status || 'none';
  const active = status === 'queued' || status === 'processing';
  const summary = typeof document.summary === 'string' ? document.summary.trim() : '';
  const hasSummary = summary.length > 0;
  const points = Array.isArray(document.summary_points)
    ? document.summary_points.filter((point) => typeof point === 'string' && point.trim())
    : [];
  const languageName =
    document.source_language_name ||
    (status === 'ready' || hasSummary ? 'Không xác định' : null);

  const regenerateTitle =
    hasSummary || status === 'ready'
      ? 'Tạo lại tóm tắt'
      : status === 'no_text'
        ? 'Thử trích xuất lại'
        : 'Tạo tóm tắt';

  const showRegenerate =
    isAdmin && Boolean(onRegenerate) && !active && !regenerating;

  return (
    <View style={styles.box}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons color={colors.primary} name="sparkles-outline" size={16} />
          <Text style={styles.title}>Tóm tắt AI</Text>
          <Text style={styles.subtitle}>tiếng Việt</Text>
        </View>

        {isAdmin ? (
          <View style={[styles.badge, statusTone(status)]}>
            <Text style={styles.badgeText}>{STATUS_LABELS[status] || status}</Text>
          </View>
        ) : null}
      </View>

      {languageName ? (
        <View style={styles.languageRow}>
          <Ionicons color={colors.primaryDark} name="language-outline" size={14} />
          <Text style={styles.languageText}>
            Ngôn ngữ tài liệu: <Text style={styles.languageValue}>{languageName}</Text>
          </Text>
        </View>
      ) : null}

      {active ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={colors.primary} size="small" />
          <Text style={styles.loadingText}>
            {hasSummary
              ? 'Đang tạo lại tóm tắt bằng AI...'
              : 'Đang tạo tóm tắt bằng AI, vui lòng chờ trong giây lát...'}
          </Text>
        </View>
      ) : null}

      {status === 'no_text' ? (
        <Text style={styles.errorText}>
          Không trích xuất được chữ từ tài liệu này (có thể là PDF quét hoặc file chỉ chứa ảnh).
          Hệ thống chưa hỗ trợ OCR.
        </Text>
      ) : null}

      {status === 'failed' && isAdmin ? (
        <Text style={styles.errorText}>
          {document.summary_error || 'Chưa tạo được tóm tắt cho tài liệu này.'}
        </Text>
      ) : null}

      {status === 'none' ? (
        <Text style={styles.mutedText}>
          {isAdmin
            ? 'Tài liệu chưa có tóm tắt. Bấm tạo tóm tắt để xử lý.'
            : 'Tài liệu này chưa có tóm tắt AI.'}
        </Text>
      ) : null}

      {status === 'failed' && !isAdmin && !hasSummary ? (
        <Text style={styles.mutedText}>Tài liệu này chưa có tóm tắt AI.</Text>
      ) : null}

      {hasSummary ? <Text style={styles.summaryText}>{summary}</Text> : null}

      {points.length > 0 ? (
        <View style={styles.points}>
          {points.map((point, index) => (
            <View key={`${index}-${point}`} style={styles.pointRow}>
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.pointText}>{point}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {hasSummary && document.summary_generated_at ? (
        <Text style={styles.metaText}>
          Tạo lúc {formatDateTime(document.summary_generated_at)}
        </Text>
      ) : null}

      {showRegenerate ? (
        <AppButton
          compact
          disabled={regenerating}
          icon="refresh-outline"
          loading={regenerating}
          loadingTitle="Đang gửi yêu cầu..."
          onPress={onRegenerate}
          style={styles.actionButton}
          title={regenerateTitle}
          variant="outline"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#F8FAFC',
    borderColor: colors.blueLight,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: 12,
    padding: 12,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexShrink: 1,
    gap: 5,
  },
  title: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '600',
  },
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  badgeReady: {
    backgroundColor: colors.successLight,
  },
  badgePending: {
    backgroundColor: colors.warningLight,
  },
  badgeError: {
    backgroundColor: colors.dangerLight,
  },
  badgeText: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  languageRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    marginTop: 8,
  },
  languageText: {
    color: colors.primaryDark,
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  languageValue: {
    fontWeight: '700',
  },
  loadingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  loadingText: {
    color: colors.muted,
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  mutedText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  summaryText: {
    color: '#334155',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  points: {
    gap: 5,
    marginTop: 9,
  },
  pointRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 7,
  },
  bullet: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  pointText: {
    color: '#334155',
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  metaText: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 8,
  },
  actionButton: {
    alignSelf: 'flex-start',
    marginTop: 10,
  },
});
