import AppHeader from "@/components/AppHeader";
import { apiRequest } from "@/utils/api";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const failReasons = [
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

export default function ReportIssueScreen() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();

  const [failReason, setFailReason] = useState("");
  const [failNotes, setFailNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () => {
      setKeyboardVisible(true);
    });

    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleSubmit = async () => {
    if (!failReason) {
      Alert.alert("Error", "Please select a reason.");
      return;
    }

    if (failReason === "OTHER" && !failNotes.trim()) {
      Alert.alert("Error", "Notes are required for 'Other'.");
      return;
    }

    try {
      setIsSubmitting(true);

      await apiRequest("POST", `/driver/jobs/${jobId}/fail`, {
        reason: failReason,
        notes: failNotes,
      });

      Alert.alert("Success", "Issue reported successfully.");
      router.back();
    } catch (error) {
      Alert.alert("Error", "Failed to submit report.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setFailReason("");
    setFailNotes("");
    router.replace(`/(tabs)`);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <AppHeader
          title="Report Issue"
          //   subtitle={`${job.registration} — ${job.firstName ?? ""} ${job.lastName ?? ""}`}
        />

        <View style={styles.container}>
          {/* HEADER */}
          {/* <Text style={styles.title}>Report an Issue</Text> */}

          {/* REASONS (ONLY SCROLLABLE PART) */}
          <Text style={styles.label}>Select Reason</Text>

          <View
            style={[styles.reasonBox, { height: keyboardVisible ? 120 : 250 }]}
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              {failReasons.map((item) => (
                <TouchableOpacity
                  key={item.value}
                  style={[
                    styles.reasonItem,
                    failReason === item.value && styles.selected,
                  ]}
                  onPress={() => setFailReason(item.value)}
                >
                  <Text
                    style={
                      failReason === item.value
                        ? { color: "#fff" }
                        : { color: "#333" }
                    }
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* NOTES */}
          <Text style={styles.label}>Additional Notes</Text>

          <TextInput
            style={styles.textArea}
            placeholder="Write details..."
            multiline
            value={failNotes}
            onChangeText={setFailNotes}
          />

          {/* BUTTON */}
          <View style={styles.buttons}>
            <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
              <Ionicons name="close-circle-outline" size={18} color="#fff" />
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="warning-outline" size={18} color="#fff" />
                  <Text style={styles.submitText}>Submit Report</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#fff" },

  container: {
    flex: 1,
    padding: 20,
  },

  title: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 20,
    textAlign: "center",
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 10,
    color: "#666",
  },

  // FIXED HEIGHT SCROLL AREA
  reasonBox: {
    marginBottom: 15,
  },

  reasonItem: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    marginBottom: 8,
  },

  selected: {
    backgroundColor: "#1E3A5F",
    borderColor: "#1E3A5F",
  },

  textArea: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 12,
    height: 120,
    textAlignVertical: "top",
    marginBottom: 20,
  },
  buttons: {
    width: "100%",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  submitBtn: {
    width: "50%",
    backgroundColor: "#d9534f",
    padding: 16,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },

  submitText: {
    color: "#fff",
    fontWeight: "700",
  },
  cancelBtn: {
    width: "50%",
    backgroundColor: "#6c757d",
    padding: 16,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },

  cancelText: {
    color: "#fff",
    fontWeight: "700",
  },
});
