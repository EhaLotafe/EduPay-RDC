import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import Toast from "react-native-toast-message";
import { Ionicons } from "@expo/vector-icons";

import api from "../../src/services/api";
import { useAuth } from "../../src/context/AuthContext";

// Types pour les paiements
interface PaymentHistory {
  id: string;
  childName: string;
  childPhoto?: string | null;
  feeType: string;
  amount: number;
  currency: string;
  status: "completed" | "pending" | "failed" | "cancelled";
  provider: string;
  date: string;
  transactionId: string;
  childId?: string;
  feeId?: string;
  schoolName?: string;
}

export default function PaymentHistoryScreen({ navigation }: any) {
  const { user } = useAuth();
  
  const [payments, setPayments] = useState<PaymentHistory[]>([]);
  const [filteredPayments, setFilteredPayments] = useState<PaymentHistory[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  // 🔹 Charger l'historique des paiements
  const loadPayments = async (pageNum = 1, isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else if (pageNum === 1) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }

    try {
      const response = await api.get('/payments/history', {
        params: {
          page: pageNum,
          limit: 10,
          search: search || undefined
        }
      });

      const { payments: paymentData, total, currentPage, totalPages } = response.data;

      // Transformer les données de l'API
      const formattedPayments: PaymentHistory[] = paymentData.map((payment: any) => ({
        id: payment.id,
        childName: payment.child?.name || 'Enfant non spécifié',
        childPhoto: payment.child?.photo || null,
        feeType: payment.fee?.feeType || 'Frais scolaire',
        amount: payment.amount,
        currency: payment.currency,
        status: mapPaymentStatus(payment.status),
        provider: payment.paymentMethod || 'Mobile Money',
        date: formatDate(payment.createdAt),
        transactionId: payment.transactionId || payment.id,
        childId: payment.childId,
        feeId: payment.feeId,
        schoolName: payment.school?.name
      }));

      if (pageNum === 1) {
        setPayments(formattedPayments);
        setFilteredPayments(formattedPayments);
      } else {
        setPayments(prev => [...prev, ...formattedPayments]);
        setFilteredPayments(prev => [...prev, ...formattedPayments]);
      }

      setTotalCount(total);
      setHasMore(currentPage < totalPages);

    } catch (error: any) {
      console.error('Erreur chargement historique paiements:', error);
      
      let errorMessage = "Erreur lors du chargement de l'historique";
      if (error.response?.status === 401) {
        errorMessage = "Session expirée, veuillez vous reconnecter";
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }

      Toast.show({
        type: 'error',
        text1: 'Erreur',
        text2: errorMessage
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  // 🔹 Mapper les statuts de paiement
  const mapPaymentStatus = (apiStatus: string): PaymentHistory['status'] => {
    const statusMap: { [key: string]: PaymentHistory['status'] } = {
      'COMPLETED': 'completed',
      'PENDING': 'pending',
      'FAILED': 'failed',
      'CANCELLED': 'cancelled',
      'SUCCESS': 'completed',
      'ERROR': 'failed'
    };
    return statusMap[apiStatus] || 'pending';
  };

  // 🔹 Formater la date
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // 🔹 Formater le montant
  const formatAmount = (amount: number, currency: string): string => {
    return `${amount.toLocaleString('fr-FR')} ${currency}`;
  };

  // 🔹 Recherche
  useEffect(() => {
    const delaySearch = setTimeout(() => {
      if (search) {
        const query = search.toLowerCase();
        const filtered = payments.filter(
          payment =>
            payment.childName.toLowerCase().includes(query) ||
            payment.feeType.toLowerCase().includes(query) ||
            payment.transactionId.toLowerCase().includes(query) ||
            formatAmount(payment.amount, payment.currency).toLowerCase().includes(query)
        );
        setFilteredPayments(filtered);
      } else {
        setFilteredPayments(payments);
      }
    }, 300);

    return () => clearTimeout(delaySearch);
  }, [search, payments]);

  // 🔹 Refresh
  const onRefresh = useCallback(() => {
    if (refreshing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPage(1);
    loadPayments(1, true);
  }, [refreshing]);

  // 🔹 Charger plus
  const loadMore = () => {
    if (loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setPage(nextPage);
    loadPayments(nextPage);
  };

  // 🔹 Actions sur les paiements
  const handleViewReceipt = async (payment: PaymentHistory) => {
    try {
      Toast.show({
        type: 'info',
        text1: 'Téléchargement',
        text2: 'Génération du reçu...'
      });

      const response = await api.get(`/payments/${payment.id}/receipt`, {
        responseType: 'blob'
      });

      // Ici vous pouvez gérer l'ouverture ou le téléchargement du PDF
      // Pour l'instant on simule avec une alerte
      Alert.alert(
        "Reçu de paiement",
        `Reçu pour ${payment.childName}\nMontant: ${formatAmount(payment.amount, payment.currency)}\nTransaction: ${payment.transactionId}`,
        [{ text: "OK" }]
      );

    } catch (error) {
      console.error('Erreur génération reçu:', error);
      Toast.show({
        type: 'error',
        text1: 'Erreur',
        text2: 'Impossible de générer le reçu'
      });
    }
  };

  const handleDownloadPdf = async (payment: PaymentHistory) => {
    try {
      Toast.show({
        type: 'info',
        text1: 'Téléchargement',
        text2: 'Préparation du PDF...'
      });

      // Simuler le téléchargement
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      Toast.show({
        type: 'success',
        text1: 'PDF téléchargé',
        text2: `Reçu sauvegardé pour ${payment.childName}`
      });

    } catch (error) {
      console.error('Erreur téléchargement PDF:', error);
      Toast.show({
        type: 'error',
        text1: 'Erreur',
        text2: 'Impossible de télécharger le PDF'
      });
    }
  };

  const handleReportIssue = (payment: PaymentHistory) => {
    Alert.alert(
      "Signaler un problème",
      `Problème avec le paiement ${payment.transactionId} pour ${payment.childName}`,
      [
        { text: "Annuler", style: "cancel" },
        { 
          text: "Signaler", 
          onPress: async () => {
            try {
              await api.post('/payments/report-issue', {
                paymentId: payment.id,
                transactionId: payment.transactionId,
                issue: `Problème signalé pour le paiement ${payment.transactionId}`
              });

              Toast.show({
                type: 'success',
                text1: 'Problème signalé',
                text2: 'Notre équipe va examiner votre demande'
              });

            } catch (error) {
              console.error('Erreur signalement problème:', error);
              Toast.show({
                type: 'error',
                text1: 'Erreur',
                text2: 'Impossible de signaler le problème'
              });
            }
          }
        },
      ]
    );
  };

  const handleRetryPayment = (payment: PaymentHistory) => {
    if (payment.status === 'failed') {
      navigation.navigate('PaymentMethodScreen', {
        feeId: payment.feeId,
        childId: payment.childId,
        amount: payment.amount,
        retryPayment: true
      });
    }
  };

  // 🔹 Chargement initial
  useEffect(() => {
    loadPayments(1);
  }, []);

  // 🔹 Composant de carte de paiement
  const PaymentCard = ({ payment, onViewReceipt, onDownloadPdf, onReportIssue, onRetry }: any) => {
    const getStatusColor = (status: PaymentHistory['status']) => {
      switch (status) {
        case 'completed': return '#27AE60';
        case 'pending': return '#F39C12';
        case 'failed': return '#E74C3C';
        case 'cancelled': return '#95A5A6';
        default: return '#95A5A6';
      }
    };

    const getStatusIcon = (status: PaymentHistory['status']) => {
      switch (status) {
        case 'completed': return 'checkmark-circle';
        case 'pending': return 'time';
        case 'failed': return 'close-circle';
        case 'cancelled': return 'ban';
        default: return 'help-circle';
      }
    };

    return (
      <View style={styles.paymentCard}>
        <View style={styles.cardHeader}>
          <View style={styles.childInfo}>
            {payment.childPhoto ? (
              <Image source={{ uri: payment.childPhoto }} style={styles.childImage} />
            ) : (
              <View style={[styles.childImage, styles.childImagePlaceholder]}>
                <Ionicons name="person" size={20} color="#666" />
              </View>
            )}
            <View>
              <Text style={styles.childName}>{payment.childName}</Text>
              <Text style={styles.feeType}>{payment.feeType}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(payment.status) + '20' }]}>
            <Ionicons 
              name={getStatusIcon(payment.status) as any} 
              size={14} 
              color={getStatusColor(payment.status)} 
            />
            <Text style={[styles.statusText, { color: getStatusColor(payment.status) }]}>
              {payment.status === 'completed' ? 'Payé' : 
               payment.status === 'pending' ? 'En attente' :
               payment.status === 'failed' ? 'Échoué' : 'Annulé'}
            </Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.amountRow}>
            <Text style={styles.amount}>
              {formatAmount(payment.amount, payment.currency)}
            </Text>
            <Text style={styles.provider}>{payment.provider}</Text>
          </View>
          
          <View style={styles.transactionInfo}>
            <Text style={styles.transactionId}>ID: {payment.transactionId}</Text>
            <Text style={styles.date}>{payment.date}</Text>
          </View>

          {payment.schoolName && (
            <Text style={styles.schoolName}>{payment.schoolName}</Text>
          )}
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={onViewReceipt}
          >
            <Ionicons name="receipt-outline" size={16} color="#2E7D32" />
            <Text style={[styles.actionText, { color: '#2E7D32' }]}>Reçu</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={onDownloadPdf}
          >
            <Ionicons name="download-outline" size={16} color="#2E86DE" />
            <Text style={[styles.actionText, { color: '#2E86DE' }]}>PDF</Text>
          </TouchableOpacity>

          {payment.status === 'failed' && (
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={onRetry}
            >
              <Ionicons name="refresh-outline" size={16} color="#E67E22" />
              <Text style={[styles.actionText, { color: '#E67E22' }]}>Réessayer</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={onReportIssue}
          >
            <Ionicons name="flag-outline" size={16} color="#E74C3C" />
            <Text style={[styles.actionText, { color: '#E74C3C' }]}>Signaler</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // 🔹 Composant de chargement
  const SkeletonCard = () => (
    <View style={[styles.paymentCard, styles.skeletonCard]}>
      <View style={styles.skeletonHeader}>
        <View style={styles.skeletonAvatar} />
        <View style={styles.skeletonText}>
          <View style={styles.skeletonLine} />
          <View style={[styles.skeletonLine, styles.skeletonShort]} />
        </View>
      </View>
      <View style={styles.skeletonBody}>
        <View style={styles.skeletonLine} />
        <View style={[styles.skeletonLine, styles.skeletonMedium]} />
      </View>
    </View>
  );

  // 🔹 Composant état vide
  const EmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="card-outline" size={60} color="#E0E0E0" />
      <Text style={styles.emptyTitle}>Aucun paiement</Text>
      <Text style={styles.emptySubtitle}>
        {search ? "Aucun paiement ne correspond à votre recherche" : "Vous n'avez effectué aucun paiement pour le moment"}
      </Text>
      {search ? (
        <TouchableOpacity 
          style={styles.clearSearchButton}
          onPress={() => setSearch('')}
        >
          <Text style={styles.clearSearchText}>Effacer la recherche</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity 
          style={styles.browseFeesButton}
          onPress={() => navigation.navigate('DashboardScreen')}
        >
          <Ionicons name="school-outline" size={16} color="#fff" />
          <Text style={styles.browseFeesText}>Parcourir les frais</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1A237E" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Historique des paiements</Text>
        <View style={styles.headerRight}>
          <Text style={styles.paymentCount}>{totalCount} paiement(s)</Text>
        </View>
      </View>

      {/* Barre de recherche */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher un paiement..."
          placeholderTextColor="#999"
          style={styles.searchInput}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={20} color="#999" />
          </TouchableOpacity>
        )}
      </View>

      {/* Liste des paiements */}
      {loading && page === 1 ? (
        <FlatList
          data={[1, 2, 3, 4, 5]}
          keyExtractor={(item) => item.toString()}
          renderItem={() => <SkeletonCard />}
          contentContainerStyle={styles.listContent}
        />
      ) : filteredPayments.length === 0 ? (
        <EmptyState />
      ) : (
        <FlatList
          data={filteredPayments}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <PaymentCard
              payment={item}
              onViewReceipt={() => handleViewReceipt(item)}
              onDownloadPdf={() => handleDownloadPdf(item)}
              onReportIssue={() => handleReportIssue(item)}
              onRetry={() => handleRetryPayment(item)}
            />
          )}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh}
              tintColor="#2E7D32"
            />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator size="small" color="#2E7D32" style={styles.loader} />
            ) : hasMore ? (
              <TouchableOpacity style={styles.loadMoreButton} onPress={loadMore}>
                <Text style={styles.loadMoreText}>Charger plus</Text>
              </TouchableOpacity>
            ) : payments.length > 5 ? (
              <Text style={styles.endOfList}>Fin de l'historique</Text>
            ) : null
          }
          contentContainerStyle={styles.listContent}
        />
      )}
      
      <Toast />
    </SafeAreaView>
  );
}

// 🔹 Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAF9",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginLeft: 12,
    color: "#1A237E",
    flex: 1,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  paymentCount: {
    fontSize: 12,
    color: "#666",
    fontWeight: '500',
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: "#333",
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
  },
  paymentCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  childInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  childImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  childImagePlaceholder: {
    backgroundColor: "#F5F5F5",
    justifyContent: 'center',
    alignItems: 'center',
  },
  childName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1A237E",
  },
  feeType: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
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
  cardBody: {
    marginBottom: 12,
  },
  amountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  amount: {
    fontSize: 18,
    fontWeight: "700",
    color: "#2E7D32",
  },
  provider: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  transactionInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  transactionId: {
    fontSize: 12,
    color: "#999",
    fontFamily: 'monospace',
  },
  date: {
    fontSize: 12,
    color: "#999",
  },
  schoolName: {
    fontSize: 12,
    color: "#666",
    fontStyle: 'italic',
    marginTop: 4,
  },
  cardActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f5f5f5',
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    gap: 4,
  },
  actionText: {
    fontSize: 12,
    fontWeight: "600",
  },
  // Skeleton styles
  skeletonCard: {
    opacity: 0.7,
  },
  skeletonHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  skeletonAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E0E0E0",
    marginRight: 12,
  },
  skeletonText: {
    flex: 1,
  },
  skeletonLine: {
    height: 12,
    backgroundColor: "#E0E0E0",
    borderRadius: 6,
    marginBottom: 6,
  },
  skeletonShort: {
    width: '60%',
  },
  skeletonMedium: {
    width: '80%',
  },
  skeletonBody: {
    marginBottom: 12,
  },
  // Empty state styles
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    marginTop: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  clearSearchButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
  },
  clearSearchText: {
    color: "#666",
    fontWeight: "600",
  },
  browseFeesButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: "#2E7D32",
    borderRadius: 8,
    gap: 8,
  },
  browseFeesText: {
    color: "#fff",
    fontWeight: "600",
  },
  loader: {
    marginVertical: 16,
  },
  loadMoreButton: {
    padding: 12,
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    marginVertical: 8,
  },
  loadMoreText: {
    color: '#2E7D32',
    fontWeight: '600',
  },
  endOfList: {
    textAlign: 'center',
    color: '#999',
    fontSize: 12,
    marginVertical: 16,
  },
});

// Ajouter l'import manquant pour Image
import { Image } from 'react-native';