import React from "react";
import { View, Text, TouchableOpacity, Image, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface School {
  name: string;
  email?: string;
}

interface Fee {
  id: string;
  amount: number;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue';
  description: string;
  feeType: string;
}

interface Child {
  id: string;
  name: string;
  classGrade: string;
  school: School;
  fees: Fee[];
}

interface ChildCardProps {
  child: Child;
  onPayPress: (child: Child) => void;
}

const ChildCard: React.FC<ChildCardProps> = ({ child, onPayPress }) => {
  const pendingFeesCount = child.fees?.length || 0;
  const totalPendingAmount = child.fees?.reduce((sum, fee) => sum + fee.amount, 0) || 0;
  const hasPendingFees = pendingFeesCount > 0;

  // Image par défaut
  const defaultImage = "https://images.pexels.com/photos/1462630/pexels-photo-1462630.jpeg?auto=compress&cs=tinysrgb&w=400";

  return (
    <View style={styles.card}>
      <Image source={{ uri: defaultImage }} style={styles.image} />
      
      <View style={styles.content}>
        <Text style={styles.name}>{child.name}</Text>
        <Text style={styles.school}>{child.school.name}</Text>
        <Text style={styles.classGrade}>{child.classGrade}</Text>
        
        <View style={styles.feesInfo}>
          <Ionicons 
            name={hasPendingFees ? "alert-circle" : "checkmark-circle"} 
            size={16} 
            color={hasPendingFees ? "#FFA726" : "#4CAF50"} 
          />
          <Text style={[
            styles.status, 
            { color: hasPendingFees ? "#FFA726" : "#4CAF50" }
          ]}>
            {hasPendingFees 
              ? `${pendingFeesCount} frais en attente` 
              : "À jour"
            }
          </Text>
        </View>

        {hasPendingFees && (
          <>
            <Text style={styles.amount}>
              {totalPendingAmount.toLocaleString()} CDF
            </Text>
            <TouchableOpacity 
              style={styles.payButton}
              onPress={() => onPayPress(child)}
            >
              <Ionicons name="card-outline" size={16} color="#fff" />
              <Text style={styles.payButtonText}>Payer maintenant</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 15,
    marginRight: 15,
    width: 280,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  image: {
    width: "100%",
    height: 140,
    borderRadius: 12,
    marginBottom: 12,
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  school: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  classGrade: {
    fontSize: 12,
    color: "#888",
    marginBottom: 8,
  },
  feesInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  status: {
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 4,
  },
  amount: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 8,
  },
  payButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2E7D32",
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  payButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
  },
});

export default React.memo(ChildCard);