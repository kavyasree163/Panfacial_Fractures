import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useApi } from "@/hooks/useApi";
import { Colors } from "@/constants/colors";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

const SCAN_TYPES = ["CT", "MRI", "DICOM", "X-Ray", "3D"];

export default function UploadScreen() {
  const insets = useSafeAreaInsets();
  const { apiFetch } = useApi();
  const queryClient = useQueryClient();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [scanType, setScanType] = useState("CT");
  const [notes, setNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState<{ name: string; data: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: patients = [] } = useQuery({
    queryKey: ["patients"],
    queryFn: () => apiFetch("/patients"),
  });

  async function pickFile() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        base64: true,
        quality: 0.7,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const name = asset.uri.split("/").pop() || "scan.jpg";
        setSelectedFile({ name, data: asset.base64 || "" });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch (e) {
      Alert.alert("Error", "Could not pick file");
    }
  }

  async function handleUpload() {
    if (!selectedPatientId) {
      Alert.alert("Required", "Please select a patient");
      return;
    }
    if (!selectedFile) {
      Alert.alert("Required", "Please select a scan file");
      return;
    }
    try {
      setUploading(true);
      const scan = await apiFetch("/scans/upload", {
        method: "POST",
        body: JSON.stringify({
          patientId: selectedPatientId,
          scanType,
          fileName: selectedFile.name,
          fileData: selectedFile.data,
          notes,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        "Scan Uploaded",
        "Your scan has been uploaded. Would you like to run AI analysis now?",
        [
          { text: "Later", style: "cancel", onPress: () => router.push("/(tabs)/records") },
          { text: "Analyze Now", onPress: () => router.push(`/scan/${scan.id}`) },
        ]
      );
      setSelectedFile(null);
      setNotes("");
    } catch (e: any) {
      Alert.alert("Upload Failed", e.message);
    } finally {
      setUploading(false);
    }
  }

  const selectedPatient = patients.find((p: any) => p.id === selectedPatientId);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: Colors.background }}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <LinearGradient
        colors={[Colors.accent, "#FF4500"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: topPad + 16 }]}
      >
        <MaterialCommunityIcons name="upload-network" size={32} color="rgba(255,255,255,0.9)" />
        <Text style={styles.headerTitle}>Upload Scan</Text>
        <Text style={styles.headerSubtitle}>Upload CT, MRI, DICOM, or 3D facial imaging</Text>
      </LinearGradient>

      <View style={styles.content}>
        <Section title="Select Patient" icon="user">
          {patients.length === 0 ? (
            <Pressable style={styles.noPatientBtn} onPress={() => router.push("/new-patient")}>
              <Feather name="plus-circle" size={18} color={Colors.primary} />
              <Text style={styles.noPatientText}>Add a patient first</Text>
            </Pressable>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
              {patients.map((p: any) => (
                <Pressable
                  key={p.id}
                  style={[styles.patientChip, selectedPatientId === p.id && styles.patientChipSelected]}
                  onPress={() => { setSelectedPatientId(p.id); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.patientChipName, selectedPatientId === p.id && styles.patientChipNameSelected]}>
                    {p.fullName}
                  </Text>
                  <Text style={[styles.patientChipId, selectedPatientId === p.id && { color: "rgba(255,255,255,0.8)" }]}>
                    {p.patientId}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </Section>

        <Section title="Scan Type" icon="layers">
          <View style={styles.scanTypesRow}>
            {SCAN_TYPES.map((type) => (
              <Pressable
                key={type}
                style={[styles.scanTypeBtn, scanType === type && styles.scanTypeBtnSelected]}
                onPress={() => { setScanType(type); Haptics.selectionAsync(); }}
              >
                <Text style={[styles.scanTypeBtnText, scanType === type && styles.scanTypeBtnTextSelected]}>
                  {type}
                </Text>
              </Pressable>
            ))}
          </View>
        </Section>

        <Section title="Scan File" icon="file">
          <Pressable style={styles.filePickerBtn} onPress={pickFile}>
            {selectedFile ? (
              <View style={styles.fileSelected}>
                <View style={styles.fileIconContainer}>
                  <Feather name="file-text" size={24} color={Colors.primary} />
                </View>
                <View style={styles.fileInfo}>
                  <Text style={styles.fileName} numberOfLines={1}>{selectedFile.name}</Text>
                  <Text style={styles.fileStatus}>Ready to upload</Text>
                </View>
                <Pressable onPress={() => setSelectedFile(null)}>
                  <Feather name="x-circle" size={20} color={Colors.textTertiary} />
                </Pressable>
              </View>
            ) : (
              <View style={styles.filePickerContent}>
                <View style={styles.uploadIconContainer}>
                  <Feather name="upload-cloud" size={36} color={Colors.primary} />
                </View>
                <Text style={styles.filePickerTitle}>Select Scan File</Text>
                <Text style={styles.filePickerSubtitle}>CT, MRI, DICOM, X-Ray, or 3D imaging</Text>
              </View>
            )}
          </Pressable>
        </Section>

        <Section title="Clinical Notes" icon="edit-2">
          <TextInput
            style={styles.notesInput}
            placeholder="Add clinical observations, injury details, pre-operative notes..."
            placeholderTextColor={Colors.textTertiary}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </Section>

        <Pressable
          style={({ pressed }) => [styles.uploadBtn, { opacity: pressed || uploading ? 0.85 : 1 }]}
          onPress={handleUpload}
          disabled={uploading}
        >
          <LinearGradient
            colors={[Colors.accent, "#FF4500"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.uploadBtnGradient}
          >
            {uploading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Feather name="upload-cloud" size={20} color="#fff" />
                <Text style={styles.uploadBtnText}>Upload Scan</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>

        <View style={{ height: 120 }} />
      </View>
    </ScrollView>
  );
}

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Feather name={icon as any} size={16} color={Colors.primary} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 24,
    paddingBottom: 28,
    alignItems: "center",
    gap: 8,
  },
  headerTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  headerSubtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
  },
  content: {
    padding: 20,
    gap: 20,
  },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 18,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  noPatientBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.primary + "10",
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
  },
  noPatientText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
  },
  patientChip: {
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: 14,
    padding: 12,
    marginRight: 10,
    minWidth: 120,
    borderWidth: 2,
    borderColor: "transparent",
  },
  patientChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primaryDark,
  },
  patientChipName: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  patientChipNameSelected: {
    color: "#fff",
  },
  patientChipId: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textTertiary,
    marginTop: 2,
  },
  scanTypesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 12,
  },
  scanTypeBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 2,
    borderColor: "transparent",
  },
  scanTypeBtnSelected: {
    backgroundColor: Colors.primary + "15",
    borderColor: Colors.primary,
  },
  scanTypeBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
  },
  scanTypeBtnTextSelected: {
    color: Colors.primary,
  },
  filePickerBtn: {
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
    overflow: "hidden",
  },
  filePickerContent: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 8,
  },
  uploadIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: Colors.primary + "12",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  filePickerTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  filePickerSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  fileSelected: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
  },
  fileIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.primary + "12",
    alignItems: "center",
    justifyContent: "center",
  },
  fileInfo: { flex: 1 },
  fileName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  fileStatus: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.minor,
  },
  notesInput: {
    marginTop: 10,
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
    minHeight: 100,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  uploadBtn: {
    borderRadius: 16,
    overflow: "hidden",
  },
  uploadBtnGradient: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  uploadBtnText: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
});
