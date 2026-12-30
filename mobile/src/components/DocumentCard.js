import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { cardShadow, colors, radius } from '../theme';
import { formatDate, formatFileSize } from '../utils/format';
import StatusBadge from './StatusBadge';

export default function DocumentCard({
  document,
  onPress,
  onDownload,
  downloading = false,
  compact = false,
}) {
  if (!document) return null;

  const showStatus = document.status !== 'approved';

  return (
    <View style={[styles.card, compact && styles.compactCard]}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => [styles.body, pressed && onPress && styles.pressed]}
      >
        <View style={styles.topRow}>
          <View style={styles.categoryPill}>
            <Text numberOfLines={1} style={styles.categoryText}>
              {document.category?.name || 'Chưa phân loại'}
            </Text>
          </View>

          {showStatus ? <StatusBadge status={document.status} /> : null}
        </View>

        <Text numberOfLines={2} style={styles.title}>
          {document.title}
        </Text>

        {!compact && document.description ? (
          <Text numberOfLines={2} style={styles.description}>
            {document.description}
          </Text>
        ) : null}

        {!compact && document.summary ? (
          <View style={styles.summaryBox}>
            <View style={styles.summaryHeader}>
              <Ionicons color={colors.primary} name="sparkles-outline" size={14} />
              <Text style={styles.summaryTitle}>Tóm tắt AI</Text>
              {document.source_language_name ? (
                <Text numberOfLines={1} style={styles.summaryLanguage}>
                  · Ngôn ngữ: {document.source_language_name}
                </Text>
              ) : null}
            </View>
            <Text numberOfLines={4} style={styles.summaryText}>
              {document.summary}
            </Text>
          </View>
        ) : null}

        {!compact &&
        !document.summary &&
        (document.summary_status === 'queued' ||
          document.summary_status === 'processing') ? (
          <View style={styles.summaryBox}>
            <View style={styles.summaryHeader}>
              <Ionicons color={colors.primary} name="sparkles-outline" size={14} />
              <Text style={styles.summaryTitle}>Tóm tắt AI</Text>
            </View>
            <Text style={styles.summaryLoading}>Đang tạo tóm tắt bằng AI...</Text>
          </View>
        ) : null}

        <View style={styles.metaRow}>
          <Ionicons color={colors.muted} name="person-outline" size={13} />
          <Text numberOfLines={1} style={styles.metaText}>
            {document.uploader?.name || 'UniShare'}
          </Text>

          <Ionicons
            color={colors.muted}
            name="calendar-outline"
            size={13}
            style={styles.metaIcon}
          />
          <Text style={styles.metaText}>{formatDate(document.created_at)}</Text>
        </View>

        <View style={styles.metaRow}>
          <Ionicons color={colors.muted} name="document-outline" size={13} />
          <Text style={styles.metaText}>{formatFileSize(document.file_size)}</Text>

          <Ionicons
            color={colors.muted}
            name="download-outline"
            size={13}
            style={styles.metaIcon}
          />
          <Text style={styles.metaText}>{document.download_count || 0} lượt tải</Text>
        </View>
      </Pressable>

      {!compact && document.download_url && onDownload ? (
        <View style={styles.footer}>
          <View style={styles.fileNameWrap}>
            <Ionicons color={colors.muted} name="attach-outline" size={14} />
            <Text numberOfLines={1} style={styles.fileName}>
              {document.file_name}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={downloading}
            hitSlop={8}
            onPress={onDownload}
            style={({ pressed }) => [
              styles.downloadButton,
              pressed && styles.pressed,
              downloading && styles.disabled,
            ]}
          >
            {downloading ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <>
                <Ionicons color={colors.primary} name="download-outline" size={16} />
                <Text style={styles.downloadText}>Tải</Text>
              </>
            )}
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
    ...cardShadow,
  },
  compactCard: {
    marginBottom: 10,
  },
  body: {
    padding: 15,
  },
  pressed: {
    opacity: 0.75,
  },
  disabled: {
    opacity: 0.55,
  },
  topRow: {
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
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 22,
  },
  description: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 6,
  },
  summaryBox: {
    backgroundColor: '#F8FAFC',
    borderColor: colors.blueLight,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: 10,
    padding: 10,
  },
  summaryHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    marginBottom: 5,
  },
  summaryTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  summaryLanguage: {
    color: colors.primaryDark,
    flexShrink: 1,
    fontSize: 11,
    fontWeight: '600',
  },
  summaryText: {
    color: '#334155',
    fontSize: 13,
    lineHeight: 19,
  },
  summaryLoading: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    marginTop: 8,
  },
  metaIcon: {
    marginLeft: 10,
  },
  metaText: {
    color: colors.muted,
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  fileNameWrap: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 5,
  },
  fileName: {
    color: colors.muted,
    flex: 1,
    fontSize: 12,
  },
  downloadButton: {
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 4,
    minHeight: 32,
    paddingHorizontal: 12,
  },
  downloadText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
