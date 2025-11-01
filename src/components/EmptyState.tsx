// app/components/EmptyState.tsx
import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getTheme } from "../core/theme"; // Importation corrigée

type Props = {
  title?: string;
};

export const EmptyState: React.FC<Props> = ({ title = "Aucune donnée disponible" }) => {
  const AppTheme = getTheme(); // On récupère le thème actuel

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <Ionicons name="document-text-outline" size={64} color={AppTheme.colors.muted} />
      <Text
        style={{
          marginTop: 16,
          fontSize: 16,
          color: AppTheme.colors.muted,
          textAlign: "center",
        }}
      >
        {title}
      </Text>
    </View>
  );
};
export default EmptyState;
