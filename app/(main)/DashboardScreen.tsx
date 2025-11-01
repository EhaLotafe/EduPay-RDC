import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
  RefreshControl,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useNavigation, NavigationProp } from "@react-navigation/native";
import * as Animatable from "react-native-animatable";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/context/AuthContext";
import { useParent } from "../../src/context/ParentContext";
import ChildList from "../../src/components/ChildList";
import FeeCard from "../../src/components/FeeCard";
import PaymentList from "../../src/components/PaymentList";
import { Child, Payment } from "../../src/types/parent";

// --- Types pour la navigation ---
type RootStackParamList = {
  PaymentMethodScreen: { child: Child; fee?: any };
  AddChildScreen: undefined;
  Alertes: undefined;
  Profil: undefined;
  PaymentHistoryScreen: undefined;
};

// --- Écran principal ---
export default function DashboardScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { user, logout } = useAuth();
  const { 
    profile, 
    childrenList, 
    fees, 
    payments, 
    loading, 
    refreshData 
  } = useParent();
  
  const [refreshing, setRefreshing] = useState(false);
  const handleViewPaymentHistory = () => {
  navigation.navigate('PaymentHistoryScreen');
};

  const parentName = profile?.name || user?.name || user?.email || "Cher Parent";

  // --- Rafraîchir les données ---
  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  // --- Navigation vers l'écran de paiement ---
  const handlePayNow = (child: Child, fee?: any) => {
    navigation.navigate("PaymentMethodScreen", {
      child: child,
      fee: fee || "general",
    });
  };

  // --- Handler spécifique pour ChildList ---
  const handleChildPress = (child: Child) => {
    handlePayNow(child);
  };

  // --- Calcul du solde total ---
  const calculateTotalBalance = () => {
  // Somme de tous les frais en statut "pending" ou "overdue"
  return fees
    .filter(fee => fee.status === 'pending' || fee.status === 'overdue')
    .reduce((total, fee) => total + fee.amount, 0);
};

const totalBalance = calculateTotalBalance();
const hasPendingFees = fees.some(fee => fee.status === 'pending');
const overdueFees = fees.filter(fee => fee.status === 'overdue');

  // --- Déconnexion ---
  const handleLogout = () => {
    Alert.alert(
      "Déconnexion",
      "Êtes-vous sûr de vouloir vous déconnecter ?",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Oui", onPress: logout },
      ]
    );
  };

  // --- Navigation vers le profil ---
  const handleProfilePress = () => {
    navigation.navigate("Profil");
  };

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.loadingText}>Chargement de vos données...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2E7D32"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animatable.View animation="fadeInDown" style={styles.header}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.subtitle}>Bonjour,</Text>
              <Text style={styles.title}>{parentName}</Text>
              <Text style={styles.childrenCount}>
                {childrenList.length} enfant(s) scolarisé(s)
              </Text>
            </View>
            <View style={styles.icons}>
              <TouchableOpacity
                style={styles.iconBox}
                onPress={() => navigation.navigate("Alertes")}
              >
                <Ionicons name="notifications-outline" size={22} color="#333" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBox}
                onPress={handleProfilePress}
              >
                <Ionicons name="person-circle-outline" size={22} color="#333" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.iconBox, styles.logoutButton]}
                onPress={handleLogout}
              >
                <Ionicons name="log-out-outline" size={22} color="#D32F2F" />
              </TouchableOpacity>
            </View>
          </View>
        </Animatable.View>

        {/* Solde total */}
        <Animatable.View animation="fadeInUp" style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <View>
              <Text style={styles.balanceLabel}>Solde total à payer</Text>
              <Text style={styles.balanceAmount}>
                {totalBalance.toLocaleString()} CDF
              </Text>
              <Text style={styles.balanceSubtitle}>
                {fees.length} frais en attente
              </Text>
            </View>
            <View style={styles.balanceIcon}>
              <Ionicons name="wallet-outline" size={32} color="#E8F5E9" />
            </View>
          </View>
          
          <View style={styles.balanceActions}>
            <TouchableOpacity
              style={styles.addChildButton}
              onPress={() => navigation.navigate("AddChildScreen")}
            >
              <Ionicons name="add-circle" size={18} color="#fff" />
              <Text style={styles.addChildButtonText}>Ajouter un enfant</Text>
            </TouchableOpacity>
            
            {payments.length > 0 && (
              <TouchableOpacity
                style={styles.historyButton}
                onPress={handleViewPaymentHistory}
              >
                <Ionicons name="time-outline" size={16} color="#2E7D32" />
                <Text style={styles.historyButtonText}>Voir historique</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animatable.View>

        {/* Liste des enfants */}
        <View style={styles.section}>
          {/* Handler spécifique pour ChildList */}
          {/* <ChildList 
            children={childrenList}
            onChildPress={handleChildPress}
          /> */}
        </View>

        {/* Liste des frais en attente */}
        {hasPendingFees && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Paiements en attente ({fees.length})
              </Text>
              <TouchableOpacity 
                style={styles.seeAllButton}
                onPress={() => {/* Naviguer vers liste complète des frais */}}
              >
                <Text style={styles.seeAllText}>Voir tout</Text>
                <Ionicons name="chevron-forward" size={16} color="#2E7D32" />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={fees.slice(0, 5)}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <FeeCard
                  fee={item}
                  onPayPress={() => {
                    const child = childrenList.find(c => 
                      c.fees?.some(f => f.id === item.id)
                    );
                    if (child) {
                      handlePayNow(child, item);
                    }
                  }}
                />
              )}
              scrollEnabled={false}
              ListFooterComponent={
                fees.length > 5 ? (
                  <TouchableOpacity 
                    style={styles.moreFeesButton}
                    onPress={() => {/* Naviguer vers liste complète */}}
                  >
                    <Text style={styles.moreFeesText}>
                      Voir les {fees.length - 5} autres frais...
                    </Text>
                  </TouchableOpacity>
                ) : null
              }
            />
          </View>
        )}

        {/* Historique récent des paiements */}
        {payments.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Derniers paiements
              </Text>
              <TouchableOpacity 
                style={styles.seeAllButton}
                onPress={handleViewPaymentHistory}
              >
                <Text style={styles.seeAllText}>Voir tout</Text>
                <Ionicons name="chevron-forward" size={16} color="#2E7D32" />
              </TouchableOpacity>
            </View>
            
            <PaymentList 
              payments={payments.slice(0, 3)}
              title=""
            />
          </View>
        )}

        {/* État vide amélioré */}
        {!loading && childrenList.length === 0 && (
          <Animatable.View 
            animation="fadeInUp" 
            delay={300}
            style={styles.emptyDashboard}
          >
            <View style={styles.emptyIllustration}>
              <Ionicons name="school-outline" size={80} color="#E0E0E0" />
            </View>
            <Text style={styles.emptyTitle}>Bienvenue sur EduPay !</Text>
            <Text style={styles.emptyDescription}>
              Commencez par ajouter votre premier enfant pour gérer ses frais scolaires
            </Text>
            <TouchableOpacity
              style={styles.emptyActionButton}
              onPress={() => navigation.navigate("AddChildScreen")}
            >
              <Ionicons name="person-add" size={20} color="#fff" />
              <Text style={styles.emptyActionText}>Ajouter mon premier enfant</Text>
            </TouchableOpacity>
          </Animatable.View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// --- Styles ---
const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#F8FAF9" 
  },
  loadingContainer: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center",
    backgroundColor: "#F8FAF9"
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#666"
  },
  header: {
    backgroundColor: "#fff",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    marginBottom: 16,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  subtitle: { 
    fontSize: 14, 
    color: "#666",
    marginBottom: 2,
  },
  title: { 
    fontSize: 24, 
    fontWeight: "bold", 
    color: "#1A237E",
    marginBottom: 4,
  },
  childrenCount: {
    fontSize: 13,
    color: "#666",
    fontWeight: "500",
  },
  icons: { 
    flexDirection: "row",
    gap: 8,
  },
  iconBox: {
    backgroundColor: "#F0F4FF",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E3F2FD",
  },
  logoutButton: {
    backgroundColor: "#FFEBEE",
    borderColor: "#FFCDD2",
  },
  balanceCard: {
    backgroundColor: "#2E7D32",
    marginHorizontal: 20,
    padding: 24,
    borderRadius: 20,
    elevation: 8,
    shadowColor: "#2E7D32",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    marginBottom: 24,
  },
  balanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  balanceLabel: { 
    fontSize: 16, 
    color: "#E8F5E9", 
    fontWeight: "500",
    marginBottom: 4,
  },
  balanceAmount: { 
    fontSize: 32, 
    fontWeight: "bold", 
    color: "#fff", 
    marginBottom: 4,
  },
  balanceSubtitle: { 
    fontSize: 14, 
    color: "#C8E6C9", 
    fontWeight: "500",
  },
  balanceIcon: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    padding: 8,
    borderRadius: 12,
  },
  balanceActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  addChildButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  addChildButtonText: { 
    color: "#fff", 
    fontWeight: "600", 
    fontSize: 14 
  },
  historyButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 6,
  },
  historyButtonText: {
    color: "#2E7D32",
    fontWeight: "600",
    fontSize: 14,
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: { 
    fontSize: 18, 
    fontWeight: "700", 
    color: "#1A237E" 
  },
  seeAllButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  seeAllText: {
    fontSize: 14,
    color: "#2E7D32",
    fontWeight: "600",
  },
  moreFeesButton: {
    alignItems: "center",
    padding: 16,
    backgroundColor: "#F5F5F5",
    borderRadius: 12,
    marginTop: 8,
  },
  moreFeesText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  emptyDashboard: {
    alignItems: "center",
    padding: 40,
    marginHorizontal: 20,
    backgroundColor: "#fff",
    borderRadius: 20,
    marginTop: 20,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  emptyIllustration: {
    padding: 20,
    backgroundColor: "#F5F5F5",
    borderRadius: 40,
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
    textAlign: "center",
  },
  emptyDescription: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  emptyActionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2E7D32",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
    elevation: 4,
    shadowColor: "#2E7D32",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  emptyActionText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
});