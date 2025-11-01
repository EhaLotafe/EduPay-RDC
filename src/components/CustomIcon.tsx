// app/components/CustomIcon.tsx
import React from "react";
import { Ionicons } from "@expo/vector-icons";

// Définition explicite des types pour les props du composant
type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

type Props = {
  name: IoniconsName;
  size?: number;
  color?: string;
};

export const CustomIcon: React.FC<Props> = ({ name, size, color }) => {
  return (
    <Ionicons name={name} size={size} color={color} />
  );
};
export default CustomIcon;
