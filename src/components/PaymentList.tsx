import React from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import PaymentCard from "./PaymentCard";

// 🔹 INTERFACE UNIFIÉE avec toutes les propriétés possibles
interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod?: string;
  createdAt: string;
  transactionId?: string;
  
  // 🔹 PROPRIÉTÉS FLEXIBLES pour compatibilité
  // Option 1: Structure imbriquée (ancienne)
  fee?: {
    id?: string;
    feeType: string;
    child: {
      id?: string;
      name: string;
      classGrade: string;
    };
  };
  
  // Option 2: Propriétés directes (nouvelle)
  childName?: string;
  feeType?: string;
  child?: {
    name: string;
    classGrade: string;
  };
}

interface PaymentListProps {
  payments: Payment[];
  title?: string;
}

const PaymentList: React.FC<PaymentListProps> = ({ 
  payments, 
  title = "Historique des paiements" 
}) => {
  // 🔹 FONCTION pour normaliser les données de paiement
  const normalizePayment = (payment: Payment) => {
    // Si les données viennent de la nouvelle structure (propriétés directes)
    if (payment.childName || payment.feeType) {
      return {
        ...payment,
        childName: payment.childName || payment.child?.name,
        feeType: payment.feeType || payment.fee?.feeType
      };
    }
    
    // Si les données viennent de l'ancienne structure (fee imbriqué)
    if (payment.fee) {
      return {
        ...payment,
        childName: payment.fee.child.name,
        feeType: payment.fee.feeType
      };
    }
    
    // Fallback
    return {
      ...payment,
      childName: "Élève non spécifié",
      feeType: "Frais scolaire"
    };
  };

  const normalizedPayments = payments.map(normalizePayment);

  if (normalizedPayments.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Aucun paiement effectué</Text>
        <Text style={styles.emptySubtext}>
          Vos paiements apparaitront ici
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {title} ({normalizedPayments.length})
      </Text>
      <FlatList
        data={normalizedPayments}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <PaymentCard payment={item} />}
        scrollEnabled={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
    marginBottom: 12,
  },
  emptyContainer: {
    alignItems: "center",
    padding: 40,
    backgroundColor: "#fff",
    borderRadius: 16,
  },
  emptyText: {
    fontSize: 16,
    color: "#666",
    fontWeight: "500",
  },
  emptySubtext: {
    fontSize: 14,
    color: "#999",
    marginTop: 4,
    textAlign: "center",
  },
});

export default React.memo(PaymentList);