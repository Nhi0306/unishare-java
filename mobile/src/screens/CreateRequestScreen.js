import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import * as api from '../api/unishare';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import CategoryChips from '../components/CategoryChips';
import Screen from '../components/Screen';
import { cardShadow, colors, radius } from '../theme';

export default function CreateRequestScreen({ navigation }) {
  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const loadCategories = useCallback(async () => {
    try {
      const result = await api.getCategories();
      setCategories(result.data ?? []);
    } catch {
      // The request can still be submitted without a category.
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, [loadCategories]),
  );

  async function handleSubmit() {
    if (!title.trim()) {
      setError('Vui lòng nhập tiêu đề yêu cầu.');
      return;
    }

    if (!description.trim()) {
      setError('Vui lòng mô tả tài liệu bạn đang tìm.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const result = await api.createRequest({
        title: title.trim(),
        description: description.trim(),
        categoryId,
      });

      Alert.alert('Đã gửi yêu cầu', result.message, [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen edges={['left', 'right']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>YÊU CẦU TÀI LIỆU</Text>
          <Text style={styles.title}>Bạn đang tìm tài liệu gì?</Text>
          <Text style={styles.subtitle}>
            Mô tả càng rõ, cộng đồng càng dễ giúp bạn tìm đúng tài liệu.
          </Text>

          <View style={styles.infoBanner}>
            <Ionicons color={colors.primary} name="information-circle-outline" size={18} />
            <Text style={styles.infoText}>
              Yêu cầu sẽ được Admin duyệt trước khi hiển thị với cộng đồng.
            </Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons color={colors.danger} name="alert-circle-outline" size={18} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <AppInput
              label="Tiêu đề *"
              maxLength={255}
              onChangeText={setTitle}
              placeholder="Ví dụ: Cần đề thi cuối kỳ Giải tích 2"
              value={title}
            />

            <AppInput
              label="Mô tả chi tiết *"
              maxLength={3000}
              multiline
              onChangeText={setDescription}
              placeholder="Môn học, học kỳ, loại tài liệu, nội dung cần tìm..."
              value={description}
            />

            <Text style={styles.fieldLabel}>Danh mục</Text>
            <CategoryChips
              allLabel="Chưa chọn"
              categories={categories}
              onSelect={setCategoryId}
              selectedId={categoryId}
            />
          </View>

          <AppButton
            icon="send-outline"
            loading={submitting}
            onPress={handleSubmit}
            style={styles.submit}
            title="Gửi yêu cầu"
          />

          <Text style={styles.note}>
            Vui lòng không đăng thông tin cá nhân nhạy cảm hoặc nội dung vi phạm
            quy định của UniShare.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingBottom: 36,
    paddingHorizontal: 20,
    paddingTop: 16,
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
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  infoBanner: {
    alignItems: 'flex-start',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    padding: 12,
  },
  infoText: {
    color: colors.primaryDark,
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
  },
  errorBox: {
    alignItems: 'flex-start',
    backgroundColor: colors.dangerLight,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    padding: 11,
  },
  errorText: {
    color: colors.danger,
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: 16,
    padding: 16,
    ...cardShadow,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 2,
  },
  submit: {
    marginTop: 18,
  },
  note: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 14,
    textAlign: 'center',
  },
});
