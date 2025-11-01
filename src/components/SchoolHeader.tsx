// app/components/SchoolHeader.tsx
import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function SchoolHeader({
  name,
  onOpenProfile,
  onOpenNotifications,
}: {
  name: string;
  onOpenProfile?: () => void;
  onOpenNotifications?: () => void;
}) {
  return (
    <View style={styles.row}>
      <View>
        <Text style={styles.title}>{name}</Text>
        <Text style={styles.subtitle}>Tableau de bord</Text>
      </View>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <TouchableOpacity onPress={onOpenNotifications} style={styles.icon}>
          <Ionicons name="notifications-outline" size={22} color="#333" />
        </TouchableOpacity>
        <TouchableOpacity onPress={onOpenProfile} style={styles.icon}>
          <Ionicons name="person-circle-outline" size={28} color="#333" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  title: { fontSize: 20, fontWeight: "700" },
  subtitle: { fontSize: 12, color: "#666" },
  icon: { marginLeft: 12 },
});
