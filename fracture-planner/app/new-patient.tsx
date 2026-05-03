import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useApi } from "@/hooks/useApi";
import { Colors } from "@/constants/colors";
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

const GENDERS = ["Male", "Female", "Other"];

export default function NewPatientScreen() {
  const insets = useSafeAreaInsets();
  const { apiFetch } = useApi();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [dob, setDob] = useState("");
  const [contact, setContact] = useState("");
  const [medHistory, setMedHistory] = useState("");
  const [injuryDate, setInjuryDate] = useState("");
  const [injuryMechanism, setInjuryMechanism] = useState("");
  const [loading, setLoading] = useState(false);

  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function handleCreate() {
    if (!fullName.trim()) {
      Alert.alert("Required", "Patient full name is required");
      return;
    }
    try {
      setLoading(true);
      await apiFetch("/patients", {
        method: "POST",
        body: JSON.stringify({
          fullName: fullName.trim(),
          age: age ? parseInt(age, 10) : undefined,
          gender: gender || undefined,
          dateOfBirth: dob || undefined,
          contactNumber: contact || undefined,
          medicalHistory: medHistory || undefined,
          injuryDate: injuryDate || undefined,
          injuryMechanism: injuryMechanism || undefined,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.dismiss();
    } catch (e: any) {
      Alert.alert("Error", e.message || "Could not create patient");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <View style={styles.sheetHeader}>
        <View style={styles.grabber} />
        <View style={styles.headerRow}>
          <Text style={styles.title}>New Patient</Text>
          <Pressable style={styles.closeBtn} onPress={() => router.dismiss()}>
            <Feather name="x" size={20} color={Colors.textSecondary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 20 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SectionLabel label="PATIENT INFORMATION" />
        <Field label="Full Name *" icon="user" value={fullName} onChangeText={setFullName} placeholder="Enter patient full name" />
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Field label="Age" icon="calendar" value={age} onChangeText={setAge} placeholder="Age" keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Gender</Text>
            <View style={styles.genderRow}>
              {GENDERS.map(g => (
                <Pressable
                  key={g}
                  style={[styles.genderBtn, gender === g && styles.genderBtnSelected]}
                  onPress={() => { setGender(g); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.genderBtnText, gender === g && styles.genderBtnTextSelected]}>{g}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
        <Field label="Date of Birth" icon="calendar" value={dob} onChangeText={setDob} placeholder="DD/MM/YYYY" />
        <Field label="Contact Number" icon="phone" value={contact} onChangeText={setContact} placeholder="+1 (555) 000-0000" keyboardType="phone-pad" />

        <SectionLabel label="MEDICAL INFORMATION" />
        <TextArea label="Medical History" value={medHistory} onChangeText={setMedHistory} placeholder="Previous surgeries, allergies, medications..." />
        <Field label="Date of Injury" icon="calendar" value={injuryDate} onChangeText={setInjuryDate} placeholder="DD/MM/YYYY" />

        <Text style={styles.label}>Injury Mechanism</Text>
        <View style={styles.mechanismRow}>
          {["Motor Vehicle", "Fall", "Assault", "Sports", "Other"].map(m => (
            <Pressable
              key={m}
              style={[styles.mechanismBtn, injuryMechanism === m && styles.mechanismBtnSelected]}
              onPress={() => { setInjuryMechanism(m); Haptics.selectionAsync(); }}
            >
              <Text style={[styles.mechanismBtnText, injuryMechanism === m && styles.mechanismBtnTextSelected]}>{m}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          style={({ pressed }) => [styles.createBtn, { opacity: pressed || loading ? 0.85 : 1 }]}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.createBtnText}>Create Patient Record</Text>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}

function SectionLabel({ label }: { label: string }) {
  return <Text style={styles.sectionLabel}>{label}</Text>;
}

function Field({ label, icon, value, onChangeText, placeholder, keyboardType, autoCapitalize }: any) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputContainer}>
        <Feather name={icon} size={16} color={Colors.textTertiary} style={{ marginRight: 10 }} />
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={Colors.textTertiary}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType || "default"}
          autoCapitalize={autoCapitalize || "words"}
        />
      </View>
    </View>
  );
}

function TextArea({ label, value, onChangeText, placeholder }: any) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.textArea}
        placeholder={placeholder}
        placeholderTextColor={Colors.textTertiary}
        value={value}
        onChangeText={onChangeText}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheetHeader: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 4,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: 20,
    gap: 10,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
    letterSpacing: 0.8,
    marginTop: 8,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  fieldGroup: {},
  label: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 7,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 48,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
  },
  textArea: {
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
    minHeight: 80,
  },
  genderRow: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  genderBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  genderBtnSelected: {
    backgroundColor: Colors.primary + "15",
    borderColor: Colors.primary,
  },
  genderBtnText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  genderBtnTextSelected: {
    color: Colors.primary,
    fontFamily: "Inter_600SemiBold",
  },
  mechanismRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  mechanismBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  mechanismBtnSelected: {
    backgroundColor: Colors.accent + "15",
    borderColor: Colors.accent,
  },
  mechanismBtnText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  mechanismBtnTextSelected: {
    color: Colors.accent,
    fontFamily: "Inter_600SemiBold",
  },
  createBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  createBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
});
