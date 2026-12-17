import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import * as api from '../api/unishare';
import { useAuth } from '../auth/AuthContext';
import EmptyState from '../components/EmptyState';
import ErrorView from '../components/ErrorView';
import LoadingView from '../components/LoadingView';
import Screen from '../components/Screen';
import { cardShadow, colors, radius } from '../theme';
import { formatDateTime, getInitials } from '../utils/format';

export default function MessagesScreen({ navigation }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);

  const fetchConversations = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError(null);

    try {
      const result = await api.getConversations();
      setConversations(result.data ?? []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchConversations(true);

      const timer = setInterval(() => fetchConversations(false), 5000);

      return () => clearInterval(timer);
    }, [fetchConversations]),
  );

  async function handleStart() {
    if (starting) return;

    setStarting(true);
    setError(null);

    try {
      const result = await api.openConversation({});
      const conversation = result.data;

      await fetchConversations(false);
      navigation.navigate('Chat', {
        conversationId: conversation.id,
        title: conversation.subject || 'Tin nhắn hỗ trợ',
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setStarting(false);
    }
  }

  function handleRefresh() {
    setRefreshing(true);
    fetchConversations(false);
  }

  function renderEmpty() {
    if (loading) {
      return <LoadingView message="Đang tải hội thoại..." />;
    }

    if (error) {
      return (
        <ErrorView
          message={error}
          onRetry={() => fetchConversations(true)}
        />
      );
    }

    if (isAdmin) {
      return (
        <EmptyState
          icon="chatbubbles-outline"
          message="Khi sinh viên bắt đầu trò chuyện, hội thoại sẽ xuất hiện tại đây."
          title="Chưa có hội thoại nào"
        />
      );
    }

    return (
      <EmptyState
        actionLabel={starting ? 'Đang mở...' : 'Bắt đầu trò chuyện'}
        icon="chatbubble-ellipses-outline"
        message="Gửi câu hỏi cho đội ngũ quản trị UniShare về tài liệu hoặc yêu cầu tìm tài liệu."
        onAction={handleStart}
        title="Bạn chưa có hội thoại nào"
      />
    );
  }

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.listContent}
        data={conversations}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={renderEmpty}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.eyebrow}>HỖ TRỢ</Text>
            <Text style={styles.title}>Tin nhắn</Text>
            <Text style={styles.subtitle}>
              {isAdmin
                ? 'Trả lời câu hỏi và hỗ trợ sinh viên trực tiếp trên app.'
                : 'Trao đổi trực tiếp với đội ngũ quản trị UniShare.'}
            </Text>

            {error && conversations.length > 0 ? (
              <Text style={styles.inlineError}>{error}</Text>
            ) : null}
          </View>
        }
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={handleRefresh}
            refreshing={refreshing}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => {
          const name = item.student?.name || 'Sinh viên UniShare';
          const unread = Number(item.unread_count) || 0;

          return (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate('Chat', {
                  conversationId: item.id,
                  title: isAdmin ? name : (item.subject || 'Tin nhắn hỗ trợ'),
                })
              }
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {isAdmin ? getInitials(name) : 'U'}
                </Text>
              </View>

              <View style={styles.cardMain}>
                <View style={styles.cardTop}>
                  <Text numberOfLines={1} style={styles.name}>
                    {isAdmin ? name : 'Đội ngũ UniShare'}
                  </Text>
                  <Text style={styles.time}>
                    {formatDateTime(item.last_message_at)}
                  </Text>
                </View>

                <Text numberOfLines={1} style={styles.subject}>
                  {item.subject}
                </Text>

                <Text numberOfLines={1} style={styles.preview}>
                  {item.last_message || 'Chưa có tin nhắn'}
                </Text>
              </View>

              {unread > 0 ? (
                <View style={styles.unread}>
                  <Text style={styles.unreadText}>
                    {unread > 99 ? '99+' : unread}
                  </Text>
                </View>
              ) : (
                <Ionicons
                  color={colors.muted}
                  name="chevron-forward"
                  size={17}
                />
              )}
            </Pressable>
          );
        }}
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
  inlineError: {
    color: colors.danger,
    fontSize: 11,
    marginTop: 8,
  },
  card: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
    padding: 14,
    ...cardShadow,
  },
  pressed: {
    opacity: 0.75,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  avatarText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '900',
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
  },
  cardTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  name: {
    color: colors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
  },
  time: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '600',
  },
  subject: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  preview: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  unread: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    justifyContent: 'center',
    minHeight: 22,
    minWidth: 22,
    paddingHorizontal: 6,
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
});
