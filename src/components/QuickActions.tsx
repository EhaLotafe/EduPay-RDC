// app/components/QuickActions.tsx
import React from "react";
import { View, TouchableOpacity, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type Action = { key: string; label: string; icon: string; onPress: () => void };

export default function QuickActions({ actions }: { actions: Action[] }) {
  return (
    <View style={styles.row}>
      {actions.map((a) => (
        <TouchableOpacity key={a.key} style={styles.action} onPress={a.onPress}>
          <View style={styles.iconWrap}>
            <Ionicons name={a.icon as any} size={22} color="#fff" />
          </View>
          <Text style={styles.label}>{a.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", marginVertical: 8 },
  action: { alignItems: "center", width: 80 },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#2E7D32",
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
  },
  label: { marginTop: 8, fontSize: 12, textAlign: "center", color: "#333" },
});
