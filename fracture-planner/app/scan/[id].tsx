import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Platform,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Rect, Ellipse, Line, G, Text as SvgText, Defs, RadialGradient, Stop } from "react-native-svg";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useApi } from "@/hooks/useApi";
import { Colors } from "@/constants/colors";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const SEVERITY_COLORS: Record<string, string> = {
  minor: Colors.minor,
  moderate: Colors.moderate,
  severe: Colors.severe,
  critical: Colors.critical,
};

const SEVERITY_BG: Record<string, string> = {
  minor: Colors.minorBg,
  moderate: Colors.moderateBg,
  severe: Colors.severeBg,
  critical: Colors.criticalBg,
};

type Tab = "overview" | "fractures" | "plating" | "visualization" | "treatment";

export default function ScanDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { apiFetch } = useApi();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [analyzing, setAnalyzing] = useState(false);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: scan, isLoading, refetch } = useQuery({
    queryKey: ["scan", id],
    queryFn: () => apiFetch(`/scans/${id}`),
    enabled: !!id,
  });

  const analysis = scan?.analysis;

  async function runAnalysis() {
    try {
      setAnalyzing(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await apiFetch(`/scans/${id}/analyze`, { method: "POST" });
      await refetch();
      queryClient.invalidateQueries({ queryKey: ["all-scans"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Analysis Failed", e.message || "Could not complete analysis");
    } finally {
      setAnalyzing(false);
    }
  }

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "overview", label: "Overview", icon: "home" },
    { id: "fractures", label: "Fractures", icon: "layers" },
    { id: "plating", label: "Plating", icon: "list" },
    { id: "visualization", label: "3D View", icon: "box" },
    { id: "treatment", label: "Treatment", icon: "activity" },
  ];

  const severityColor = analysis ? SEVERITY_COLORS[analysis.severity] || Colors.primary : Colors.primary;
  const severityBg = analysis ? SEVERITY_BG[analysis.severity] || Colors.primary + "10" : Colors.primary + "10";

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primaryDark, Colors.primary]}
        style={[styles.header, { paddingTop: topPad + 12 }]}
      >
        <View style={styles.headerRow}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={22} color="#fff" />
          </Pressable>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle} numberOfLines={1}>{scan?.fileName || "Scan Analysis"}</Text>
            {scan?.patient && (
              <Text style={styles.headerPatient}>{scan.patient.fullName}</Text>
            )}
          </View>
          <View style={[styles.statusPill, { backgroundColor: scan?.status === "completed" ? Colors.minor + "30" : "rgba(255,255,255,0.2)" }]}>
            <Text style={[styles.statusPillText, { color: scan?.status === "completed" ? Colors.minor : "#fff" }]}>
              {scan?.status || "..."}
            </Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar} contentContainerStyle={styles.tabBarContent}>
          {tabs.map(tab => (
            <Pressable
              key={tab.id}
              style={[styles.tab, activeTab === tab.id && styles.tabActive]}
              onPress={() => { setActiveTab(tab.id); Haptics.selectionAsync(); }}
            >
              <Feather name={tab.icon as any} size={14} color={activeTab === tab.id ? Colors.primary : "rgba(255,255,255,0.7)"} />
              <Text style={[styles.tabText, activeTab === tab.id && styles.tabTextActive]}>{tab.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </LinearGradient>

      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {isLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading scan data...</Text>
          </View>
        ) : !analysis ? (
          <View style={styles.noAnalysis}>
            <LinearGradient
              colors={[Colors.primary + "15", Colors.secondary + "15"]}
              style={styles.noAnalysisCard}
            >
              <MaterialCommunityIcons name="head-snowflake-outline" size={64} color={Colors.primary} />
              <Text style={styles.noAnalysisTitle}>AI Analysis Required</Text>
              <Text style={styles.noAnalysisText}>
                Run the AI-powered fracture analysis to get detailed treatment planning, fracture mapping, and surgical guidance for this scan.
              </Text>
              <View style={styles.scanDetails}>
                <DetailChip icon="file" label={scan?.scanType || "CT"} />
                <DetailChip icon="upload" label={scan?.fileName || "scan.dcm"} />
              </View>
              <Pressable
                style={({ pressed }) => [styles.analyzeBtn, { opacity: pressed || analyzing ? 0.85 : 1 }]}
                onPress={runAnalysis}
                disabled={analyzing}
              >
                <LinearGradient
                  colors={[Colors.primary, Colors.secondary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.analyzeBtnGradient}
                >
                  {analyzing ? (
                    <>
                      <ActivityIndicator color="#fff" size="small" />
                      <Text style={styles.analyzeBtnText}>Analyzing with AI...</Text>
                    </>
                  ) : (
                    <>
                      <MaterialCommunityIcons name="brain" size={20} color="#fff" />
                      <Text style={styles.analyzeBtnText}>Run AI Analysis</Text>
                    </>
                  )}
                </LinearGradient>
              </Pressable>
            </LinearGradient>
          </View>
        ) : (
          <View style={styles.tabContent}>
            {activeTab === "overview" && <OverviewTab analysis={analysis} scan={scan} severityColor={severityColor} severityBg={severityBg} />}
            {activeTab === "fractures" && <FracturesTab analysis={analysis} />}
            {activeTab === "plating" && <PlatingTab analysis={analysis} />}
            {activeTab === "visualization" && <VisualizationTab analysis={analysis} />}
            {activeTab === "treatment" && <TreatmentTab analysis={analysis} />}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function DetailChip({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={styles.detailChip}>
      <Feather name={icon as any} size={13} color={Colors.primary} />
      <Text style={styles.detailChipText}>{label}</Text>
    </View>
  );
}

function OverviewTab({ analysis, scan, severityColor, severityBg }: any) {
  return (
    <View style={styles.tabSection}>
      <View style={[styles.severityBanner, { backgroundColor: severityBg, borderColor: severityColor + "40" }]}>
        <View style={[styles.severityDot, { backgroundColor: severityColor }]} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.severityLabel, { color: severityColor }]}>
            {analysis.severity.toUpperCase()} FRACTURE
          </Text>
          <Text style={styles.overallAssessment}>{analysis.overallAssessment}</Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        <MetricCard label="Fracture Sites" value={analysis.totalFractureSites} icon="map-pin" color={Colors.severe} />
        <MetricCard label="Plating Steps" value={analysis.platingSequence?.length || 0} icon="tool" color={Colors.moderate} />
        <MetricCard label="Surgical Time" value={analysis.estimatedSurgicalTime} icon="clock" color={Colors.primary} small />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Fractured Bones Summary</Text>
        {analysis.fracturedBones?.map((bone: any, i: number) => (
          <View key={i} style={styles.boneRow}>
            <View style={[styles.boneSeverityDot, { backgroundColor: bone.colorCode === "green" ? Colors.minor : bone.colorCode === "yellow" ? Colors.moderate : Colors.severe }]} />
            <Text style={styles.boneName}>{bone.boneName}</Text>
            <Text style={styles.boneType}>{bone.fractureType}</Text>
            <View style={[styles.boneSeverityPill, { backgroundColor: bone.colorCode === "green" ? Colors.minorBg : bone.colorCode === "yellow" ? Colors.moderateBg : Colors.severeBg }]}>
              <Text style={[styles.boneSeverityText, { color: bone.colorCode === "green" ? Colors.minor : bone.colorCode === "yellow" ? Colors.moderate : Colors.severe }]}>
                {bone.severity}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Analysis Info</Text>
        <InfoRow icon="calendar" label="Analyzed" value={new Date(analysis.analyzedAt).toLocaleDateString()} />
        <InfoRow icon="file" label="Scan Type" value={scan?.scanType || "CT"} />
        {scan?.patient && <InfoRow icon="user" label="Patient" value={scan.patient.fullName} />}
      </View>
    </View>
  );
}

function FracturesTab({ analysis }: any) {
  return (
    <View style={styles.tabSection}>
      <View style={styles.legendRow}>
        <LegendItem color={Colors.severe} label="Severe" />
        <LegendItem color={Colors.moderate} label="Moderate" />
        <LegendItem color={Colors.minor} label="Minor" />
      </View>
      {analysis.fracturedBones?.map((bone: any, i: number) => (
        <View key={i} style={styles.fractureCard}>
          <View style={styles.fractureCardHeader}>
            <View style={[styles.fractureSeverityBar, { backgroundColor: bone.colorCode === "green" ? Colors.minor : bone.colorCode === "yellow" ? Colors.moderate : Colors.severe }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.fractureBoneName}>{bone.boneName}</Text>
              <Text style={styles.fractureLocation}>{bone.location}</Text>
            </View>
            <View style={[styles.fractureSeverityBadge, { backgroundColor: bone.colorCode === "green" ? Colors.minorBg : bone.colorCode === "yellow" ? Colors.moderateBg : Colors.severeBg }]}>
              <Text style={[styles.fractureSeverityText, { color: bone.colorCode === "green" ? Colors.minor : bone.colorCode === "yellow" ? Colors.moderate : Colors.severe }]}>
                {bone.severity}
              </Text>
            </View>
          </View>
          <View style={styles.fractureMetrics}>
            <FractureMetric icon="maximize-2" label="Length" value={`${bone.fractureLength?.toFixed(1) || "N/A"}mm`} />
            <FractureMetric icon="layers" label="Type" value={bone.fractureType} />
            <FractureMetric icon="tool" label="Plates" value={`${bone.platesRequired || 1}`} />
            <FractureMetric icon="circle" label="Screws" value={`${bone.screwsRequired || 4}`} />
          </View>
          {bone.notes && <Text style={styles.fractureNotes}>{bone.notes}</Text>}
        </View>
      ))}
    </View>
  );
}

function PlatingTab({ analysis }: any) {
  return (
    <View style={styles.tabSection}>
      <View style={styles.card}>
        <View style={styles.platingHeaderRow}>
          <MaterialCommunityIcons name="timeline-clock" size={20} color={Colors.primary} />
          <Text style={styles.cardTitle}>Surgical Plating Sequence</Text>
        </View>
        <Text style={styles.platingSubtitle}>Follow this order for optimal structural stability</Text>
      </View>
      {analysis.platingSequence?.map((step: any, i: number) => (
        <View key={i} style={styles.platingStep}>
          <View style={styles.stepNumberCircle}>
            <Text style={styles.stepNumber}>{step.step}</Text>
          </View>
          {i < analysis.platingSequence.length - 1 && <View style={styles.stepConnector} />}
          <View style={styles.stepContent}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepBoneName}>{step.boneName}</Text>
              <View style={styles.stepTimePill}>
                <Feather name="clock" size={11} color={Colors.primary} />
                <Text style={styles.stepTimeText}>{step.estimatedTime}</Text>
              </View>
            </View>
            <View style={styles.plateTypePill}>
              <MaterialCommunityIcons name="screw-lag" size={14} color={Colors.accent} />
              <Text style={styles.plateTypeText}>{step.plateType}</Text>
            </View>
            <Text style={styles.stepRationale}>{step.rationale}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function VisualizationTab({ analysis }: any) {
  const svgWidth = SCREEN_WIDTH - 32;
  const svgHeight = 340;
  const bones = analysis.fracturedBones || [];

  const bonePositions: Record<string, any> = {
    "Frontal bone": { x: svgWidth / 2, y: 60, rx: 55, ry: 35 },
    "Nasal bones": { x: svgWidth / 2, y: 120, rx: 18, ry: 15 },
    "Naso-orbito-ethmoid": { x: svgWidth / 2, y: 110, rx: 30, ry: 18 },
    "Orbital floor": { x: svgWidth / 2 - 45, y: 120, rx: 28, ry: 14 },
    "Orbital": { x: svgWidth / 2 - 45, y: 120, rx: 28, ry: 14 },
    "Zygoma": { x: svgWidth / 2 - 65, y: 150, rx: 24, ry: 20 },
    "Zygomatic": { x: svgWidth / 2 - 65, y: 150, rx: 24, ry: 20 },
    "Maxilla": { x: svgWidth / 2, y: 165, rx: 40, ry: 22 },
    "Mandible": { x: svgWidth / 2, y: 240, rx: 60, ry: 30 },
    "Le Fort": { x: svgWidth / 2, y: 175, rx: 55, ry: 30 },
  };

  function getBonePosition(boneName: string) {
    for (const key of Object.keys(bonePositions)) {
      if (boneName.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(boneName.toLowerCase())) {
        return bonePositions[key];
      }
    }
    const idx = bones.findIndex((b: any) => b.boneName === boneName);
    return { x: (svgWidth / (bones.length + 1)) * (idx + 1), y: 100 + idx * 40, rx: 30, ry: 18 };
  }

  return (
    <View style={styles.tabSection}>
      <View style={styles.card}>
        <View style={styles.vizHeader}>
          <MaterialCommunityIcons name="head-scan" size={22} color={Colors.primary} />
          <Text style={styles.cardTitle}>3D Fracture Visualization</Text>
        </View>
        <Text style={styles.vizSubtitle}>Color-coded fracture severity map</Text>
      </View>

      <View style={styles.vizContainer}>
        <Svg width={svgWidth} height={svgHeight} style={styles.svg}>
          <Defs>
            <RadialGradient id="skull" cx="50%" cy="40%" r="60%">
              <Stop offset="0%" stopColor="#E8F0FF" />
              <Stop offset="100%" stopColor="#C5D5F0" />
            </RadialGradient>
          </Defs>

          <Ellipse cx={svgWidth / 2} cy={95} rx={75} ry={95} fill="url(#skull)" stroke="#B0C4DE" strokeWidth={1.5} />
          <Ellipse cx={svgWidth / 2} cy={240} rx={65} ry={35} fill="#DDE8F5" stroke="#B0C4DE" strokeWidth={1.5} />

          <SvgText x={svgWidth / 2} y={18} textAnchor="middle" fontSize={11} fill={Colors.textTertiary} fontFamily="Inter_500Medium">
            Anterior (Front) View
          </SvgText>

          {bones.map((bone: any, i: number) => {
            const pos = getBonePosition(bone.boneName);
            const color = bone.colorCode === "green" ? Colors.minor : bone.colorCode === "yellow" ? Colors.moderate : Colors.severe;
            return (
              <G key={i}>
                <Ellipse
                  cx={pos.x}
                  cy={pos.y}
                  rx={pos.rx}
                  ry={pos.ry}
                  fill={color + "40"}
                  stroke={color}
                  strokeWidth={2.5}
                  strokeDasharray={bone.severity === "severe" ? "none" : "4,2"}
                />
                <Circle cx={pos.x} cy={pos.y} r={5} fill={color} />
                <SvgText
                  x={pos.x}
                  y={pos.y - pos.ry - 6}
                  textAnchor="middle"
                  fontSize={9}
                  fill={color}
                  fontFamily="Inter_700Bold"
                >
                  {bone.boneName.split(" ")[0]}
                </SvgText>
              </G>
            );
          })}
        </Svg>

        <View style={styles.vizLegend}>
          <VizLegendItem color={Colors.severe} label="Severe fracture" />
          <VizLegendItem color={Colors.moderate} label="Moderate fracture" />
          <VizLegendItem color={Colors.minor} label="Minor fracture" />
          <VizLegendItem color={Colors.primary} label="Plate placement point" />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Plating Points</Text>
        <Text style={styles.vizNote}>
          {analysis.totalFractureSites} fracture sites identified requiring surgical plate fixation
        </Text>
        <View style={styles.platePointsGrid}>
          {bones.map((bone: any, i: number) => (
            <View key={i} style={[styles.platePoint, { borderColor: bone.colorCode === "green" ? Colors.minor : bone.colorCode === "yellow" ? Colors.moderate : Colors.severe }]}>
              <View style={[styles.platePointDot, { backgroundColor: bone.colorCode === "green" ? Colors.minor : bone.colorCode === "yellow" ? Colors.moderate : Colors.severe }]} />
              <Text style={styles.platePointName}>{bone.boneName}</Text>
              <Text style={styles.platePointPlates}>{bone.platesRequired}P · {bone.screwsRequired}S</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function TreatmentTab({ analysis }: any) {
  return (
    <View style={styles.tabSection}>
      <View style={[styles.card, { backgroundColor: Colors.primary + "08" }]}>
        <View style={styles.treatmentHeaderRow}>
          <MaterialCommunityIcons name="hospital-box" size={24} color={Colors.primary} />
          <Text style={styles.cardTitle}>Treatment Plan</Text>
        </View>
        <View style={styles.surgicalTimePill}>
          <Feather name="clock" size={16} color={Colors.primary} />
          <Text style={styles.surgicalTimeLabel}>Estimated Surgical Time</Text>
          <Text style={styles.surgicalTimeValue}>{analysis.estimatedSurgicalTime}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Pre-Operative Notes</Text>
        <Text style={styles.treatmentNote}>{analysis.preOperativeNotes}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Treatment Suggestions</Text>
        {analysis.treatmentSuggestions?.map((suggestion: string, i: number) => (
          <View key={i} style={styles.suggestionRow}>
            <View style={[styles.suggestionBullet, { backgroundColor: Colors.primary }]}>
              <Text style={styles.suggestionBulletText}>{i + 1}</Text>
            </View>
            <Text style={styles.suggestionText}>{suggestion}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Post-Operative Care</Text>
        <Text style={styles.treatmentNote}>{analysis.postOperativeNotes}</Text>
      </View>

      <View style={[styles.card, { backgroundColor: Colors.severeBg }]}>
        <View style={styles.alertRow}>
          <Feather name="alert-triangle" size={18} color={Colors.severe} />
          <Text style={styles.alertTitle}>Medical Disclaimer</Text>
        </View>
        <Text style={styles.alertText}>
          This AI-generated analysis is intended to assist qualified medical professionals. It does not replace clinical judgment. Always verify with imaging specialists before surgical intervention.
        </Text>
      </View>
    </View>
  );
}

function MetricCard({ label, value, icon, color, small }: any) {
  return (
    <View style={[styles.metricCard, { borderTopColor: color }]}>
      <Feather name={icon} size={18} color={color} />
      <Text style={[styles.metricValue, { color, fontSize: small ? 14 : 22 }]}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

function FractureMetric({ icon, label, value }: any) {
  return (
    <View style={styles.fractureMetric}>
      <Feather name={icon} size={13} color={Colors.textTertiary} />
      <Text style={styles.fractureMetricLabel}>{label}</Text>
      <Text style={styles.fractureMetricValue}>{value}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value }: any) {
  return (
    <View style={styles.infoRow}>
      <Feather name={icon} size={13} color={Colors.textTertiary} />
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function VizLegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.vizLegendItem}>
      <View style={[styles.vizLegendDot, { backgroundColor: color }]} />
      <Text style={styles.vizLegendLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingBottom: 0,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerInfo: { flex: 1 },
  headerTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  headerPatient: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.75)",
  },
  statusPill: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "capitalize",
  },
  tabBar: {
    marginHorizontal: -16,
  },
  tabBarContent: {
    paddingHorizontal: 16,
    gap: 4,
    paddingBottom: 0,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 8,
  },
  tabActive: {
    backgroundColor: "#fff",
  },
  tabText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.75)",
  },
  tabTextActive: {
    color: Colors.primary,
    fontFamily: "Inter_700Bold",
  },
  tabContent: {
    padding: 16,
  },
  loadingState: {
    paddingVertical: 80,
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  noAnalysis: {
    padding: 16,
  },
  noAnalysisCard: {
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noAnalysisTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  noAnalysisText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  scanDetails: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  detailChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primary + "10",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  detailChipText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
  },
  analyzeBtn: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    marginTop: 4,
  },
  analyzeBtnGradient: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  analyzeBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  tabSection: { gap: 14 },
  severityBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderWidth: 1.5,
  },
  severityDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  severityLabel: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  overallAssessment: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
    lineHeight: 22,
  },
  metricsRow: {
    flexDirection: "row",
    gap: 10,
  },
  metricCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    gap: 4,
    borderTopWidth: 3,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  metricValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  metricLabel: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    color: Colors.textTertiary,
    textAlign: "center",
  },
  card: {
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
  cardTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  boneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  boneSeverityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  boneName: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  boneType: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  boneSeverityPill: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  boneSeverityText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "capitalize",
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
    width: 80,
  },
  infoValue: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  fractureCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  fractureCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  fractureSeverityBar: {
    width: 4,
    height: "100%",
    borderRadius: 2,
    minHeight: 50,
  },
  fractureBoneName: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  fractureLocation: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  fractureSeverityBadge: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  fractureSeverityText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    textTransform: "capitalize",
  },
  fractureMetrics: {
    flexDirection: "row",
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 8,
    flexWrap: "wrap",
  },
  fractureMetric: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 4,
  },
  fractureMetricLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.textTertiary,
  },
  fractureMetricValue: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  fractureNotes: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    paddingHorizontal: 14,
    paddingBottom: 14,
    lineHeight: 18,
  },
  platingHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  platingSubtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  platingStep: {
    flexDirection: "row",
    gap: 14,
    position: "relative",
  },
  stepNumberCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
    flexShrink: 0,
  },
  stepNumber: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  stepConnector: {
    position: "absolute",
    left: 17,
    top: 36,
    width: 2,
    height: 50,
    backgroundColor: Colors.primary + "40",
    zIndex: 0,
  },
  stepContent: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    gap: 8,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 8,
  },
  stepHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  stepBoneName: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    flex: 1,
  },
  stepTimePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.primary + "10",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  stepTimeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  plateTypePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.accent + "12",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
  plateTypeText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: Colors.accent,
  },
  stepRationale: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  vizHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  vizSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  vizContainer: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 16,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  svg: {
    borderRadius: 12,
    backgroundColor: "#F8FBFF",
  },
  vizLegend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 12,
  },
  vizLegendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  vizLegendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  vizLegendLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  vizNote: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  platePointsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  platePoint: {
    borderRadius: 10,
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 2,
    flexDirection: "row",
    alignItems: "center",
  },
  platePointDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  platePointName: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  platePointPlates: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
    marginLeft: 4,
  },
  treatmentHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  surgicalTimePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.primary + "12",
    borderRadius: 12,
    padding: 12,
  },
  surgicalTimeLabel: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  surgicalTimeValue: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
  },
  treatmentNote: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  suggestionRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  suggestionBullet: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  suggestionBulletText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  suggestionText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
    lineHeight: 22,
  },
  alertRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  alertTitle: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    color: Colors.severe,
  },
  alertText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
