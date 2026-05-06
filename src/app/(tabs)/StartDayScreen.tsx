import AppHeader from "@/components/AppHeader";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { apiRequest } from "@/utils/api";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface StartDayScreenProps {
  onDayStarted?: () => void;
}

export default function StartDayScreen({ onDayStarted }: StartDayScreenProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [driverStatus, setDriverStatus] = useState<string>("Loading...");

  const fetchStatus = useCallback(async () => {
    try {
      const response = await apiRequest("GET", "/driver/me");
      setDriverStatus(response.driver_status || response.status || "OFFLINE");
    } catch (error) {
      console.error("Failed to fetch driver status:", error);
      setDriverStatus("UNKNOWN");
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchStatus();
    setRefreshing(false);
  }, [fetchStatus]);

  const handleStartDay = async () => {
    setLoading(true);
    try {
      await apiRequest("POST", "/driver/start-day", {});
      if (onDayStarted) {
        onDayStarted();
      } else {
        router.replace("/(tabs)");
      }
    } catch (error: any) {
      console.error("Start Day Error:", error);
      Alert.alert(
        "Error",
        "Failed to start your day. Please check your connection.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <AppHeader title="Good Morning, Harry" status={driverStatus} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#1E3A5F"
              colors={["#1E3A5F"]}
            />
          }
        >
          <View style={styles.buttonContainer}>
            <Pressable
              style={[styles.startDayBtn, loading && styles.disabledButton]}
              disabled={loading}
              onPress={handleStartDay}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <ThemedText style={styles.buttonText}>Start Day</ThemedText>
              )}
            </Pressable>
          </View>

          <View style={styles.content}>
            <ThemedText style={styles.infoText}>
              Your current profile status is recorded as{" "}
              <ThemedText style={{ fontWeight: "700", color: "black" }}>
                {driverStatus}
              </ThemedText>
              . Tap above to begin your active shift.
            </ThemedText>
          </View>

          <ThemedText style={styles.location}>Your location: EN8</ThemedText>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F2F2F2" },
  safeArea: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  buttonContainer: { paddingHorizontal: 20, paddingTop: 24 },
  startDayBtn: {
    backgroundColor: "#3DDC84",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  disabledButton: { opacity: 0.6 },
  content: { flex: 1, padding: 40, justifyContent: "center" },
  infoText: {
    textAlign: "center",
    color: "#718096",
    fontSize: 15,
    lineHeight: 22,
  },
  location: {
    textAlign: "center",
    marginBottom: 20,
    fontSize: 12,
    color: "#A0AEC0",
  },
});
