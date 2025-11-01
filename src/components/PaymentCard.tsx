import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

// 🔹 INTERFACE FLEXIBLE qui accepte les deux formats
interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod?: string;
  createdAt: string;
  transactionId?: string;
  
  // 🔹 FORMAT 1: Structure imbriquée (backend original)
  fee?: {
    feeType: string;
    child: {
      name: string;
      classGrade: string;
    };
  };
  
  // 🔹 FORMAT 2: Propriétés directes (nouveau format)
  childName?: string;
  feeType?: string;
  child?: {
    name: string;
    classGrade: string;
  };
}

interface PaymentCardProps {
  payment: Payment;
}

const PaymentCard: React.FC<PaymentCardProps> = ({ payment }) => {
  // 🔹 FONCTIONS pour normaliser l'affichage
  const getDisplayChildName = () => {
    return payment.childName || 
           payment.fee?.child.name || 
           payment.child?.name || 
           "Élève non spécifié";
  };

  const getDisplayFeeType = () => {
    return payment.feeType || 
           payment.fee?.feeType || 
           "Frais scolaire";
  };

  const getDisplayClassGrade = () => {
    return payment.fee?.child.classGrade || 
           payment.child?.classGrade || 
           "";
  };

  const getStatusColor = () => {
    switch (payment.status) {
      case "completed":
      case "paid":
        return "#4CAF50";
      case "pending":
        return "#FF9800";
      case "failed":
      case "cancelled":
        return "#F44336";
      default:
        return "#9E9E9E";
    }
  };

  const getStatusIcon = () => {
    switch (payment.status) {
      case "completed":
      case "paid":
        return "checkmark-circle";
      case "pending":
        return "time";
      case "failed":
        return "close-circle";
      case "cancelled":
        return "ban";
      default:
        return "help-circle";
    }
  };

  const getStatusText = () => {
    switch (payment.status) {
      case "completed":
      case "paid":
        return "Payé";
      case "pending":
        return "En attente";
      case "failed":
        return "Échoué";
      case "cancelled":
        return "Annulé";
      default:
        return payment.status;
    }
  };

  const statusColor = getStatusColor();
  const statusIcon = getStatusIcon();
  const statusText = getStatusText();
  
  const displayChildName = getDisplayChildName();
  const displayFeeType = getDisplayFeeType();
  const displayClassGrade = getDisplayClassGrade();

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.paymentInfo}>
          <Text style={styles.childName}>
            {displayChildName} - {displayFeeType}
          </Text>
          <Text style={styles.amount}>
            {payment.amount.toLocaleString('fr-FR')} {payment.currency}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${statusColor}15` }]}>
          <Ionicons name={statusIcon} size={14} color={statusColor} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {statusText}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.methodContainer}>
          {payment.paymentMethod && (
            <Text style={styles.method}>
              {formatPaymentMethod(payment.paymentMethod)}
            </Text>
          )}
          <Text style={styles.date}>
            {formatDate(payment.createdAt)}
          </Text>
          {payment.transactionId && (
            <Text style={styles.transactionId}>
              Ref: {payment.transactionId}
            </Text>
          )}
        </View>
        {displayClassGrade && (
          <Text style={styles.classGrade}>
            {displayClassGrade}
          </Text>
        )}
      </View>
    </View>
  );
};

// 🔹 FONCTIONS UTILITAIRES
const formatPaymentMethod = (method: string) => {
  const methodMap: { [key: string]: string } = {
    'mobile_money': 'Mobile Money',
    'mpesa': 'M-Pesa',
    'orange_money': 'Orange Money',
    'airtel_money': 'Airtel Money',
    'card': 'Carte bancaire',
    'bank_transfer': 'Virement bancaire'
  };
  return methodMap[method] || method;
};

const formatDate = (dateString: string) => {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch (error) {
    return dateString;
  }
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
  paymentInfo: {
    flex: 1,
    marginRight: 8,
  },
  childName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  amount: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2E7D32",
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
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  methodContainer: {
    flex: 1,
  },
  method: {
    fontSize: 12,
    color: "#666",
    marginBottom: 2,
    textTransform: "capitalize",
  },
  date: {
    fontSize: 12,
    color: "#999",
    marginBottom: 2,
  },
  transactionId: {
    fontSize: 10,
    color: "#999",
    fontFamily: 'monospace',
  },
  classGrade: {
    fontSize: 12,
    color: "#666",
    fontStyle: "italic",
  },
});

export default React.memo(PaymentCard);