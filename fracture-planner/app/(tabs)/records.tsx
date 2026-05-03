import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useApi } from "@/hooks/useApi";
import { Colors } from "@/constants/colors";
import { useQuery } from "@tanstack/react-query";

const STATUS_COLORS: Record<string, string> = {
  pending: Colors.moderate,
  analyzing: Colors.primary,
  completed: Colors.minor,
  failed: Colors.severe,
};

const STATUS_ICONS: Record<string, string> = {
  pending: "clock",
  analyzing: "activity",
  completed: "check-circle",
  failed: "x-circle",
};

export default function RecordsScreen() {
  const insets = useSafeAreaInsets();
  const { apiFetch } = useApi();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: patients = [], isLoading, refetch } = useQuery({
    queryKey: ["patients"],
    queryFn: () => apiFetch("/patients"),
  });

  const allScansData = useQuery({
    queryKey: ["all-scans", patients.map((p: any) => p.id).join(",")],
    queryFn: async () => {
      const scanArrays = await Promise.all(
        patients.map((p: any) => apiFetch(`/patients/${p.id}/scans`).then((scans: any[]) =>
          scans.map(s => ({ ...s, patientName: p.fullName, patientId: p.patientId }))
        ))
      );
      return scanArrays.flat();
    },
    enabled: patients.length > 0,
  });

  const scans = allScansData.data || [];
  const loading = isLoading || allScansData.isLoading;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.secondary, Colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: topPad + 16 }]}
      >
        <Text style={styles.headerTitle}>Scan Records</Text>
        <Text style={styles.headerSubtitle}>{scans.length} total scans</Text>
      </LinearGradient>

      <FlatList
        data={scans}
        keyExtractor={(item) => item.id}
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => { refetch(); allScansData.refetch(); }} tintColor={Colors.primary} />}
        scrollEnabled={!!scans.length}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="file-scan-outline" size={56} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>No scan records</Text>
            <Text style={styles.emptySubtext}>Upload a scan to get AI-powered analysis</Text>
            <Pressable style={styles.emptyUploadBtn} onPress={() => router.push("/(tabs)/upload")}>
              <Text style={styles.emptyUploadBtnText}>Upload Scan</Text>
            </Pressable>
          </View>
        )}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.scanCard, { opacity: pressed ? 0.95 : 1 }]}
            onPress={() => router.push(`/scan/${item.id}`)}
          >
            <View style={[styles.scanTypeIcon, { backgroundColor: Colors.primary + "15" }]}>
              <MaterialCommunityIcons name="head-scan" size={24} color={Colors.primary} />
            </View>
            <View style={styles.scanInfo}>
              <Text style={styles.scanPatient}>{item.patientName}</Text>
              <Text style={styles.scanId}>{item.patientId}</Text>
              <View style={styles.scanMeta}>
                <View style={styles.scanTypeBadge}>
                  <Text style={styles.scanTypeText}>{item.scanType}</Text>
                </View>
                <Text style={styles.scanDate}>{new Date(item.uploadedAt).toLocaleDateString()}</Text>
              </View>
            </View>
            <View style={styles.scanStatus}>
              <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[item.status] || Colors.textTertiary }]} />
              <Feather name={STATUS_ICONS[item.status] as any || "circle"} size={14} color={STATUS_COLORS[item.status] || Colors.textTertiary} />
              <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] || Colors.textTertiary }]}>
                {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
  },
  listContent: {
    padding: 16,
    paddingBottom: 120,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  emptySubtext: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
  },
  emptyUploadBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  emptyUploadBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  scanCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
    gap: 12,
  },
  scanTypeIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  scanInfo: {
    flex: 1,
    gap: 2,
  },
  scanPatient: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  scanId: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
    marginBottom: 4,
  },
  scanMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  scanTypeBadge: {
    backgroundColor: Colors.primary + "15",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  scanTypeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  scanDate: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textTertiary,
  },
  scanStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
});
