// app/components/StatCard.tsx
import React from "react";
import { View, Text, StyleSheet } from "react-native";

type Props = {
  title: string;
  value: string | number;
  subtitle?: string;
  color?: string;
};

export default function StatCard({ title, value, subtitle, color = "#2E7D32" }: Props) {
  return (
    <View style={[styles.card, { borderLeftColor: color }]}>
      <Text style={styles.title}>{title}</Text>
      <Text style={[styles.value, { color }]}>{value}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 14,
    backgroundColor: "#fff",
    borderRadius: 12,
    marginHorizontal: 6,
    marginVertical: 6,
    borderLeftWidth: 6,
    elevation: 2,
  },
  title: { fontSize: 12, color: "#666" },
  value: { fontSize: 20, fontWeight: "700", marginTop: 6 },
  subtitle: { fontSize: 12, color: "#999", marginTop: 6 },
});
