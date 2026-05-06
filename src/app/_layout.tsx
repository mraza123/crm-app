// app/_layout.tsx
import * as Notifications from "expo-notifications";
import { Stack } from "expo-router";
import { NotificationProvider } from "../../context/NotificationContext";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function RootLayout() {
  return (
    <NotificationProvider>
      <Stack screenOptions={{ headerShown: false }}>
        {/* 1. The Entry Point (This handles the login check) */}
        <Stack.Screen name="index" />

        {/* 2. The Main App */}
        {/* <Stack.Screen name="(tabs)" /> */}

        {/* 3. Other Screens */}
        <Stack.Screen name="login" />
      </Stack>
    </NotificationProvider>
  );
}
