import { createNativeStackNavigator } from '@react-navigation/native-stack';

import ChatScreen from '../screens/ChatScreen';
import MessagesScreen from '../screens/MessagesScreen';
import { colors } from '../theme';

const Stack = createNativeStackNavigator();

export default function MessagesStack() {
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
        component={MessagesScreen}
        name="ConversationList"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        component={ChatScreen}
        name="Chat"
        options={({ route }) => ({
          title: route.params?.title || 'Tin nhắn hỗ trợ',
        })}
      />
    </Stack.Navigator>
  );
}
