import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface Fee {
  id: string;
  amount: number;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue';
  description: string;
  feeType: string;
  child?: {
    name: string;
  };
}

interface FeeCardProps {
  fee: Fee;
  onPayPress: (fee: Fee) => void;
}

const FeeCard: React.FC<FeeCardProps> = ({ fee, onPayPress }) => {
  const dueDate = new Date(fee.dueDate);
  const isOverdue = dueDate < new Date();
  const formattedDate = dueDate.toLocaleDateString('fr-FR');

  // CORRECTION : Utiliser des noms d'icônes valides de Ionicons
  const getStatusInfo = () => {
    if (fee.status === 'paid') return { 
      color: "#4CAF50", 
      text: "Payé", 
      icon: "checkmark-circle" as const // ← 'as const' pour le typage
    };
    if (isOverdue) return { 
      color: "#F44336", 
      text: "En retard", 
      icon: "alert-circle" as const 
    };
    return { 
      color: "#FF9800", 
      text: "En attente", 
      icon: "time" as const // ← 'time' au lieu de 'time-outline'
    };
  };

  const statusInfo = getStatusInfo();

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.feeInfo}>
          <Text style={styles.feeType}>{fee.feeType}</Text>
          {fee.child && (
            <Text style={styles.childName}>• {fee.child.name}</Text>
          )}
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${statusInfo.color}15` }]}>
          <Ionicons name={statusInfo.icon} size={14} color={statusInfo.color} />
          <Text style={[styles.statusText, { color: statusInfo.color }]}>
            {statusInfo.text}
          </Text>
        </View>
      </View>

      <Text style={styles.description} numberOfLines={2}>
        {fee.description || `Frais de ${fee.feeType.toLowerCase()}`}
      </Text>

      <View style={styles.footer}>
        <View style={styles.amountContainer}>
          <Text style={styles.amount}>{fee.amount.toLocaleString()} CDF</Text>
          <Text style={styles.dueDate}>Échéance: {formattedDate}</Text>
        </View>
        
        {fee.status !== 'paid' && (
          <TouchableOpacity 
            style={[
              styles.payButton, 
              { backgroundColor: isOverdue ? "#F44336" : "#2E7D32" }
            ]}
            onPress={() => onPayPress(fee)}
          >
            <Ionicons name="card" size={16} color="#fff" /> {/* ← 'card' au lieu de 'card-outline' */}
            <Text style={styles.payButtonText}>
              {isOverdue ? "Régulariser" : "Payer"}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  feeInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    flexWrap: "wrap",
  },
  feeType: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    textTransform: "capitalize",
  },
  childName: {
    fontSize: 14,
    color: "#666",
    marginLeft: 6,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  description: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
    lineHeight: 18,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  amountContainer: {
    flex: 1,
  },
  amount: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2E7D32",
  },
  dueDate: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  payButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  payButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 12,
  },
});

export default React.memo(FeeCard);