import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import * as api from '../api/unishare';
import DocumentCard from '../components/DocumentCard';
import EmptyState from '../components/EmptyState';
import ErrorView from '../components/ErrorView';
import LoadingView from '../components/LoadingView';
import Screen from '../components/Screen';
import { colors, radius } from '../theme';

export default function MyDocumentsScreen({ navigation }) {
  const [documents, setDocuments] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const fetchDocuments = useCallback(async (targetPage = 1, mode = 'replace') => {
    if (mode === 'replace') {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }

    setError(null);

    try {
      const result = await api.getMyDocuments(targetPage);
      const items = result.data ?? [];

      if (mode === 'append') {
        setDocuments((current) => [...current, ...items]);
      } else {
        setDocuments(items);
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
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchDocuments(1, 'replace');
    }, [fetchDocuments]),
  );

  function handleRefresh() {
    setRefreshing(true);
    fetchDocuments(1, 'replace');
  }

  function handleLoadMore() {
    if (loading || loadingMore || page >= lastPage) return;
    fetchDocuments(page + 1, 'append');
  }

  async function handleDownload(document) {
    setDownloadingId(document.id);

    try {
      await api.downloadDocument(document);
    } catch (downloadError) {
      Alert.alert('Không thể tải tài liệu', downloadError.message);
    } finally {
      setDownloadingId(null);
    }
  }

  function renderEmpty() {
    if (loading) {
      return <LoadingView message="Đang tải tài liệu của bạn..." />;
    }

    if (error) {
      return <ErrorView message={error} onRetry={() => fetchDocuments(1, 'replace')} />;
    }

    return (
      <EmptyState
        actionLabel="Đăng tài liệu đầu tiên"
        icon="cloud-upload-outline"
        message="Tài liệu bạn đăng sẽ được Admin duyệt trước khi hiển thị trong thư viện."
        onAction={() => navigation.navigate('Upload')}
        title="Bạn chưa đăng tài liệu nào"
      />
    );
  }

  return (
    <Screen edges={['left', 'right']}>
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
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.titleBlock}>
                <Text style={styles.eyebrow}>TÀI LIỆU CỦA TÔI</Text>
                <Text style={styles.title}>Tài liệu đã đăng</Text>
              </View>

              <View style={styles.countPill}>
                <Text style={styles.countText}>{total} tài liệu</Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('Upload')}
              style={({ pressed }) => [styles.uploadButton, pressed && styles.pressed]}
            >
              <Ionicons color={colors.primary} name="cloud-upload-outline" size={17} />
              <Text style={styles.uploadText}>Đăng tài liệu mới</Text>
            </Pressable>

            {error && documents.length > 0 ? (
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
          <DocumentCard
            document={item}
            downloading={downloadingId === item.id}
            onDownload={
              item.download_url ? () => handleDownload(item) : undefined
            }
            onPress={
              item.status === 'approved'
                ? () => navigation.navigate('DocumentDetail', { document: item })
                : undefined
            }
          />
        )}
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: 36,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  header: {
    marginBottom: 14,
  },
  titleRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  titleBlock: {
    flex: 1,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  title: {
    color: colors.text,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -0.6,
    marginTop: 3,
  },
  countPill: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  countText: {
    color: colors.primaryDark,
    fontSize: 10,
    fontWeight: '800',
  },
  uploadButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 6,
    marginTop: 14,
    minHeight: 38,
    paddingHorizontal: 14,
  },
  uploadText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.75,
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
