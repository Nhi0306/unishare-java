import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import * as api from '../api/unishare';
import CategoryChips from '../components/CategoryChips';
import DocumentCard from '../components/DocumentCard';
import EmptyState from '../components/EmptyState';
import ErrorView from '../components/ErrorView';
import LoadingView from '../components/LoadingView';
import Screen from '../components/Screen';
import { colors, radius } from '../theme';

export default function LibraryScreen({ navigation }) {
  const [documents, setDocuments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  const loadCategories = useCallback(async () => {
    try {
      const result = await api.getCategories();
      setCategories(result.data ?? []);
    } catch {
      // Categories are optional for browsing; the document list still works.
    }
  }, []);

  const fetchDocuments = useCallback(
    async (targetPage = 1, mode = 'replace') => {
      if (mode === 'replace') {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      setError(null);

      try {
        const result = await api.getDocuments({
          search: debouncedSearch,
          categoryId,
          page: targetPage,
        });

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
    },
    [categoryId, debouncedSearch],
  );

  useFocusEffect(
    useCallback(() => {
      loadCategories();
      fetchDocuments(1, 'replace');
    }, [fetchDocuments, loadCategories]),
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

  function renderHeader() {
    return (
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.titleBlock}>
            <Text style={styles.eyebrow}>THƯ VIỆN</Text>
            <Text style={styles.title}>Tài liệu học tập</Text>
          </View>

          <View style={styles.countPill}>
            <Text style={styles.countText}>{total} tài liệu</Text>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons color={colors.muted} name="search-outline" size={18} />
          <TextInput
            onChangeText={setSearch}
            placeholder="Tìm tài liệu theo tên..."
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            style={styles.searchInput}
            value={search}
          />

          {search ? (
            <Pressable hitSlop={8} onPress={() => setSearch('')}>
              <Ionicons color={colors.muted} name="close-circle" size={18} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.chipsWrap}>
          <CategoryChips
            categories={categories}
            onSelect={setCategoryId}
            selectedId={categoryId}
          />
        </View>

        <Text style={styles.resultText}>
          {debouncedSearch
            ? `Kết quả cho "${debouncedSearch}"`
            : 'Tất cả tài liệu đã được duyệt'}
        </Text>

        {error && documents.length > 0 ? (
          <Text style={styles.inlineError}>{error}</Text>
        ) : null}
      </View>
    );
  }

  function renderEmpty() {
    if (loading) {
      return <LoadingView message="Đang tải thư viện..." />;
    }

    if (error) {
      return (
        <ErrorView message={error} onRetry={() => fetchDocuments(1, 'replace')} />
      );
    }

    return (
      <EmptyState
        actionLabel="Đăng tài liệu"
        icon="search-outline"
        message={
          search
            ? 'Thử từ khóa khác hoặc bỏ bộ lọc danh mục.'
            : 'Hãy là người đầu tiên chia sẻ tài liệu cho cộng đồng.'
        }
        onAction={() => navigation.navigate('Upload')}
        title={search ? 'Không tìm thấy tài liệu' : 'Chưa có tài liệu'}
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
            <ActivityIndicator
              color={colors.primary}
              style={styles.footerLoader}
            />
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
          <DocumentCard
            document={item}
            downloading={downloadingId === item.id}
            onDownload={() => handleDownload(item)}
            onPress={() => navigation.navigate('DocumentDetail', { document: item })}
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
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: -0.7,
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
  searchWrap: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    minHeight: 48,
    paddingHorizontal: 13,
  },
  searchInput: {
    color: colors.text,
    flex: 1,
    fontSize: 14,
    paddingVertical: 10,
  },
  chipsWrap: {
    marginTop: 12,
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
