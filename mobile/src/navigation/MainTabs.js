import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useAuth } from '../auth/AuthContext';
import AdminDashboardScreen from '../screens/AdminDashboardScreen';
import AdminDocumentsScreen from '../screens/AdminDocumentsScreen';
import AdminRequestsScreen from '../screens/AdminRequestsScreen';
import HomeScreen from '../screens/HomeScreen';
import LibraryScreen from '../screens/LibraryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import RequestsScreen from '../screens/RequestsScreen';
import UploadScreen from '../screens/UploadScreen';
import { colors } from '../theme';
import MessagesStack from './MessagesStack';

const Tab = createBottomTabNavigator();

const tabIcons = {
  Home: ['home', 'home-outline'],
  Library: ['library', 'library-outline'],
  Upload: ['cloud-upload', 'cloud-upload-outline'],
  Requests: ['list', 'list-outline'],
  Messages: ['chatbubbles', 'chatbubbles-outline'],
  Profile: ['person', 'person-outline'],
  AdminHome: ['grid', 'grid-outline'],
  AdminDocuments: ['checkmark-done', 'checkmark-done-outline'],
  AdminRequests: ['shield-checkmark', 'shield-checkmark-outline'],
};

const tabLabels = {
  Home: 'Trang chủ',
  Library: 'Thư viện',
  Upload: 'Đăng',
  Requests: 'Yêu cầu',
  Messages: 'Tin nhắn',
  Profile: 'Cá nhân',
  AdminHome: 'Tổng quan',
  AdminDocuments: 'Tài liệu',
  AdminRequests: 'Yêu cầu',
};

export default function MainTabs() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <Tab.Navigator
      initialRouteName={isAdmin ? 'AdminHome' : 'Home'}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarHideOnKeyboard: true,
        tabBarIcon: ({ color, focused, size }) => (
          <Ionicons
            color={color}
            name={tabIcons[route.name][focused ? 0 : 1]}
            size={size}
          />
        ),
        tabBarInactiveTintColor: colors.muted,
        tabBarLabel: tabLabels[route.name],
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingTop: 5,
        },
      })}
    >
      {isAdmin ? (
        <>
          <Tab.Screen component={AdminDashboardScreen} name="AdminHome" />
          <Tab.Screen component={AdminDocumentsScreen} name="AdminDocuments" />
          <Tab.Screen component={AdminRequestsScreen} name="AdminRequests" />
          <Tab.Screen component={MessagesStack} name="Messages" />
          <Tab.Screen component={ProfileScreen} name="Profile" />
        </>
      ) : (
        <>
          <Tab.Screen component={HomeScreen} name="Home" />
          <Tab.Screen component={LibraryScreen} name="Library" />
          <Tab.Screen component={UploadScreen} name="Upload" />
          <Tab.Screen component={RequestsScreen} name="Requests" />
          <Tab.Screen component={MessagesStack} name="Messages" />
          <Tab.Screen component={ProfileScreen} name="Profile" />
        </>
      )}
    </Tab.Navigator>
  );
}
