import React, { useState } from "react";
import { Text, View } from "react-native";
import { useNotification } from "../../context/NotificationContext";
import HomeScreen from "./(tabs)";
import LoginScreen from "./login";

export default function RootIndex() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const { notification, expoPushToken, devicePushToken, error } =
    useNotification();

  if (error) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 20,
        }}
      >
        <Text style={{ fontSize: 16, color: "#FF3B30" }}>
          Error: {error.message}
        </Text>
      </View>
    );
  }

  console.log(JSON.stringify(notification, null, 2));

  // 3. Conditional Rendering based on real storage data
  return isLoggedIn ? <HomeScreen /> : <LoginScreen />;
}
