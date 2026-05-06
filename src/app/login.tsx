import { apiRequest } from "@/utils/api";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secureText, setSecureText] = useState(true);
  const [loading, setLoading] = useState(false);
  const isValidEmail = (email: string) => {
    return /\S+@\S+\.\S+/.test(email);
  };

  const isFormValid =
    email.trim() !== "" && password.trim() !== "" && isValidEmail(email);

  const handleLogin = async () => {
    try {
      setLoading(true);

      // 1. Call Login API
      const response = await apiRequest("POST", "/users/login", {
        email,
        password,
      });

      /* Assuming response is: 
      { access_token: "xyz...", user: {...} }
    */

      // 2. Save the auth object as a string (matching your apiRequest logic)
      await SecureStore.setItemAsync(
        "auth_role",
        JSON.stringify({
          access_token: response.access_token,
          // you can add other data like role here
        }),
      );

      // 3. Redirect to the Home Screen (the Tabs layout)
      router.replace("/(tabs)");
    } catch (error: any) {
      Alert.alert("Login Failed", "You have entered wrong email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <View style={styles.inner}>
        {/* Logo or Icon Area */}
        <View style={styles.logoContainer}>
          <View style={styles.iconCircle}>
            <Ionicons name="car-sport" size={60} color="#fff" />
          </View>
          <Text style={styles.welcomeText}>Driver Portal</Text>
          <Text style={styles.subText}>Sign in to start your shift</Text>
        </View>

        {/* Input Fields */}
        <View style={styles.inputArea}>
          <View style={styles.inputContainer}>
            <Ionicons
              name="mail-outline"
              size={20}
              color="#666"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder="Email Address"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color="#666"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={secureText}
            />
            <TouchableOpacity onPress={() => setSecureText(!secureText)}>
              <Ionicons
                name={secureText ? "eye-off-outline" : "eye-outline"}
                size={20}
                color="#666"
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Login Button */}
        <TouchableOpacity
          style={[
            styles.loginBtn,
            (loading || !isFormValid) && { opacity: 0.5 },
          ]}
          onPress={handleLogin}
          disabled={loading || !isFormValid}
        >
          <Text style={styles.loginBtnText}>
            {loading ? "Authenticating..." : "Login"}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  inner: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#1E3A5F",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1E3A5F",
  },
  subText: {
    fontSize: 16,
    color: "#666",
    marginTop: 4,
  },
  inputArea: {
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F7FA",
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    height: 56,
    borderWidth: 1,
    borderColor: "#E1E8F0",
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#333",
  },
  loginBtn: {
    backgroundColor: "#1E3A5F",
    height: 56,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  loginBtnText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  forgotBtn: {
    marginTop: 20,
    alignItems: "center",
  },
  forgotText: {
    color: "#1E3A5F",
    fontSize: 14,
    fontWeight: "600",
  },
});
