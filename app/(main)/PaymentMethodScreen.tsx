import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
  SafeAreaView,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native"; 
import { Ionicons } from "@expo/vector-icons";
import api from "../../src/services/api";
import { useAuth } from "../../src/context/AuthContext";
import Toast from "react-native-toast-message";

// --- Types ---
interface ChildData {
  id: string; 
  name: string; 
  school: string; 
  classGrade: string;
  photo?: string;
}

interface FeeData {
  id: string;
  feeType: string;
  amount: number;
  currency: string;
  description?: string;
  dueDate?: string;
}

interface PaymentProvider {
  id: string;
  name: string;
  logo: string;
  color: string;
  status: "available" | "unavailable";
  fee: number;
  limit: number;
  currency: "CDF" | "USD";
}

interface SavedPaymentMethod {
  id: string;
  providerId: string;
  phoneNumber: string;
  lastUsed: string;
  isDefault: boolean;
}

interface RouteParams {
  child: ChildData;
  fee?: FeeData;
  amount?: number;
}

// 🔹 Définir les types de navigation
type RootStackParamList = {
  MobileMoneyPaymentScreen: {
    provider: string;
    amount: number;
    feeId?: string;
    childId: string;
    studentName: string;
    description: string;
  };
  // Ajouter d'autres écrans si nécessaire
};

export default function PaymentMethodScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();
  
  const { child, fee, amount } = route.params as RouteParams;
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [paymentData, setPaymentData] = useState({
    subtotal: 0,
    processingFee: 0,
    total: 0,
    currency: "CDF"
  });
  const [providers, setProviders] = useState<PaymentProvider[]>([]);
  const [savedMethods, setSavedMethods] = useState<SavedPaymentMethod[]>([]);

  // 🔹 Charger les fournisseurs disponibles
  const loadPaymentProviders = async () => {
    try {
      const response = await api.get('/payments/providers');
      setProviders(response.data);
      
      const availableProvider = response.data.find((p: PaymentProvider) => p.status === "available");
      if (availableProvider) {
        setSelectedProvider(availableProvider.id);
      }
    } catch (error) {
      console.error('Erreur chargement fournisseurs:', error);
      setProviders(getMockProviders());
      setSelectedProvider('mpesa');
    }
  };

  // 🔹 Charger les méthodes sauvegardées
  const loadSavedMethods = async () => {
    try {
      const response = await api.get('/payments/saved-methods');
      setSavedMethods(response.data);
    } catch (error) {
      console.error('Erreur chargement méthodes sauvegardées:', error);
    }
  };

  // 🔹 Calculer les frais de traitement
  const calculateProcessingFee = async (providerId: string, amount: number) => {
    if (!providerId) return;

    setCalculating(true);
    try {
      const response = await api.post('/payments/calculate-fee', {
        providerId,
        amount,
        currency: paymentData.currency
      });

      const { subtotal, processingFee, total } = response.data;
      setPaymentData(prev => ({
        ...prev,
        subtotal,
        processingFee,
        total
      }));

    } catch (error) {
      console.error('Erreur calcul frais:', error);
      const provider = providers.find(p => p.id === providerId);
      const processingFee = amount * ((provider?.fee || 0) / 100);
      setPaymentData(prev => ({
        ...prev,
        subtotal: amount,
        processingFee,
        total: amount + processingFee
      }));
    } finally {
      setCalculating(false);
    }
  };

  // 🔹 Initialisation
  useEffect(() => {
    loadPaymentProviders();
    loadSavedMethods();
  }, []);

  // 🔹 Recalculer quand le provider change
  useEffect(() => {
    if (selectedProvider && paymentData.subtotal > 0) {
      calculateProcessingFee(selectedProvider, paymentData.subtotal);
    }
  }, [selectedProvider]);

  // 🔹 Initialiser les données de paiement
  useEffect(() => {
    const initialAmount = fee ? fee.amount : (amount || 0);
    setPaymentData(prev => ({
      ...prev,
      subtotal: initialAmount,
      currency: fee?.currency || "CDF"
    }));

    if (selectedProvider) {
      calculateProcessingFee(selectedProvider, initialAmount);
    }
  }, [fee, amount]);

  // 🔹 Mock providers fallback
  const getMockProviders = (): PaymentProvider[] => [
    {
      id: "mpesa",
      name: "M-Pesa",
      logo: "https://upload.wikimedia.org/wikipedia/commons/1/15/M-PESA_LOGO-01.svg.png",
      color: "#00A651",
      status: "available",
      fee: 2,
      limit: 500000,
      currency: "CDF"
    },
    {
      id: "airtel_money",
      name: "Airtel Money",
      logo: "https://www.airtel.cd/sites/default/files/2020-08/airtel-money-logo.png",
      color: "#E60012",
      status: "available",
      fee: 1.5,
      limit: 300000,
      currency: "CDF"
    },
    {
      id: "orange_money",
      name: "Orange Money",
      logo: "https://logos-world.net/wp-content/uploads/2020/06/Orange-Logo.png",
      color: "#FF6600",
      status: "available",
      fee: 1.8,
      limit: 400000,
      currency: "CDF"
    },
  ];

  // 🔹 CORRECTION : Navigation typée
  const proceedToPayment = async () => {
    if (!selectedProvider) {
      Toast.show({
        type: 'error',
        text1: 'Sélection requise',
        text2: 'Veuillez sélectionner un fournisseur de paiement'
      });
      return;
    }

    if (paymentData.total <= 0) {
      Toast.show({
        type: 'error',
        text1: 'Montant invalide',
        text2: 'Le montant à payer doit être supérieur à 0'
      });
      return;
    }

    setLoading(true);

    try {
      // Vérifier la limite du fournisseur
      const provider = providers.find(p => p.id === selectedProvider);
      if (provider && paymentData.total > provider.limit) {
        Alert.alert(
          "Limite dépassée",
          `Le montant de ${paymentData.total.toLocaleString()} ${paymentData.currency} dépasse la limite de ${provider.limit.toLocaleString()} ${provider.currency} pour ${provider.name}. Veuillez choisir un autre moyen de paiement.`,
          [{ text: "OK" }]
        );
        setLoading(false);
        return;
      }

      // 🔹 CORRECTION : Navigation avec cast explicite
      // navigation.navigate('MobileMoneyPaymentScreen' as never, {
      //   provider: selectedProvider,
      //   amount: paymentData.total,
      //   feeId: fee?.id,
      //   childId: child.id,
      //   studentName: child.name,
      //   description: fee ? fee.feeType : 'Frais scolaire'
      // } as never);

    } catch (error) {
      console.error('Erreur initiation paiement:', error);
      Toast.show({
        type: 'error',
        text1: 'Erreur',
        text2: 'Impossible de procéder au paiement'
      });
    } finally {
      setLoading(false);
    }
  };

  // 🔹 Utiliser une méthode sauvegardée
  const useSavedMethod = (method: SavedPaymentMethod) => {
    setSelectedProvider(method.providerId);
    
    Toast.show({
      type: 'info',
      text1: 'Méthode sélectionnée',
      text2: `${method.phoneNumber} sera utilisé pour le paiement`
    });
  };

  // 🔹 Formater le montant
  const formatAmount = (amount: number) => {
    return `${amount.toLocaleString('fr-FR')} ${paymentData.currency}`;
  };

  // 🔹 Rendu du provider
  const renderProvider = (provider: PaymentProvider) => {
    const isSelected = selectedProvider === provider.id;
    const isAvailable = provider.status === "available";

    return (
      <TouchableOpacity
        key={provider.id}
        style={[
          styles.providerCard,
          {
            borderColor: isSelected ? provider.color : "#E0E0E0",
            borderWidth: isSelected ? 2 : 1,
            opacity: isAvailable ? 1 : 0.6
          },
        ]}
        onPress={() => isAvailable && setSelectedProvider(provider.id)}
        disabled={!isAvailable}
      >
        <Image source={{ uri: provider.logo }} style={styles.providerLogo} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.providerName}>{provider.name}</Text>
          <View style={styles.providerStatus}>
            <Ionicons 
              name={isAvailable ? "checkmark-circle" : "close-circle"} 
              size={12} 
              color={isAvailable ? "#27AE60" : "#E74C3C"} 
            />
            <Text style={[
              styles.providerStatusText,
              { color: isAvailable ? "#27AE60" : "#E74C3C" }
            ]}>
              {isAvailable ? "Disponible" : "Indisponible"}
            </Text>
          </View>
          <Text style={styles.providerDetails}>
            Limite: {provider.limit.toLocaleString()} {provider.currency} • Frais: {provider.fee}%
          </Text>
        </View>
        
        {isSelected ? (
          <Ionicons name="radio-button-on" size={24} color={provider.color} />
        ) : (
          <Ionicons name="radio-button-off" size={24} color="#CCCCCC" />
        )}
      </TouchableOpacity>
    );
  };

  // 🔹 Rendu méthode sauvegardée
  const renderSavedMethod = (method: SavedPaymentMethod) => {
    const provider = providers.find(p => p.id === method.providerId);
    
    return (
      <TouchableOpacity
        key={method.id}
        style={styles.savedMethodCard}
        onPress={() => useSavedMethod(method)}
      >
        {provider && (
          <Image source={{ uri: provider.logo }} style={styles.providerLogo} />
        )}
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={styles.providerName}>{provider?.name || 'Provider'}</Text>
          <Text style={styles.providerDetails}>{method.phoneNumber}</Text>
          <Text style={styles.providerStatusText}>
            Dernière utilisation : {method.lastUsed}
            {method.isDefault && " • Par défaut"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#999" />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* En-tête de l'écran */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Méthode de Paiement</Text>
          <Text style={styles.headerSubtitle}>Paiement pour : {child.name}</Text>
          {fee && (
            <Text style={styles.headerDescription}>{fee.feeType}</Text>
          )}
        </View>

        {/* Montant total */}
        <View style={styles.amountBox}>
          <Text style={styles.amountLabel}>Montant total à payer</Text>
          {calculating ? (
            <ActivityIndicator size="small" color="#2E7D32" style={styles.calculatingIndicator} />
          ) : (
            <Text style={styles.amountText}>
              {formatAmount(paymentData.total)}
            </Text>
          )}
        </View>

        {/* Providers */}
        <Text style={styles.sectionTitle}>
          Choisissez votre fournisseur Mobile Money
        </Text>
        {providers.map(renderProvider)}

        {/* Résumé du paiement */}
        <Text style={styles.sectionTitle}>Détail du paiement</Text>
        <View style={styles.summaryBox}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryItemText}>Sous-total</Text>
            <Text style={styles.summaryItemText}>
              {formatAmount(paymentData.subtotal)}
            </Text>
          </View>
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryItemText}>
              Frais de traitement {selectedProvider && `(${providers.find(p => p.id === selectedProvider)?.fee}%)`}
            </Text>
            <Text style={styles.summaryItemText}>
              {formatAmount(paymentData.processingFee)}
            </Text>
          </View>
          
          <View style={styles.summarySeparator} />
          
          <View style={styles.summaryRowTotal}>
            <Text style={styles.summaryTotalText}>Total</Text>
            <Text style={[styles.summaryTotalText, { color: "#2E7D32" }]}>
              {formatAmount(paymentData.total)}
            </Text>
          </View>
        </View>

        {/* Méthodes sauvegardées */}
        {savedMethods.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Méthodes sauvegardées</Text>
            {savedMethods.map(renderSavedMethod)}
          </>
        )}

        {/* Notice de sécurité */}
        <View style={styles.noticeBox}>
          <Ionicons name="lock-closed" size={18} color="#2E7D32" />
          <Text style={styles.noticeText}>
            Toutes les transactions sont sécurisées et chiffrées. Vos informations 
            bancaires ne sont jamais stockées sur nos serveurs.
          </Text>
        </View>
        
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Bouton continuer */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.button,
            { 
              backgroundColor: selectedProvider ? "#2E7D32" : "#CCCCCC",
              opacity: (selectedProvider && !calculating && !loading) ? 1 : 0.6
            },
          ]}
          disabled={!selectedProvider || calculating || loading}
          onPress={proceedToPayment}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="lock-closed" size={18} color="#fff" />
              <Text style={styles.buttonText}>
                Payer {formatAmount(paymentData.total)}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
      
      <Toast />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#F8FAF9" 
  },
  scrollContent: { 
    padding: 16 
  },
  header: {
    alignItems: 'center',
    paddingVertical: 16,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A237E',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 4,
  },
  headerDescription: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '500',
    marginTop: 2,
  },
  amountBox: {
    backgroundColor: "#E8F5E9",
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#C8E6C9'
  },
  amountLabel: { 
    fontSize: 14, 
    color: "#2E7D32",
    fontWeight: '500',
    marginBottom: 4,
  },
  amountText: { 
    fontSize: 28, 
    fontWeight: "700", 
    color: "#2E7D32" 
  },
  calculatingIndicator: {
    marginVertical: 8,
  },
  sectionTitle: { 
    fontSize: 16, 
    fontWeight: "700", 
    marginVertical: 16, 
    color: "#1A237E" 
  },
  providerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  providerLogo: { 
    width: 40, 
    height: 40, 
    borderRadius: 8, 
    resizeMode: 'contain' 
  },
  providerName: { 
    fontSize: 16, 
    fontWeight: "600", 
    color: '#1A237E',
    marginBottom: 2,
  },
  providerStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  providerStatusText: { 
    fontSize: 12, 
    marginLeft: 4,
  },
  providerDetails: { 
    fontSize: 12, 
    color: "#666",
  },
  summaryBox: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  summaryItemText: { 
    fontSize: 14, 
    color: '#555' 
  },
  summarySeparator: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 8,
  },
  summaryRowTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  summaryTotalText: { 
    fontSize: 16, 
    fontWeight: "700", 
    color: '#1A237E' 
  },
  savedMethodCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  noticeBox: {
    backgroundColor: "#F0F4FF",
    padding: 16,
    borderRadius: 12,
    marginVertical: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#2E7D32',
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  noticeText: { 
    fontSize: 13, 
    color: "#333", 
    marginLeft: 12, 
    flex: 1,
    lineHeight: 18,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderColor: "#E0E0E0",
    backgroundColor: "#fff",
    paddingBottom: 25,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonText: { 
    color: "#fff", 
    fontWeight: "700", 
    fontSize: 16 
  },
});