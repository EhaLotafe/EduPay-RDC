// src/context/ParentContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { ParentProfile, Child, Fee, Payment } from '../types/parent';
import { parentService } from '../services/parent';
import Toast from 'react-native-toast-message';

interface ParentContextType {
  profile: ParentProfile | null;
  childrenList: Child[];
  fees: Fee[];
  payments: Payment[];
  loading: boolean;
  refreshData: () => Promise<void>;
  selectedChild: Child | null;
  setSelectedChild: (child: Child | null) => void;
  addChild: (childData: any) => Promise<Child>;
  createPayment: (paymentData: any) => Promise<Payment>;
}

const ParentContext = createContext<ParentContextType | undefined>(undefined);

interface ParentProviderProps {
  children: React.ReactNode;
}

export const ParentProvider: React.FC<ParentProviderProps> = ({ children }) => {
  const [profile, setProfile] = useState<ParentProfile | null>(null);
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedChild, setSelectedChild] = useState<Child | null>(null);
  const [loading, setLoading] = useState(true);

  // 🔹 Charger toutes les données du parent
  const refreshData = async () => {
    try {
      setLoading(true);
      
      // Charger les données en parallèle
      const [profileData, childrenData, paymentsData] = await Promise.all([
        parentService.getMyProfile(),
        parentService.getMyChildren(),
        parentService.getPaymentHistory()
      ]);

      setProfile(profileData);
      setChildrenList(childrenData);
      setPayments(paymentsData);

      // Extraire tous les frais de tous les enfants
      const allFees = childrenData.flatMap((child: Child) => 
        child.fees.map(fee => ({
          ...fee,
          childId: child.id,
          childName: child.name
        }))
      );
      setFees(allFees);
      
      // Sélectionner le premier enfant par défaut
      if (childrenData.length > 0 && !selectedChild) {
        setSelectedChild(childrenData[0]);
      }

    } catch (error: any) {
      console.error('Erreur chargement données parent:', error);
      
      let errorMessage = 'Erreur lors du chargement des données';
      if (error.response?.status === 401) {
        errorMessage = 'Session expirée, veuillez vous reconnecter';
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
    }
  };

  // 🔹 Ajouter un enfant
  const addChild = async (childData: any): Promise<Child> => {
  try {
    // Note: Tu devras peut-être créer cette méthode dans parentService
    // const newChild = await parentService.addChild(childData);
    
    // Pour l'instant, on simule l'ajout
    const newChild: Child = {
      id: `child-${Date.now()}`,
      name: childData.name,
      classGrade: childData.classGrade,
      school: childData.school,
      fees: []
    };

    setChildrenList(prev => [...prev, newChild]);
    
    Toast.show({
      type: 'success',
      text1: 'Enfant ajouté',
      text2: `${childData.name} a été ajouté avec succès`
    });

    return newChild; // 🔹 Retourne l'enfant créé

  } catch (error: any) {
    console.error('Erreur ajout enfant:', error);
    
    let errorMessage = 'Erreur lors de l\'ajout de l\'enfant';
    if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    }

    Toast.show({
      type: 'error',
      text1: 'Erreur',
      text2: errorMessage
    });
    
    throw error;
  }
};

// 🔹 CORRECTION : createPayment retourne Promise<Payment>
const createPayment = async (paymentData: any): Promise<Payment> => {
  try {
    const newPayment = await parentService.createPayment(paymentData);
    
    // Mettre à jour la liste des paiements
    setPayments(prev => [newPayment, ...prev]);
    
    // Mettre à jour le statut des frais si nécessaire
    if (paymentData.feeId) {
      setFees(prev => prev.map(fee => 
        fee.id === paymentData.feeId 
          ? { ...fee, status: 'paid' as const }
          : fee
      ));
      
      // Mettre à jour aussi dans childrenList
      setChildrenList(prev => prev.map(child => ({
        ...child,
        fees: child.fees.map(fee =>
          fee.id === paymentData.feeId
            ? { ...fee, status: 'paid' as const }
            : fee
        )
      })));
    }

    Toast.show({
      type: 'success',
      text1: 'Paiement effectué',
      text2: 'Votre paiement a été traité avec succès'
    });

    return newPayment; // 🔹 Retourne le paiement créé

  } catch (error: any) {
    console.error('Erreur création paiement:', error);
    
    let errorMessage = 'Erreur lors du paiement';
    if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    }

    Toast.show({
      type: 'error',
      text1: 'Erreur de paiement',
      text2: errorMessage
    });
    
    throw error;
  }
};
  // 🔹 Chargement initial
  useEffect(() => {
    refreshData();
  }, []);

  const value = {
    profile,
    childrenList,
    fees,
    payments,
    loading,
    refreshData,
    selectedChild,
    setSelectedChild,
    addChild,
    createPayment
  };

  return (
    <ParentContext.Provider value={value}>
      {children}
    </ParentContext.Provider>
  );
};

export const useParent = () => {
  const context = useContext(ParentContext);
  if (context === undefined) {
    throw new Error('useParent must be used within a ParentProvider');
  }
  return context;
};