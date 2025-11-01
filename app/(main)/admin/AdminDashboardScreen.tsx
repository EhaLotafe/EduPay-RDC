import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../../src/navigation/types"; // ce fichier sera créé juste après

// 🧩 Typage des props de navigation
type AdminDashboardScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, "AdminDashboard">;
};

// 🧩 Typage des entités
type School = {
  id: string;
  name: string;
  email: string;
  approved: boolean;
};

type Parent = {
  id: string;
  name: string;
  phone: string;
  verified: boolean;
};

type Payment = {
  id: string;
  amount: number;
  date: string;
};

const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({ navigation }) => {
  // 🧠 State typé
  const [data, setData] = useState<{
    schools: School[];
    parents: Parent[];
    payments: Payment[];
  }>({
    schools: [],
    parents: [],
    payments: []
  });

  // ✅ Gestion de la validation d'une école
  const handleApproveSchool = (schoolId: string) => {
    console.log("Validation école :", schoolId);
  };

  // ✅ Gestion de la vérification d’un parent
  const handleVerifyParent = (parentId: string) => {
    console.log("Vérification parent :", parentId);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Tableau de bord administrateur</Text>

      {/* === ÉCOLES === */}
      <Text style={styles.sectionTitle}>📚 Écoles à valider</Text>
      {data.schools.length === 0 ? (
        <Text style={styles.emptyText}>Aucune école à afficher</Text>
      ) : (
        data.schools.map((school) => (
          <View key={school.id} style={styles.card}>
            <Text style={styles.cardText}>{school.name}</Text>
            <Text>{school.email}</Text>
            {!school.approved && (
              <TouchableOpacity
                style={styles.approveButton}
                onPress={() => handleApproveSchool(school.id)}
              >
                <Text style={styles.buttonText}>Approuver</Text>
              </TouchableOpacity>
            )}
          </View>
        ))
      )}

      {/* === PARENTS === */}
      <Text style={styles.sectionTitle}>👪 Parents inscrits</Text>
      {data.parents.length === 0 ? (
        <Text style={styles.emptyText}>Aucun parent à afficher</Text>
      ) : (
        data.parents.map((parent) => (
          <View key={parent.id} style={styles.card}>
            <Text style={styles.cardText}>{parent.name}</Text>
            <Text>{parent.phone}</Text>
            <TouchableOpacity
              style={[
                styles.verifyButton,
                { backgroundColor: parent.verified ? "green" : "orange" }
              ]}
              onPress={() => handleVerifyParent(parent.id)}
            >
              <Text style={styles.buttonText}>
                {parent.verified ? "Vérifié" : "Vérifier"}
              </Text>
            </TouchableOpacity>
          </View>
        ))
      )}

      {/* === PAIEMENTS === */}
      <Text style={styles.sectionTitle}>💰 Paiements récents</Text>
      {data.payments.length === 0 ? (
        <Text style={styles.emptyText}>Aucun paiement enregistré</Text>
      ) : (
        data.payments.map((payment) => (
          <View key={payment.id} style={styles.card}>
            <Text>{`Montant: ${payment.amount} CDF`}</Text>
            <Text>{`Date: ${payment.date}`}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
};

// 🎨 Styles
const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: 10, color: "#333" },
  sectionTitle: { fontSize: 18, fontWeight: "600", marginTop: 20 },
  emptyText: { color: "#888", fontStyle: "italic", marginVertical: 5 },
  card: {
    backgroundColor: "#f9f9f9",
    padding: 10,
    borderRadius: 8,
    marginVertical: 5
  },
  cardText: { fontSize: 16, fontWeight: "500" },
  approveButton: {
    backgroundColor: "green",
    padding: 8,
    borderRadius: 5,
    marginTop: 5
  },
  verifyButton: {
    padding: 8,
    borderRadius: 5,
    marginTop: 5
  },
  buttonText: { color: "#fff", textAlign: "center" }
});

export default AdminDashboardScreen;
