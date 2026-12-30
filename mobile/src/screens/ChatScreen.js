import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import * as api from '../api/unishare';
import { useAuth } from '../auth/AuthContext';
import EmptyState from '../components/EmptyState';
import ErrorView from '../components/ErrorView';
import LoadingView from '../components/LoadingView';
import Screen from '../components/Screen';
import { colors, radius } from '../theme';
import { formatChatTime, getInitials } from '../utils/format';

export default function ChatScreen({ route }) {
  const { conversationId } = route.params;
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const listRef = useRef(null);
  const lastIdRef = useRef(0);
  const seenIdsRef = useRef(new Set());

  const scrollToEnd = useCallback((animated = true) => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated });
    });
  }, []);

  const appendMessages = useCallback((incoming) => {
    const fresh = incoming.filter(
      (item) => !seenIdsRef.current.has(String(item.id)),
    );

    if (fresh.length === 0) return false;

    fresh.forEach((item) => seenIdsRef.current.add(String(item.id)));
    setMessages((current) => [...current, ...fresh]);
    lastIdRef.current = fresh.reduce(
      (max, item) => Math.max(max, Number(item.id) || 0),
      lastIdRef.current,
    );

    return true;
  }, []);

  const fetchMessages = useCallback(
    async (initial = false) => {
      try {
        const result = await api.getConversationMessages(
          conversationId,
          initial ? null : lastIdRef.current || null,
        );
        const items = result.data ?? [];

        if (initial) {
          seenIdsRef.current = new Set(items.map((item) => String(item.id)));
          lastIdRef.current = items.reduce(
            (max, item) => Math.max(max, Number(item.id) || 0),
            0,
          );
          setMessages(items);
          if (items.length > 0) scrollToEnd(false);
        } else if (appendMessages(items)) {
          scrollToEnd(true);
        }

        setError(null);
      } catch (requestError) {
        if (initial) {
          setError(requestError.message);
        }
      } finally {
        if (initial) {
          setLoading(false);
        }
      }
    },
    [appendMessages, conversationId, scrollToEnd],
  );

  useFocusEffect(
    useCallback(() => {
      lastIdRef.current = 0;
      seenIdsRef.current = new Set();
      setMessages([]);
      setLoading(true);
      setError(null);
      fetchMessages(true);

      const timer = setInterval(() => fetchMessages(false), 3000);

      return () => clearInterval(timer);
    }, [fetchMessages]),
  );

  async function handleSend() {
    const body = text.trim();
    if (!body || sending) return;

    setSending(true);
    setError(null);

    try {
      const result = await api.sendConversationMessage(conversationId, body);
      const message = result.data;

      appendMessages([message]);
      setText('');
      scrollToEnd();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  function renderMessage({ item }) {
    const mine = Boolean(item.is_mine) || item.sender?.id === user?.id;
    const senderName = item.sender?.name || (mine ? user?.name : 'Quản trị viên');

    return (
      <View style={[styles.messageRow, mine && styles.messageRowMine]}>
        {!mine ? (
          <View style={styles.smallAvatar}>
            <Text style={styles.smallAvatarText}>
              {getInitials(senderName)}
            </Text>
          </View>
        ) : null}

        <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
          {!mine ? (
            <Text style={styles.senderName}>{senderName}</Text>
          ) : null}

          <Text style={[styles.messageBody, mine && styles.messageBodyMine]}>
            {item.body}
          </Text>

          <Text style={[styles.messageTime, mine && styles.messageTimeMine]}>
            {formatChatTime(item.created_at)}
          </Text>
        </View>
      </View>
    );
  }

  function renderEmpty() {
    if (loading) {
      return <LoadingView message="Đang tải tin nhắn..." />;
    }

    if (error) {
      return (
        <ErrorView
          message={error}
          onRetry={() => {
            setLoading(true);
            fetchMessages(true);
          }}
        />
      );
    }

    return (
      <EmptyState
        icon="chatbubble-ellipses-outline"
        message="Hãy gửi lời chào hoặc câu hỏi đầu tiên để bắt đầu trao đổi."
        title="Chưa có tin nhắn nào"
      />
    );
  }

  const canSend = text.trim().length > 0 && !sending;

  return (
    <Screen edges={['left', 'right']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 92 : 0}
        style={styles.flex}
      >
        <FlatList
          contentContainerStyle={styles.listContent}
          data={messages}
          keyExtractor={(item) => String(item.id)}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={renderEmpty}
          onContentSizeChange={() => {
            if (messages.length > 0) scrollToEnd(false);
          }}
          ref={listRef}
          renderItem={renderMessage}
          showsVerticalScrollIndicator={false}
        />

        {error && messages.length > 0 ? (
          <Text style={styles.inlineError}>{error}</Text>
        ) : null}

        <View style={styles.composer}>
          <TextInput
            maxLength={2000}
            multiline
            onChangeText={setText}
            placeholder="Nhập tin nhắn..."
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={text}
          />

          <Pressable
            accessibilityRole="button"
            disabled={!canSend}
            onPress={handleSend}
            style={({ pressed }) => [
              styles.sendButton,
              !canSend && styles.sendButtonDisabled,
              pressed && canSend && styles.sendButtonPressed,
            ]}
          >
            {sending ? (
              <Ionicons color="#FFFFFF" name="hourglass-outline" size={20} />
            ) : (
              <Ionicons color="#FFFFFF" name="send" size={19} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  messageRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  messageRowMine: {
    justifyContent: 'flex-end',
  },
  smallAvatar: {
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  smallAvatarText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  bubble: {
    borderRadius: radius.lg,
    maxWidth: '80%',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  bubbleTheirs: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderBottomLeftRadius: 4,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  senderName: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 3,
  },
  messageBody: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  messageBodyMine: {
    color: '#FFFFFF',
  },
  messageTime: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 4,
    textAlign: 'right',
  },
  messageTimeMine: {
    color: 'rgba(255,255,255,0.72)',
  },
  inlineError: {
    color: colors.danger,
    fontSize: 12,
    paddingHorizontal: 18,
    paddingVertical: 4,
  },
  composer: {
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 8,
    padding: 10,
  },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    color: colors.text,
    flex: 1,
    fontSize: 14,
    maxHeight: 110,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sendButton: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  sendButtonDisabled: {
    backgroundColor: colors.border,
  },
  sendButtonPressed: {
    opacity: 0.8,
  },
});
