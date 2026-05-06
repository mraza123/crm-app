import { apiRequest } from "@/utils/api";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import JobDetailScreen from "./screens/JobDetailScreen";
import StartDayScreen from "./StartDayScreen";

export default function HomeScreen() {
  const [driverStatus, setDriverStatus] = useState<string | null>(null);
  const [jobData, setJobData] = useState<any>(null);
  const [loading, setLoading] = useState(true); // only for initial load

  useFocusEffect(
    useCallback(() => {
      checkStatus();
    }, []),
  );

  const checkStatus = async () => {
    try {
      // Only show full-screen loader on first load
      if (driverStatus === null) setLoading(true);
      const response = await apiRequest("GET", "/driver/me");
      setDriverStatus(response.status);
      setJobData(response.active_job || null);
    } catch (error) {
      console.error("Error fetching driver status:", error);
      setDriverStatus("OFFLINE");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#1E3A5F" />
      </View>
    );
  }

  if (driverStatus === "OFFLINE" || driverStatus === "LOADED_OVERNIGHT") {
    return <StartDayScreen onDayStarted={checkStatus} />;
  }

  return (
    <JobDetailScreen
      jobDataFromHome={jobData}
      driverStatus={driverStatus}
      onRefresh={checkStatus}
    />
  );
}
