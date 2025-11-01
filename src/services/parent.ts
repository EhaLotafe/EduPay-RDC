// src/services/parent.ts
import api from './api';

export const parentService = {
  // Récupérer les enfants du parent connecté
  getMyChildren: async (): Promise<any[]> => {
    const response = await api.get('/children');
    return response.data;
  },

  // Récupérer le profil du parent
  getMyProfile: async (): Promise<any> => {
    const response = await api.get('/parents/me');
    return response.data;
  },

  // Historique des paiements
  getPaymentHistory: async (): Promise<any[]> => {
    const response = await api.get('/payments/me');
    return response.data;
  },

  // Créer un paiement
  createPayment: async (paymentData: any): Promise<any> => {
    const response = await api.post('/payments', paymentData);
    return response.data;
  },

  // 🔹 AJOUT: Ajouter un enfant (si ton backend le supporte)
  addChild: async (childData: any): Promise<any> => {
    const response = await api.post('/children', childData);
    return response.data;
  },

  // 🔹 AJOUT: Rechercher des écoles
  searchSchools: async (query: string): Promise<any[]> => {
    const response = await api.get('/schools/search', {
      params: { q: query }
    });
    return response.data;
  },

  // 🔹 AJOUT: Récupérer les frais d'un enfant
  getChildFees: async (childId: string): Promise<any[]> => {
    const response = await api.get(`/children/${childId}/fees`);
    return response.data;
  }
};