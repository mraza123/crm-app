import { Job } from "@/types/job";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface JobCardProps {
  job: Job;
  onStart: () => void;
}

export default function JobCard({ job, onStart }: JobCardProps) {
  // 1. Action: Tap to Call
  const handleCall = () => {
    if (job.phone) Linking.openURL(`tel:${job.phone}`);
  };

  // 2. Action: Tap to Open Maps
  const openMaps = () => {
    const address = `${job.collection_address}, ${job.postcode}`;
    const url = Platform.select({
      ios: `maps:0,0?q=${address}`,
      android: `geo:0,0?q=${address}`,
    });
    if (url) Linking.openURL(url);
  };

  return (
    <View style={styles.card}>
      {/* Header: Vehicle Registration */}
      <View style={styles.headerRow}>
        <Text style={styles.registration}>{job.registration}</Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{job.dispatch_job?.status}</Text>
        </View>
      </View>

      <View style={styles.content}>
        {/* Seller Info */}
        <View style={styles.infoRow}>
          <Ionicons name="person-outline" size={16} color="#666" />
          <Text style={styles.label}>Seller:</Text>
          <Text style={styles.value}>
            {job.firstName} {job.lastName}
          </Text>
        </View>

        <TouchableOpacity style={styles.infoRow} onPress={handleCall}>
          <Ionicons name="call-outline" size={16} color="#1E3A5F" />
          <Text style={styles.label}>Phone:</Text>
          <Text style={[styles.value, styles.linkText]}>{job.phone}</Text>
        </TouchableOpacity>

        {/* Address & Postcode */}
        <TouchableOpacity style={styles.infoRow} onPress={openMaps}>
          <Ionicons name="location-outline" size={16} color="#1E3A5F" />
          <Text style={styles.label}>Address:</Text>
          <Text style={[styles.value, styles.linkText]} numberOfLines={2}>
            {job.collection_address}, {job.postcode}
          </Text>
        </TouchableOpacity>

        {/* Access Notes */}
        <View style={styles.notesBox}>
          <Text style={styles.notesLabel}>Access Notes:</Text>
          <Text style={styles.notesText}>
            {job.dispatch_job?.notes || "No notes provided"}
          </Text>
        </View>

        {/* Destination Yard */}
        <View style={styles.infoRow}>
          <Ionicons name="business-outline" size={16} color="#666" />
          <Text style={styles.label}>Yard:</Text>
          <Text style={styles.value}>
            {job.dispatch_job?.destination || "N/A"}
          </Text>
        </View>
      </View>

      {/* Button: Open Lead */}
      <TouchableOpacity style={styles.primaryButton} onPress={onStart}>
        <Text style={styles.buttonText}>Open Lead</Text>
        <Ionicons name="chevron-forward" size={18} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    paddingBottom: 10,
    marginBottom: 12,
  },
  registration: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1E3A5F",
    letterSpacing: 1,
  },
  statusBadge: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    color: "#2E7D32",
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  content: {
    gap: 8,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  label: {
    fontSize: 14,
    color: "#666",
    width: 65,
    fontWeight: "500",
  },
  value: {
    fontSize: 14,
    color: "#333",
    flex: 1,
  },
  linkText: {
    color: "#1E3A5F",
    textDecorationLine: "underline",
    fontWeight: "600",
  },
  notesBox: {
    backgroundColor: "#F9F9F9",
    padding: 10,
    borderRadius: 8,
    marginVertical: 4,
    borderLeftWidth: 3,
    borderLeftColor: "#1E3A5F",
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#666",
    marginBottom: 2,
  },
  notesText: {
    fontSize: 13,
    color: "#444",
    fontStyle: "italic",
  },
  primaryButton: {
    backgroundColor: "#1E3A5F",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 16,
    gap: 8,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
