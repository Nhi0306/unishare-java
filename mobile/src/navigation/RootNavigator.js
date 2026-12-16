import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../auth/AuthContext';
import Logo from '../components/Logo';
import CreateRequestScreen from '../screens/CreateRequestScreen';
import DocumentDetailScreen from '../screens/DocumentDetailScreen';
import MyDocumentsScreen from '../screens/MyDocumentsScreen';
import { colors } from '../theme';
import AuthNavigator from './AuthNavigator';
import MainTabs from './MainTabs';

const Stack = createNativeStackNavigator();

function SplashScreen() {
  return (
    <View style={styles.splash}>
      <Logo size={54} />
      <ActivityIndicator color={colors.primary} size="large" style={styles.spinner} />
      <Text style={styles.splashText}>Đang khôi phục phiên đăng nhập...</Text>
    </View>
  );
}

export default function RootNavigator() {
  const { token, loading } = useAuth();

  if (loading) {
    return <SplashScreen />;
  }

  if (!token) {
    return <AuthNavigator />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerTitleStyle: { fontSize: 16, fontWeight: '800' },
      }}
    >
      <Stack.Screen
        component={MainTabs}
        name="Tabs"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        component={DocumentDetailScreen}
        name="DocumentDetail"
        options={{ title: 'Chi tiết tài liệu' }}
      />
      <Stack.Screen
        component={MyDocumentsScreen}
        name="MyDocuments"
        options={{ title: 'Tài liệu của tôi' }}
      />
      <Stack.Screen
        component={CreateRequestScreen}
        name="CreateRequest"
        options={{ presentation: 'modal', title: 'Tạo yêu cầu' }}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  splash: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: 'center',
  },
  spinner: {
    marginTop: 22,
  },
  splashText: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 12,
  },
});
