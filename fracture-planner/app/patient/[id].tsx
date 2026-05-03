import React from "react";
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
import { router, useLocalSearchParams } from "expo-router";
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

export default function PatientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { apiFetch } = useApi();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: patient, isLoading: patientLoading, refetch: refetchPatient } = useQuery({
    queryKey: ["patient", id],
    queryFn: () => apiFetch(`/patients/${id}`),
    enabled: !!id,
  });

  const { data: scans = [], isLoading: scansLoading, refetch: refetchScans } = useQuery({
    queryKey: ["patient-scans", id],
    queryFn: () => apiFetch(`/patients/${id}/scans`),
    enabled: !!id,
  });

  const isLoading = patientLoading || scansLoading;

  function refetch() {
    refetchPatient();
    refetchScans();
  }

  if (!patient && !isLoading) {
    return (
      <View style={styles.notFound}>
        <Text style={{ fontSize: 16, color: Colors.textSecondary }}>Patient not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: Colors.primary, marginTop: 8 }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: Colors.background }}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={[Colors.primary, Colors.secondary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: topPad + 12 }]}
      >
        <View style={styles.headerRow}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={22} color="#fff" />
          </Pressable>
          <Text style={styles.headerLabel}>Patient Details</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.patientHero}>
          <View style={styles.patientAvatar}>
            <Text style={styles.patientAvatarText}>{patient?.fullName?.[0] || "?"}</Text>
          </View>
          <View style={styles.patientBasic}>
            <Text style={styles.patientName}>{patient?.fullName}</Text>
            <Text style={styles.patientId}>{patient?.patientId}</Text>
            <View style={styles.patientMetaRow}>
              {patient?.age ? <MetaBadge value={`${patient.age}y`} /> : null}
              {patient?.gender ? <MetaBadge value={patient.gender} /> : null}
              {patient?.injuryMechanism ? <MetaBadge value={patient.injuryMechanism} /> : null}
            </View>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <Pressable style={styles.uploadScanBtn} onPress={() => router.push("/(tabs)/upload")}>
          <LinearGradient
            colors={[Colors.accent, "#FF4500"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.uploadScanBtnGradient}
          >
            <Feather name="upload-cloud" size={18} color="#fff" />
            <Text style={styles.uploadScanBtnText}>Upload New Scan</Text>
          </LinearGradient>
        </Pressable>

        {(patient?.dateOfBirth || patient?.contactNumber || patient?.medicalHistory) && (
          <InfoCard title="Patient Information">
            {patient?.dateOfBirth && <InfoRow icon="calendar" label="Date of Birth" value={patient.dateOfBirth} />}
            {patient?.contactNumber && <InfoRow icon="phone" label="Contact" value={patient.contactNumber} />}
            {patient?.injuryDate && <InfoRow icon="alert-triangle" label="Injury Date" value={patient.injuryDate} />}
            {patient?.medicalHistory && (
              <View style={styles.medHistoryRow}>
                <Text style={styles.infoLabel}>Medical History</Text>
                <Text style={styles.medHistory}>{patient.medicalHistory}</Text>
              </View>
            )}
          </InfoCard>
        )}

        <View style={styles.scansSection}>
          <Text style={styles.sectionTitle}>Scan Records ({scans.length})</Text>
          {scans.length === 0 ? (
            <View style={styles.noScans}>
              <MaterialCommunityIcons name="head-scan-outline" size={44} color={Colors.textTertiary} />
              <Text style={styles.noScansText}>No scans yet</Text>
              <Text style={styles.noScansSubtext}>Upload a scan to begin AI analysis</Text>
            </View>
          ) : (
            scans.map((scan: any) => (
              <Pressable
                key={scan.id}
                style={({ pressed }) => [styles.scanCard, { opacity: pressed ? 0.95 : 1 }]}
                onPress={() => router.push(`/scan/${scan.id}`)}
              >
                <View style={styles.scanIconBox}>
                  <MaterialCommunityIcons name="head-scan" size={22} color={Colors.primary} />
                </View>
                <View style={styles.scanInfo}>
                  <Text style={styles.scanFileName} numberOfLines={1}>{scan.fileName}</Text>
                  <View style={styles.scanMeta}>
                    <View style={styles.scanTypeBadge}>
                      <Text style={styles.scanTypeText}>{scan.scanType}</Text>
                    </View>
                    <Text style={styles.scanDate}>{new Date(scan.uploadedAt).toLocaleDateString()}</Text>
                  </View>
                </View>
                <View style={[styles.statusPill, { backgroundColor: STATUS_COLORS[scan.status] + "20" }]}>
                  <Text style={[styles.statusText, { color: STATUS_COLORS[scan.status] }]}>
                    {scan.status}
                  </Text>
                </View>
                <Feather name="chevron-right" size={16} color={Colors.textTertiary} />
              </Pressable>
            ))
          )}
        </View>

        <View style={{ height: 80 }} />
      </View>
    </ScrollView>
  );
}

function MetaBadge({ value }: { value: string }) {
  return (
    <View style={styles.metaBadge}>
      <Text style={styles.metaBadgeText}>{value}</Text>
    </View>
  );
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.infoCard}>
      <Text style={styles.infoCardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Feather name={icon as any} size={14} color={Colors.textTertiary} />
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notFound: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerLabel: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  patientHero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  patientAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.5)",
  },
  patientAvatarText: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  patientBasic: { flex: 1 },
  patientName: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  patientId: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.8)",
    marginBottom: 8,
  },
  patientMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  metaBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  metaBadgeText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "#fff",
  },
  content: {
    padding: 16,
    gap: 16,
  },
  uploadScanBtn: {
    borderRadius: 16,
    overflow: "hidden",
  },
  uploadScanBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 52,
  },
  uploadScanBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    gap: 10,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  infoCardTitle: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.textTertiary,
    width: 100,
  },
  infoValue: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  medHistoryRow: { gap: 4 },
  medHistory: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  scansSection: { gap: 10 },
  sectionTitle: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  noScans: {
    alignItems: "center",
    paddingVertical: 40,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    gap: 6,
  },
  noScansText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  noScansSubtext: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  scanCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    gap: 12,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  scanIconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: Colors.primary + "12",
    alignItems: "center",
    justifyContent: "center",
  },
  scanInfo: { flex: 1 },
  scanFileName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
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
  statusPill: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "capitalize",
  },
});
