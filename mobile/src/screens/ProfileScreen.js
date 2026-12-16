import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { API_BASE_URL } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import AppButton from '../components/AppButton';
import Logo from '../components/Logo';
import Screen from '../components/Screen';
import { cardShadow, colors, radius } from '../theme';
import { getInitials, roleLabel } from '../utils/format';

function MenuRow({ icon, label, description, onPress, color = colors.primary, background = colors.primaryLight }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
    >
      <View style={[styles.menuIcon, { backgroundColor: background }]}>
        <Ionicons color={color} name={icon} size={18} />
      </View>

      <View style={styles.menuText}>
        <Text style={styles.menuLabel}>{label}</Text>
        {description ? <Text style={styles.menuDescription}>{description}</Text> : null}
      </View>

      <Ionicons color={colors.muted} name="chevron-forward" size={17} />
    </Pressable>
  );
}

export default function ProfileScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const isAdmin = user?.role === 'admin';

  function handleLogout() {
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất khỏi UniShare?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: signOut,
      },
    ]);
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topbar}>
          <Logo size={34} />
          <Text style={styles.topbarLabel}>Cá nhân</Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.name}>{user?.name}</Text>
            <Text style={styles.email}>{user?.email}</Text>

            <View style={styles.rolePill}>
              <Ionicons
                color={colors.primaryDark}
                name={user?.role === 'admin' ? 'shield-outline' : 'school-outline'}
                size={12}
              />
              <Text style={styles.roleText}>{roleLabel(user?.role)}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionLabel}>{isAdmin ? 'QUẢN TRỊ' : 'TÀI KHOẢN'}</Text>

        <View style={styles.menuCard}>
          {isAdmin ? (
            <>
              <MenuRow
                background={colors.warningLight}
                color={colors.warning}
                description="Kiểm duyệt tài liệu sinh viên ngay trên app"
                icon="checkmark-done-outline"
                label="Duyệt tài liệu"
                onPress={() => navigation.navigate('AdminDocuments')}
              />

              <View style={styles.divider} />

              <MenuRow
                background={colors.purpleLight}
                color={colors.purple}
                description="Phê duyệt hoặc từ chối yêu cầu tìm tài liệu"
                icon="shield-checkmark-outline"
                label="Duyệt yêu cầu"
                onPress={() => navigation.navigate('AdminRequests')}
              />

              <View style={styles.divider} />

              <MenuRow
                description="Xem thống kê và các bản ghi đang chờ xử lý"
                icon="grid-outline"
                label="Tổng quan quản trị"
                onPress={() => navigation.navigate('AdminHome')}
              />
            </>
          ) : (
            <>
              <MenuRow
                description="Xem trạng thái duyệt và tải lại tài liệu"
                icon="folder-open-outline"
                label="Tài liệu của tôi"
                onPress={() => navigation.navigate('MyDocuments')}
              />

              <View style={styles.divider} />

              <MenuRow
                background={colors.purpleLight}
                color={colors.purple}
                description="Theo dõi các yêu cầu bạn đã gửi"
                icon="chatbubbles-outline"
                label="Yêu cầu của tôi"
                onPress={() => navigation.navigate('Requests', { initialTab: 'mine' })}
              />

              <View style={styles.divider} />

              <MenuRow
                background={colors.successLight}
                color={colors.success}
                description="Gửi yêu cầu tìm tài liệu mới"
                icon="add-circle-outline"
                label="Tạo yêu cầu"
                onPress={() => navigation.navigate('CreateRequest')}
              />

              <View style={styles.divider} />

              <MenuRow
                background={colors.warningLight}
                color={colors.warning}
                description="Khám phá kho tài liệu đã được duyệt"
                icon="library-outline"
                label="Thư viện tài liệu"
                onPress={() => navigation.navigate('Library')}
              />
            </>
          )}
        </View>

        <Text style={styles.sectionLabel}>KẾT NỐI</Text>

        <View style={styles.serverCard}>
          <View style={styles.serverHeader}>
            <View style={styles.serverIcon}>
              <Ionicons color={colors.primary} name="server-outline" size={18} />
            </View>
            <Text style={styles.serverTitle}>Máy chủ API</Text>
          </View>

          <Text selectable style={styles.serverUrl}>
            {API_BASE_URL}
          </Text>

          <Text style={styles.serverHint}>
            Địa chỉ được lấy tự động từ Metro khi chạy development. Nếu backend
            nằm ở máy khác, đặt biến EXPO_PUBLIC_API_URL trong file .env của app.
          </Text>
        </View>

        <View style={styles.aboutCard}>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Phiên bản</Text>
            <Text style={styles.aboutValue}>
              {Constants.expoConfig?.version ?? '1.0.0'}
            </Text>
          </View>

          <View style={styles.aboutDivider} />

          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Quản trị</Text>
            <Text style={styles.aboutValue}>
              {isAdmin ? 'Duyệt ngay trên app' : 'Admin duyệt trên web & app'}
            </Text>
          </View>
        </View>

        <AppButton
          icon="log-out-outline"
          onPress={handleLogout}
          style={styles.logout}
          title="Đăng xuất"
          variant="danger"
        />

        <Text style={styles.footer}>UniShare Mobile · Học tập và chia sẻ</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 120,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  topbar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  topbarLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  profileCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    padding: 18,
    ...cardShadow,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    height: 66,
    justifyContent: 'center',
    width: 66,
  },
  avatarText: {
    color: colors.primaryDark,
    fontSize: 21,
    fontWeight: '900',
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  email: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 3,
  },
  rolePill: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 4,
    marginTop: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  roleText: {
    color: colors.primaryDark,
    fontSize: 10,
    fontWeight: '800',
  },
  sectionLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 9,
    marginTop: 24,
  },
  menuCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...cardShadow,
  },
  menuRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 11,
    padding: 13,
  },
  pressed: {
    opacity: 0.7,
  },
  menuIcon: {
    alignItems: 'center',
    borderRadius: radius.md,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  menuText: {
    flex: 1,
  },
  menuLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  menuDescription: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 2,
  },
  divider: {
    backgroundColor: '#F1F5F9',
    height: 1,
    marginLeft: 62,
  },
  serverCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 15,
    ...cardShadow,
  },
  serverHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  serverIcon: {
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  serverTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  serverUrl: {
    color: colors.primaryDark,
    fontFamily: 'monospace',
    fontSize: 11,
    marginTop: 10,
  },
  serverHint: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 7,
  },
  aboutCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: 12,
    paddingHorizontal: 15,
    ...cardShadow,
  },
  aboutRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 13,
  },
  aboutLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  aboutValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  aboutDivider: {
    backgroundColor: '#F1F5F9',
    height: 1,
  },
  logout: {
    marginTop: 20,
  },
  footer: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 18,
    textAlign: 'center',
  },
});
