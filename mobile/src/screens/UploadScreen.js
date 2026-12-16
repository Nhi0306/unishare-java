import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
import { formatFileSize } from '../utils/format';

const MAX_FILE_SIZE = 20 * 1024 * 1024;

export default function UploadScreen({ navigation }) {
  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const loadCategories = useCallback(async () => {
    try {
      const result = await api.getCategories();
      setCategories(result.data ?? []);
    } catch {
      // The upload form can still be submitted without a category.
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, [loadCategories]),
  );

  async function pickFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false,
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        ],
      });

      if (result.canceled) return;

      const asset = result.assets?.[0];

      if (!asset) return;

      if (asset.size && asset.size > MAX_FILE_SIZE) {
        Alert.alert('File quá lớn', 'Vui lòng chọn file có dung lượng tối đa 20MB.');
        return;
      }

      setFile(asset);
      setError(null);
    } catch (pickerError) {
      Alert.alert('Không thể chọn file', pickerError.message);
    }
  }

  function resetForm() {
    setTitle('');
    setDescription('');
    setCategoryId(null);
    setFile(null);
    setError(null);
  }

  async function handleSubmit() {
    if (!title.trim()) {
      setError('Vui lòng nhập tên tài liệu.');
      return;
    }

    if (!file) {
      setError('Vui lòng chọn file tài liệu cần đăng.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const result = await api.uploadDocument({
        title: title.trim(),
        description: description.trim(),
        categoryId,
        file,
      });

      resetForm();
      Alert.alert('Đăng tài liệu thành công', result.message);
      navigation.navigate('MyDocuments');
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>ĐĂNG TÀI LIỆU</Text>
          <Text style={styles.title}>Chia sẻ tài liệu</Text>
          <Text style={styles.subtitle}>
            Gửi tài liệu học tập của bạn đến cộng đồng UniShare.
          </Text>

          <View style={styles.reviewBanner}>
            <Ionicons color={colors.primary} name="shield-checkmark-outline" size={18} />
            <Text style={styles.reviewText}>
              Tài liệu sẽ được Admin kiểm duyệt trước khi hiển thị trong thư viện.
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
              label="Tên tài liệu *"
              maxLength={255}
              onChangeText={setTitle}
              placeholder="Ví dụ: Đề cương Cơ sở dữ liệu"
              value={title}
            />

            <AppInput
              label="Mô tả"
              maxLength={2000}
              multiline
              onChangeText={setDescription}
              placeholder="Mô tả ngắn về nội dung tài liệu..."
              value={description}
            />

            <Text style={styles.fieldLabel}>Danh mục</Text>
            <CategoryChips
              allLabel="Chưa chọn"
              categories={categories}
              onSelect={setCategoryId}
              selectedId={categoryId}
            />

            <Text style={[styles.fieldLabel, styles.fileLabel]}>File tài liệu *</Text>

            {file ? (
              <View style={styles.fileCard}>
                <View style={styles.fileIcon}>
                  <Ionicons color={colors.primary} name="document-text-outline" size={22} />
                </View>

                <View style={styles.fileInfo}>
                  <Text numberOfLines={1} style={styles.fileName}>
                    {file.name}
                  </Text>
                  <Text style={styles.fileMeta}>
                    {formatFileSize(file.size)} · Sẵn sàng tải lên
                  </Text>
                </View>

                <Pressable hitSlop={8} onPress={() => setFile(null)}>
                  <Ionicons color={colors.danger} name="close-circle" size={22} />
                </Pressable>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={pickFile}
                style={({ pressed }) => [styles.picker, pressed && styles.pressed]}
              >
                <View style={styles.pickerIcon}>
                  <Ionicons color={colors.primary} name="cloud-upload-outline" size={28} />
                </View>
                <Text style={styles.pickerTitle}>Chọn file từ thiết bị</Text>
                <Text style={styles.pickerHint}>
                  PDF, DOC, DOCX, PPT, PPTX · tối đa 20MB
                </Text>
              </Pressable>
            )}

            {file ? (
              <Pressable hitSlop={8} onPress={pickFile} style={styles.changeFile}>
                <Ionicons color={colors.primary} name="swap-horizontal-outline" size={15} />
                <Text style={styles.changeFileText}>Chọn file khác</Text>
              </Pressable>
            ) : null}
          </View>

          <AppButton
            icon="send-outline"
            loading={submitting}
            onPress={handleSubmit}
            style={styles.submit}
            title="Gửi tài liệu"
          />

          <Text style={styles.note}>
            Bằng việc đăng tài liệu, bạn xác nhận nội dung không vi phạm bản quyền
            và tuân thủ quy định của UniShare.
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
    paddingBottom: 120,
    paddingHorizontal: 20,
    paddingTop: 8,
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
  reviewBanner: {
    alignItems: 'flex-start',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    padding: 12,
  },
  reviewText: {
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
  fileLabel: {
    marginTop: 18,
  },
  fileCard: {
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  fileIcon: {
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  fileMeta: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 3,
  },
  picker: {
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderColor: colors.border,
    borderRadius: radius.md,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    paddingHorizontal: 18,
    paddingVertical: 26,
  },
  pressed: {
    opacity: 0.75,
  },
  pickerIcon: {
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    height: 54,
    justifyContent: 'center',
    marginBottom: 10,
    width: 54,
  },
  pickerTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  pickerHint: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 4,
  },
  changeFile: {
    alignItems: 'center',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 5,
    marginTop: 12,
  },
  changeFileText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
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
