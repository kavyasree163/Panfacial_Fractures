import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  RefreshControl,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useApi } from "@/hooks/useApi";
import { Colors } from "@/constants/colors";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";

export default function PatientsScreen() {
  const insets = useSafeAreaInsets();
  const { apiFetch } = useApi();
  const [search, setSearch] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: patients = [], isLoading, refetch } = useQuery({
    queryKey: ["patients"],
    queryFn: () => apiFetch("/patients"),
  });

  const filtered = patients.filter((p: any) =>
    p.fullName.toLowerCase().includes(search.toLowerCase()) ||
    p.patientId.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark]}
        style={[styles.header, { paddingTop: topPad + 16 }]}
      >
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Patients</Text>
          <Pressable
            style={styles.addBtn}
            onPress={() => router.push("/new-patient")}
          >
            <Feather name="plus" size={22} color="#fff" />
          </Pressable>
        </View>
        <View style={styles.searchContainer}>
          <Feather name="search" size={16} color={Colors.textTertiary} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search patients..."
            placeholderTextColor={Colors.textTertiary}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")}>
              <Feather name="x-circle" size={16} color={Colors.textTertiary} />
            </Pressable>
          )}
        </View>
      </LinearGradient>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.primary} />}
        scrollEnabled={!!filtered.length}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            {search ? (
              <>
                <Feather name="search" size={44} color={Colors.textTertiary} />
                <Text style={styles.emptyTitle}>No results</Text>
                <Text style={styles.emptySubtext}>No patients match "{search}"</Text>
              </>
            ) : (
              <>
                <MaterialCommunityIcons name="account-group-outline" size={56} color={Colors.textTertiary} />
                <Text style={styles.emptyTitle}>No patients yet</Text>
                <Text style={styles.emptySubtext}>Add your first patient to start planning</Text>
                <Pressable style={styles.emptyAddBtn} onPress={() => router.push("/new-patient")}>
                  <Text style={styles.emptyAddBtnText}>Add Patient</Text>
                </Pressable>
              </>
            )}
          </View>
        )}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.patientCard, { opacity: pressed ? 0.95 : 1 }]}
            onPress={() => router.push(`/patient/${item.id}`)}
          >
            <View style={styles.patientAvatar}>
              <Text style={styles.patientAvatarText}>{item.fullName[0]}</Text>
            </View>
            <View style={styles.patientInfo}>
              <Text style={styles.patientName}>{item.fullName}</Text>
              <Text style={styles.patientId}>{item.patientId}</Text>
              <View style={styles.patientMeta}>
                {item.age ? <MetaTag icon="user" label={`${item.age}y`} /> : null}
                {item.gender ? <MetaTag icon="activity" label={item.gender} /> : null}
                {item.injuryMechanism ? <MetaTag icon="alert-triangle" label={item.injuryMechanism.slice(0, 20)} /> : null}
              </View>
            </View>
            <View style={styles.patientRight}>
              <View style={[styles.scanBadge, { backgroundColor: item.scanCount > 0 ? Colors.primary + "15" : Colors.borderLight }]}>
                <MaterialCommunityIcons name="head-scan" size={14} color={item.scanCount > 0 ? Colors.primary : Colors.textTertiary} />
                <Text style={[styles.scanCount, { color: item.scanCount > 0 ? Colors.primary : Colors.textTertiary }]}>
                  {item.scanCount}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={Colors.textTertiary} style={{ marginTop: 8 }} />
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

function MetaTag({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={styles.metaTag}>
      <Feather name={icon as any} size={10} color={Colors.textTertiary} />
      <Text style={styles.metaLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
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
  emptyAddBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  emptyAddBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  patientCard: {
    flexDirection: "row",
    alignItems: "flex-start",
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
  patientAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primary + "20",
    alignItems: "center",
    justifyContent: "center",
  },
  patientAvatarText: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
  },
  patientInfo: {
    flex: 1,
    gap: 2,
  },
  patientName: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  patientId: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
    marginBottom: 6,
  },
  patientMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  metaTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  metaLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  patientRight: {
    alignItems: "center",
  },
  scanBadge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
    gap: 4,
  },
  scanCount: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
  },
});
