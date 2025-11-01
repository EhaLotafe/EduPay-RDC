// app/components/FeesList.tsx
import React from "react";
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from "react-native";

type Fee = {
  id: string;
  childName: string;
  feeType: string;
  amount: number;
  currency: string;
  status: string;
  dueDate?: string;
};

export default function FeesList({ data, onPressItem }: { data: Fee[]; onPressItem?: (f: Fee) => void }) {
  return (
    <FlatList
      data={data}
      keyExtractor={(i) => i.id}
      renderItem={({ item }) => (
        <TouchableOpacity onPress={() => onPressItem?.(item)} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.childName} · {item.feeType}</Text>
            <Text style={styles.meta}>{item.dueDate || ""}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={[styles.amount, item.status === "paid" ? styles.paid : styles.pending]}>
              {item.amount.toLocaleString()} {item.currency}
            </Text>
            <Text style={styles.status}>{item.status === "paid" ? "Payé" : item.status === "overdue" ? "En retard" : "En attente"}</Text>
          </View>
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: "#fff",
    padding: 12,
    marginVertical: 6,
    borderRadius: 12,
    flexDirection: "row",
    elevation: 1,
  },
  name: { fontWeight: "600", fontSize: 14, color: "#222" },
  meta: { fontSize: 12, color: "#888", marginTop: 4 },
  amount: { fontWeight: "700", fontSize: 14 },
  paid: { color: "#16A34A" },
  pending: { color: "#F59E0B" },
  status: { fontSize: 12, color: "#666", marginTop: 6 },
});
