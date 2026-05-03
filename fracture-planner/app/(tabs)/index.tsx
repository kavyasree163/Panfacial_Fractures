import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/hooks/useApi";
import { Colors } from "@/constants/colors";
import { useQuery } from "@tanstack/react-query";

type StatCardProps = {
  label: string;
  value: string | number;
  color: string;
  bg: string;
  icon: string;
};

function StatCard({ label, value, color, bg, icon }: StatCardProps) {
  return (
    <View style={[styles.statCard, { backgroundColor: bg }]}>
      <MaterialCommunityIcons name={icon as any} size={22} color={color} />
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { apiFetch } = useApi();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: patients = [], isLoading, refetch } = useQuery({
    queryKey: ["patients"],
    queryFn: () => apiFetch("/patients"),
  });

  const total = patients.length;
  const withScans = patients.filter((p: any) => p.scanCount > 0).length;
  const recentPatients = [...patients].slice(0, 5);

  const firstName = user?.fullName?.split(" ")[0] || "Doctor";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: Colors.background }}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={[Colors.primary, Colors.secondary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: topPad + 20 }]}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>Good day,</Text>
            <Text style={styles.doctorName}>Dr. {firstName}</Text>
            {user?.hospital ? (
              <Text style={styles.hospitalName}>{user.hospital}</Text>
            ) : null}
          </View>
          <View style={styles.headerAvatar}>
            <Text style={styles.avatarInitial}>{firstName[0]?.toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <StatCard label="Patients" value={total} color={Colors.primary} bg="rgba(255,255,255,0.9)" icon="account-group" />
          <StatCard label="Scanned" value={withScans} color={Colors.secondary} bg="rgba(255,255,255,0.9)" icon="head-scan" />
          <StatCard label="Reports" value={withScans} color={Colors.accentLight} bg="rgba(255,255,255,0.9)" icon="file-chart" />
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <View style={styles.quickActionsRow}>
          <QuickAction icon="upload-cloud" label="Upload Scan" color={Colors.primary} onPress={() => router.push("/(tabs)/upload")} />
          <QuickAction icon="users" label="New Patient" color={Colors.secondary} onPress={() => router.push("/new-patient")} />
          <QuickAction icon="file-text" label="Records" color={Colors.accent} onPress={() => router.push("/(tabs)/records")} />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Patients</Text>
          <Pressable onPress={() => router.push("/(tabs)/patients")}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        {recentPatients.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="account-group-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyText}>No patients yet</Text>
            <Text style={styles.emptySubtext}>Add your first patient to get started</Text>
            <Pressable style={styles.addPatientBtn} onPress={() => router.push("/new-patient")}>
              <Text style={styles.addPatientBtnText}>Add Patient</Text>
            </Pressable>
          </View>
        ) : (
          recentPatients.map((patient: any) => (
            <Pressable
              key={patient.id}
              style={({ pressed }) => [styles.patientCard, { opacity: pressed ? 0.95 : 1 }]}
              onPress={() => router.push(`/patient/${patient.id}`)}
            >
              <View style={styles.patientAvatar}>
                <Text style={styles.patientAvatarText}>{patient.fullName[0]}</Text>
              </View>
              <View style={styles.patientInfo}>
                <Text style={styles.patientName}>{patient.fullName}</Text>
                <Text style={styles.patientDetails}>
                  {patient.patientId} {patient.age ? `• ${patient.age}y` : ""} {patient.gender ? `• ${patient.gender}` : ""}
                </Text>
              </View>
              <View style={styles.patientScanBadge}>
                <MaterialCommunityIcons name="head-scan" size={14} color={patient.scanCount > 0 ? Colors.primary : Colors.textTertiary} />
                <Text style={[styles.patientScanCount, { color: patient.scanCount > 0 ? Colors.primary : Colors.textTertiary }]}>
                  {patient.scanCount}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={Colors.textTertiary} />
            </Pressable>
          ))
        )}

        <View style={{ height: 120 }} />
      </View>
    </ScrollView>
  );
}

function QuickAction({ icon, label, color, onPress }: any) {
  return (
    <Pressable
      style={({ pressed }) => [styles.quickAction, { opacity: pressed ? 0.85 : 1 }]}
      onPress={onPress}
    >
      <View style={[styles.quickActionIcon, { backgroundColor: color + "1A" }]}>
        <Feather name={icon} size={22} color={color} />
      </View>
      <Text style={styles.quickActionLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  greeting: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
  },
  doctorName: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  hospitalName: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
  },
  headerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  content: {
    padding: 20,
  },
  quickActionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 28,
    gap: 10,
  },
  quickAction: {
    flex: 1,
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 18,
    paddingVertical: 18,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    textAlign: "center",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  seeAll: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    gap: 8,
  },
  emptyText: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  emptySubtext: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  addPatientBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  addPatientBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  patientCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
    gap: 12,
  },
  patientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight + "25",
    alignItems: "center",
    justifyContent: "center",
  },
  patientAvatarText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
  },
  patientInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 2,
  },
  patientDetails: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  patientScanBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  patientScanCount: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
});
