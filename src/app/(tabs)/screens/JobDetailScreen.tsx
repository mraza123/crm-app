import AppHeader from "@/components/AppHeader";
import { DispatchJob } from "@/types/job";
import { apiRequest } from "@/utils/api";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

interface JobDetailProps {
  jobDataFromHome?: DispatchJob;
  driverStatus: string | null;
  onRefresh: () => Promise<void>;
}

interface JobDetail {
  id?: string;
  job_id?: string;
  dispatch_job?: { id: string; status: string };
  job_status?: string;
  status?: string;
  registration: string;
  firstName?: string;
  lastName?: string;
  phone: string;
  collection_address?: string;
  address?: string;
  postcode: string;
  quoteValue: string;
  destination?: string | null;
  window_label: string;
}

const failReasons: { label: string; value: string }[] = [
  { label: "No Access", value: "NO_ACCESS" },
  { label: "Seller Not Present", value: "SELLER_NOT_PRESENT" },
  { label: "Wrong Address", value: "WRONG_ADDRESS" },
  { label: "Vehicle Not Ready", value: "VEHICLE_NOT_READY" },
  { label: "Keys Missing", value: "KEYS_MISSING" },
  { label: "V5 Missing", value: "V5_MISSING" },
  { label: "Safety Issue", value: "SAFETY_ISSUE" },
  { label: "Seller Refused Price", value: "SELLER_REFUSED_PRICE" },
  { label: "Other", value: "OTHER" },
];

const JOB_STATUSES = {
  AVAILABLE: "AVAILABLE",
  STARTED: "STARTED",
  ON_ROUTE: "ON_ROUTE",
  ARRIVED: "ARRIVED",
  COLLECTING: "COLLECTING",
  VEHICLE_LOADED: "VEHICLE_LOADED",
  LOADED_OVERNIGHT: "LOADED_OVERNIGHT",
  DELIVERING_TO_YARD: "DELIVERING_TO_YARD",
  DELIVERING_TO_BASE: "DELIVERING_TO_BASE",
  DELIVERING_TO_SCRAP: "DELIVERING_TO_SCRAP",
  COMPLETE: "COMPLETE",
  DELIVERED: "DELIVERED",
};

const DESTINATIONS = {
  BASE_YARD: "SG14 1LA",
  SCRAP_YARD: "CM16 6LF",
};

const AUTO_REFRESH_SECONDS = 15;

export default function JobDetailScreen({
  jobDataFromHome,
  driverStatus: driverStatusProp,
  onRefresh,
}: JobDetailProps) {
  const { jobData } = useLocalSearchParams<{ jobData: string }>();

  const [job, setJob] = useState<JobDetail | null>(null);
  const [driverStatus, setDriverStatus] = useState(driverStatusProp);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isPersistedStarted, setIsPersistedStarted] = useState(false);

  // ─── Auto-refresh timer state ─────────────────────────────────────────────
  const [countdown, setCountdown] = useState(AUTO_REFRESH_SECONDS);
  const [isAutoRefreshing, setIsAutoRefreshing] = useState(false);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animatedWidth = useRef(new Animated.Value(1)).current; // 1 = full, 0 = empty
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (jobDataFromHome) {
      setJob(jobDataFromHome as any);
      setDriverStatus(driverStatusProp);
    } else if (jobData) {
      try {
        setJob(JSON.parse(jobData));
        setDriverStatus(driverStatusProp);
      } catch (e) {
        console.error("Failed to parse job data", e);
      }
    }
  }, [jobDataFromHome, jobData, driverStatusProp]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };

  const jobId = job?.dispatch_job?.id || job?.job_id || job?.id;

  useEffect(() => {
    const checkPersistedStatus = async () => {
      if (jobId) {
        const savedStatus = await SecureStore.getItemAsync(
          `job_started_${jobId}`,
        );
        setIsPersistedStarted(savedStatus === "true");
      }
    };
    checkPersistedStatus();
  }, [jobId]);

  const isJobActive =
    driverStatus === JOB_STATUSES.ARRIVED ||
    driverStatus === JOB_STATUSES.VEHICLE_LOADED ||
    driverStatus === JOB_STATUSES.LOADED_OVERNIGHT ||
    driverStatus === JOB_STATUSES.COLLECTING ||
    driverStatus === JOB_STATUSES.DELIVERING_TO_YARD ||
    driverStatus === JOB_STATUSES.DELIVERING_TO_BASE ||
    driverStatus === JOB_STATUSES.DELIVERING_TO_SCRAP ||
    isPersistedStarted;

  // ─── Auto-refresh logic: only when no job is present ─────────────────────
  const stopTimer = useCallback(() => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    animatedWidth.stopAnimation();
  }, [animatedWidth]);

  const startTimer = useCallback(() => {
    stopTimer();
    setCountdown(AUTO_REFRESH_SECONDS);

    // Animate the progress bar from full → empty over 15s
    animatedWidth.setValue(1);
    Animated.timing(animatedWidth, {
      toValue: 0,
      duration: AUTO_REFRESH_SECONDS * 1000,
      useNativeDriver: false,
    }).start();

    // Tick every second
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current!);
          countdownRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [stopTimer, animatedWidth]);

  // Fire auto-refresh when countdown hits 0
  useEffect(() => {
    if (countdown === 0 && !job) {
      const autoRefresh = async () => {
        setIsAutoRefreshing(true);
        await onRefresh();
        setIsAutoRefreshing(false);
        // Restart timer — parent will pass new job via props if one is found
        startTimer();
      };
      autoRefresh();
    }
  }, [countdown]);

  // Start/stop timer based on whether a job exists
  useEffect(() => {
    if (!job) {
      startTimer();
    } else {
      stopTimer();
    }
    return () => stopTimer(); // cleanup on unmount
  }, [job]);

  // ─── Which primary status-action button to show ───────────────────────────
  const getPrimaryAction = (): {
    label: string;
    icon: string;
    color: string;
    action: string;
  } | null => {
    if (!isJobActive) return null;

    if (
      driverStatus !== JOB_STATUSES.ARRIVED &&
      driverStatus !== JOB_STATUSES.COLLECTING &&
      driverStatus !== JOB_STATUSES.VEHICLE_LOADED &&
      driverStatus !== JOB_STATUSES.DELIVERING_TO_BASE &&
      driverStatus !== JOB_STATUSES.DELIVERING_TO_SCRAP &&
      driverStatus !== JOB_STATUSES.DELIVERED &&
      driverStatus !== JOB_STATUSES.AVAILABLE
    ) {
      return {
        label: "On Site — Arrived",
        icon: "location",
        color: "#1E3A5F",
        action: JOB_STATUSES.ARRIVED,
      };
    }
    if (driverStatus === JOB_STATUSES.ARRIVED) {
      return {
        label: "Collecting",
        icon: "checkbox-outline",
        color: "#1E3A5F",
        action: JOB_STATUSES.COLLECTING,
      };
    }
    if (driverStatus === JOB_STATUSES.COLLECTING) {
      return {
        label: "Vehicle Loaded",
        icon: "bus-outline",
        color: "#1E3A5F",
        action: JOB_STATUSES.VEHICLE_LOADED,
      };
    }
    if (driverStatus === JOB_STATUSES.VEHICLE_LOADED) {
      return {
        label: "Heading to Yard",
        icon: "git-commit-outline",
        color: "#1E3A5F",
        action: JOB_STATUSES.DELIVERING_TO_YARD,
      };
    }
    if (
      driverStatus === JOB_STATUSES.DELIVERING_TO_SCRAP ||
      driverStatus === JOB_STATUSES.DELIVERING_TO_BASE
    ) {
      return {
        label: "Mark as Delivered",
        icon: "checkmark-done-circle",
        color: "#1E3A5F",
        action: JOB_STATUSES.COMPLETE,
      };
    }
    return null;
  };

  const showNavigateBtn = () =>
    isJobActive &&
    driverStatus !== JOB_STATUSES.ARRIVED &&
    driverStatus !== JOB_STATUSES.COLLECTING &&
    driverStatus !== JOB_STATUSES.DELIVERED &&
    !(
      driverStatus === JOB_STATUSES.VEHICLE_LOADED && job?.destination === null
    );

  const showEndShiftBtn = () =>
    isJobActive && driverStatus === JOB_STATUSES.VEHICLE_LOADED;

  // ─── Action handlers ──────────────────────────────────────────────────────

  const openNavigation = () => {
    if (!job) return;

    let destinationAddress: string;

    if (driverStatus === JOB_STATUSES.DELIVERING_TO_SCRAP) {
      destinationAddress = DESTINATIONS.SCRAP_YARD;
    } else if (driverStatus === JOB_STATUSES.DELIVERING_TO_BASE) {
      destinationAddress = DESTINATIONS.BASE_YARD;
    } else {
      destinationAddress = `${job.postcode}`;
    }

    const url = Platform.select({
      ios: `maps://?saddr=Current+Location&daddr=${encodeURIComponent(destinationAddress)}`,
      android: `google.navigation:q=${encodeURIComponent(destinationAddress)}`,
    });

    if (url) {
      Linking.canOpenURL(url)
        .then((supported) => {
          if (supported) {
            Linking.openURL(url);
          } else {
            //  Fallback to Google Maps in browser if app not installed
            const browserUrl = `https://www.google.com/maps/dir/Current+Location/${encodeURIComponent(destinationAddress)}`;
            Linking.openURL(browserUrl);
          }
        })
        .catch((err) => {
          console.error("Failed to open navigation:", err);
          Alert.alert("Error", "Could not open navigation app.");
        });
    }
  };

  const updateJobStatus = async (action: string) => {
    try {
      setIsSubmitting(true);

      // REPLACE with:
      if (
        action === JOB_STATUSES.DELIVERING_TO_YARD &&
        job?.destination === null
      ) {
        return;
      }

      await apiRequest("POST", `/driver/jobs/${jobId}/status`, { action });

      if (action === JOB_STATUSES.STARTED) {
        await SecureStore.setItemAsync(`job_started_${jobId}`, "true");
        setIsPersistedStarted(true);
      }

      if (action === JOB_STATUSES.COMPLETE) {
        await SecureStore.deleteItemAsync(`job_started_${jobId}`);
        setJob(null);
        setIsPersistedStarted(false);
        setTimeout(() => router.replace("/(tabs)"), 300);
      } else {
        await onRefresh();
      }
    } catch (error: any) {
      console.error(`Failed to update status to ${action}:`, error);
      Alert.alert("Error", "Could not update status. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEndShift = async () => {
    Alert.alert("End Shift", "Are you sure you want to end your shift?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "End Shift",
        style: "destructive",
        onPress: async () => {
          try {
            setIsSubmitting(true);
            await apiRequest("POST", "/driver/end-shift", {});
            if (jobId)
              await SecureStore.deleteItemAsync(`job_started_${jobId}`);
            setJob(null);
            setIsPersistedStarted(false);
            await onRefresh();
            Alert.alert(
              "Shift Ended",
              "Your shift has been closed successfully.",
            );
            router.replace("/(tabs)/StartDayScreen");
          } catch (error) {
            Alert.alert("Error", "Could not end shift. Please try again.");
          } finally {
            setIsSubmitting(false);
          }
        },
      },
    ]);
  };

  const primaryAction = getPrimaryAction();

  // ─── Empty state with auto-refresh timer ─────────────────────────────────

  if (!job) {
    return (
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={["#1E3A5F"]}
            tintColor="#1E3A5F"
          />
        }
      >
        <AppHeader title="Job Details" />
        <View style={styles.center}>
          <Ionicons name="clipboard-outline" size={64} color="#ccc" />
          <Text style={styles.noJobTitle}>No Active Job Found</Text>
          <Text style={styles.noJobSub}>
            You have no more active jobs at the moment.
          </Text>

          <TouchableOpacity
            style={[
              styles.refreshBtn,
              { backgroundColor: "#d9534f", marginTop: 10 },
            ]}
            onPress={handleEndShift}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.refreshBtnText}>End Day Shift</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // ─── Main render ──────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: showEndShiftBtn() ? 90 : 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={["#1E3A5F"]}
            tintColor="#1E3A5F"
          />
        }
      >
        <AppHeader
          title="Job Details"
          subtitle={`${job.registration} — ${job.firstName ?? ""} ${job.lastName ?? ""}`}
        />

        <View style={styles.card}>
          <Row
            label="Seller"
            value={`${job.firstName ?? ""} ${job.lastName ?? ""}`}
          />
          <Row
            label="Phone"
            value={job.phone}
            valueColor="#1E3A5F"
            onPress={() => Linking.openURL(`tel:${job.phone}`)}
          />
          <Row label="Address" value={`${job.collection_address ?? ""}`} />
          <Row label="Postcode" value={`${job.postcode}`} />
          <Row label="Quote" value={`£${job.quoteValue}`} />
          <Row label="Time Window" value={`${job.window_label}`} />
          {(job.destination === "SCRAP" || job.destination === "BASE") && (
            <Row label="Destination" value={`${job.destination}`} />
          )}
        </View>

        {!isJobActive && (
          <TouchableOpacity
            style={[styles.startBtn, isSubmitting && { opacity: 0.7 }]}
            onPress={() => updateJobStatus(JOB_STATUSES.STARTED)}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons
                  name="play"
                  size={20}
                  color="#fff"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.primaryText}>Start Job</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {isJobActive && (
          <View style={styles.actionsWrapper}>
            {primaryAction && (
              <View style={styles.topRow}>
                <TouchableOpacity
                  style={[
                    styles.halfBtn,
                    { backgroundColor: primaryAction.color },
                    isSubmitting && { opacity: 0.7 },
                  ]}
                  onPress={() => updateJobStatus(primaryAction.action)}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Ionicons
                        name={primaryAction.icon as any}
                        size={18}
                        color="#fff"
                        style={{ marginBottom: 4 }}
                      />
                      <Text style={styles.halfBtnText}>
                        {primaryAction.label}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.halfBtnDanger}
                  onPress={() =>
                    router.push({
                      pathname: "../screens/ReportIssueScreen",
                      params: { jobId: jobId },
                    })
                  }
                  disabled={isSubmitting}
                >
                  <Ionicons
                    name="warning-outline"
                    size={18}
                    color="#d9534f"
                    style={{ marginBottom: 4 }}
                  />
                  <Text style={styles.halfBtnDangerText}>Report Issue</Text>
                </TouchableOpacity>
              </View>
            )}

            {showNavigateBtn() && (
              <TouchableOpacity style={styles.navBtn} onPress={openNavigation}>
                <Ionicons
                  name="navigate"
                  size={18}
                  color="#fff"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.primaryText}>Navigate</Text>
              </TouchableOpacity>
            )}

            {driverStatus === JOB_STATUSES.DELIVERED && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: "#e8f5e9", alignItems: "center" },
                ]}
              >
                <Text style={{ color: "#2e7d32", fontWeight: "700" }}>
                  Job Successfully Completed
                </Text>
              </View>
            )}
          </View>
        )}
        {!showNavigateBtn() && driverStatus === JOB_STATUSES.VEHICLE_LOADED && (
          <View style={{ padding: 18 }}>
            <View
              style={{
                backgroundColor: "#FFF3CD",
                borderColor: "#FFC107",
                borderWidth: 1,
                borderRadius: 10,
                padding: 12,
                marginBottom: 10,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Ionicons name="warning" size={18} color="#856404" />
              <Text
                style={{
                  color: "#856404",
                  fontSize: 13,
                  fontWeight: "600",
                  flex: 1,
                }}
              >
                No delivery destination has been assigned for this vehicle.
                Please contact your manager before proceeding.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {showEndShiftBtn() && (
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: insets.bottom + 12 }, // 👈 dynamic safe spacing
          ]}
        >
          <TouchableOpacity
            style={[styles.endShiftBtn, isSubmitting && { opacity: 0.7 }]}
            onPress={handleEndShift}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons
                  name="moon-outline"
                  size={18}
                  color="#fff"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.primaryText}>End Day Shift</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

interface RowProps {
  label: string;
  value: string;
  valueColor?: string;
  onPress?: () => void;
}

function Row({ label, value, valueColor, onPress }: RowProps) {
  return (
    <TouchableOpacity disabled={!onPress} onPress={onPress} style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text
        style={[
          styles.value,
          valueColor && { color: valueColor },
          onPress && { textDecorationLine: "underline" },
        ]}
      >
        {value}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },
  container: { flex: 1, backgroundColor: "#fff" },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  // ── Timer card ──
  timerCard: {
    marginTop: 24,
    width: "100%",
    backgroundColor: "#F0F4FF",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#D0DCFF",
  },
  timerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  timerLabel: { fontSize: 13, color: "#444" },
  timerCountdown: { fontWeight: "700", color: "#1E3A5F", fontSize: 14 },
  progressTrack: {
    height: 6,
    backgroundColor: "#D0DCFF",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: 6,
    backgroundColor: "#1E3A5F",
    borderRadius: 3,
  },
  timerRefreshingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    justifyContent: "center",
  },
  timerRefreshingText: { fontSize: 13, color: "#1E3A5F", fontWeight: "600" },

  manualRefreshBtn: {
    marginTop: 14,
    backgroundColor: "#1E3A5F",
    paddingVertical: 11,
    paddingHorizontal: 28,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
  },

  card: {
    margin: 16,
    padding: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
    elevation: 2,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  label: { color: "#666", fontSize: 13 },
  value: { color: "#000", fontSize: 13, fontWeight: "600" },

  startBtn: {
    margin: 16,
    backgroundColor: "#1E3A5F",
    padding: 16,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  actionsWrapper: { paddingHorizontal: 16 },
  topRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  halfBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  halfBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 13,
    textAlign: "center",
  },
  halfBtnDanger: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#d9534f",
    backgroundColor: "#FFECEC",
  },
  halfBtnDangerText: {
    color: "#d9534f",
    fontWeight: "700",
    fontSize: 13,
    textAlign: "center",
  },
  navBtn: {
    backgroundColor: "#198754",
    padding: 14,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 12, // keep this
    borderTopWidth: 1,
    borderTopColor: "#eee",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  endShiftBtn: {
    backgroundColor: "#d9534f",
    padding: 14,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  noJobTitle: { fontSize: 20, fontWeight: "700", color: "#333", marginTop: 20 },
  noJobSub: { fontSize: 14, color: "#666", marginTop: 8, textAlign: "center" },
  refreshBtn: {
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  refreshBtnText: { color: "#fff", fontWeight: "600" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    elevation: 5,
    maxHeight: "98%",
    // marginBottom: 20,
    marginTop: 30,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 20,
    textAlign: "center",
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 8,
  },
  reasonItem: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#eee",
    marginBottom: 5,
  },
  reasonItemSelected: { backgroundColor: "#1E3A5F", borderColor: "#1E3A5F" },
  textArea: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 10,
    height: 100,
    textAlignVertical: "top",
    marginBottom: 20,
  },
  modalButtons: { flexDirection: "row", justifyContent: "space-between" },
  cancelBtn: {
    flex: 1,
    padding: 15,
    alignItems: "center",
    marginRight: 10,
    borderRadius: 10,
    backgroundColor: "#eee",
  },
  confirmFailBtn: {
    flex: 2,
    padding: 15,
    alignItems: "center",
    borderRadius: 10,
    backgroundColor: "#d9534f",
  },
});
