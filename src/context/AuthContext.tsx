import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api'; // Import de l'instance Axios configurée
import Toast from 'react-native-toast-message';
import axios from 'axios';

// --- Types ---
type UserRole = 'parent' | 'school' | 'admin' | null;

interface UserData {
    name: string;
    // Ajoutez ici d'autres propriétés communes comme id, email, etc.
    [key: string]: any; 
}

interface AuthContextType {
    user: UserData | null;
    token: string | null;
    role: UserRole;
    isLoading: boolean;
    
    // Signature de la fonction 'login'
    login: (token: string, data: any, role: UserRole) => Promise<void>;
    logout: () => Promise<void>;
    
    // Pour la connexion Parent/OTP - Le paramètre est renommé en 'otp' pour la cohérence
    requestOTP: (phone: string) => Promise<boolean>;
    verifyOTP: (phone: string, otp: string) => Promise<boolean>;
}

// Fournir une implémentation par défaut pour éviter les erreurs de compilation initiales
const AuthContext = createContext<AuthContextType>({
    user: null,
    token: null,
    role: null,
    isLoading: true,
    login: async () => {},
    logout: async () => {},
    requestOTP: async () => false,
    verifyOTP: async () => false,
});

// --- Provider Component ---
interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
    const [user, setUser] = useState<UserData | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [role, setRole] = useState<UserRole>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Fonction de chargement initial de l'état (au démarrage de l'app)
    useEffect(() => {
        const loadStoredData = async () => {
            try {
                const storedToken = await AsyncStorage.getItem('auth_token');
                const storedUser = await AsyncStorage.getItem('auth_user');
                const storedRole = await AsyncStorage.getItem('auth_role') as UserRole;
                
                if (storedToken && storedUser && storedRole) {
                    setToken(storedToken);
                    setUser(JSON.parse(storedUser));
                    setRole(storedRole);
                    // Configuration du header pour les requêtes subséquentes
                    api.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
                }
            } catch (e) {
                console.error("Failed to load auth data:", e);
            } finally {
                setIsLoading(false);
            }
        };
        loadStoredData();
    }, []);

    // Fonction de connexion générale (utilisée par SchoolLoginScreen et verifyOTP)
    const login = async (accessToken: string, userData: any, userRole: UserRole) => {
        try {
            await AsyncStorage.setItem('auth_token', accessToken);
            // NOTE: Correction du nom de clé pour la persistance de l'utilisateur. 
            // Le nom 'auth_user' est cohérent avec le chargement initial.
            await AsyncStorage.setItem('auth_user', JSON.stringify(userData));
            await AsyncStorage.setItem('auth_role', userRole || '');

            setToken(accessToken);
            setUser(userData);
            setRole(userRole);
            api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        } catch (e) {
            console.error("Error setting login data:", e);
            Toast.show({ type: 'error', text1: 'Erreur', text2: 'Impossible de sauvegarder les données de connexion.' });
        }
    };
    
    // Fonction de déconnexion
    const logout = async () => {
        try {
            // Supprimer le token et les données utilisateur
            await AsyncStorage.multiRemove(['auth_token', 'auth_user', 'auth_role']);
            setToken(null);
            setUser(null);
            setRole(null);
            // Supprimer l'en-tête d'autorisation d'Axios
            delete api.defaults.headers.common['Authorization'];
            Toast.show({ type: 'info', text1: 'Déconnecté', text2: 'Vous avez été déconnecté avec succès.' });
        } catch (e) {
            console.error("Error logging out:", e);
        }
    };

    // --- Fonctions de l'OTP (Parent Login) ---
    const requestOTP = async (phone: string) => {
        try {
            // **APPEL API RÉEL ACTIVÉ**
            const endpoint = '/auth/request-otp'; 
            console.log(`[AUTH] Requesting OTP for phone: ${phone} via ${api.defaults.baseURL}${endpoint}`);
            
            // L'API est supposée retourner le token et les données de l'utilisateur
            const res = await api.post(endpoint, { phone });
            
            // L'API devrait confirmer que l'OTP a été envoyé (status 200/201)
            if (res.status === 200 || res.status === 201) {
                Toast.show({ type: 'success', text1: 'OTP Envoyé', text2: 'Vérifiez votre téléphone pour le code.' });
                return true;
            }
            return false;
        } catch (e) {
            let errorMessage = 'Échec de la demande OTP. Vérifiez votre connexion Internet.';
            if (axios.isAxiosError(e) && e.response) {
                 // Si l'erreur est un retour de l'API avec un message d'erreur
                errorMessage = e.response.data.error || `Erreur serveur: ${e.response.status}`;
            }
            console.error("Error requesting OTP:", e);
            Toast.show({ type: 'error', text1: 'Erreur OTP', text2: errorMessage });
            return false;
        }
    };

    // Correction: Renommage de 'code' en 'otp' dans le corps de la requête.
    const verifyOTP = async (phone: string, otp: string) => {
        try {
            // **APPEL API RÉEL ACTIVÉ**
            const endpoint = '/auth/verify-otp'; 
            console.log(`[AUTH] Verifying OTP for phone: ${phone} with OTP: ${otp.substring(0, 3)}... via ${api.defaults.baseURL}${endpoint}`);
            
            // ATTENTION: Le backend (auth.ts) attend { phone, otp }. 
            const res = await api.post(endpoint, { phone, otp }); 
            
            // ATTENTION: Le backend (auth.ts) retourne { token, parent }. 
            // Vous attendez access_token et user: parentData, mais le backend renvoie { token, parent }.
            // Nous ajustons la déconstruction pour correspondre au backend fourni précédemment.
            const { token: accessToken, parent: parentData } = res.data;
            
            if (accessToken && parentData) {
                // Utilisation de la fonction login pour stocker le token et mettre à jour l'état
                await login(accessToken, parentData, 'parent');
                Toast.show({ type: 'success', text1: 'Connexion Réussie', text2: `Bienvenue, ${parentData.name || 'Parent'}!` });
                return true;
            }

            return false;
        } catch (e) {
            let errorMessage = 'Échec de la vérification OTP. Code invalide ou expiré.';
            if (axios.isAxiosError(e) && e.response) {
                // Si l'erreur est un retour de l'API avec un message
                errorMessage = e.response.data.error || `Erreur serveur: ${e.response.status}`;
            }
            console.error("Error verifying OTP:", e);
            Toast.show({ type: 'error', text1: 'Erreur Vérification', text2: errorMessage });
            return false;
        }
    };
    
    return (
        <AuthContext.Provider value={{ user, token, role, isLoading, login, logout, requestOTP, verifyOTP }}>
            {children}
        </AuthContext.Provider>
    );
};

// --- Hook pour utiliser le contexte ---
export const useAuth = () => useContext(AuthContext);
