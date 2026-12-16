import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cardShadow, colors, radius } from '../theme';
import { formatDate } from '../utils/format';
import StatusBadge from './StatusBadge';

export default function RequestCard({ request, showStatus = false, onPress }) {
  if (!request) return null;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && onPress && styles.pressed]}
    >
      <View style={styles.topRow}>
        <View style={styles.categoryPill}>
          <Text numberOfLines={1} style={styles.categoryText}>
            {request.category?.name || 'Chưa phân loại'}
          </Text>
        </View>

        {showStatus ? <StatusBadge status={request.status} /> : null}
      </View>

      <Text style={styles.title}>{request.title}</Text>
      <Text numberOfLines={3} style={styles.description}>
        {request.description}
      </Text>

      {request.status === 'rejected' && request.admin_note ? (
        <View style={styles.adminNote}>
          <Ionicons color={colors.danger} name="information-circle-outline" size={15} />
          <Text style={styles.adminNoteText}>{request.admin_note}</Text>
        </View>
      ) : null}

      <View style={styles.footer}>
        <View style={styles.author}>
          <View style={styles.avatar}>
            <Ionicons color={colors.primary} name="person" size={13} />
          </View>
          <Text numberOfLines={1} style={styles.authorName}>
            {request.user?.name || 'Sinh viên UniShare'}
          </Text>
        </View>

        <View style={styles.date}>
          <Ionicons color={colors.muted} name="calendar-outline" size={13} />
          <Text style={styles.dateText}>{formatDate(request.created_at)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: 12,
    padding: 15,
    ...cardShadow,
  },
  pressed: {
    opacity: 0.75,
  },
  topRow: {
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
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  description: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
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
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    marginTop: 12,
  },
  author: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 7,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    height: 26,
    justifyContent: 'center',
    width: 26,
  },
  authorName: {
    color: colors.muted,
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
  },
  date: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  dateText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600',
  },
});
