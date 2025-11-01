// Auth Service
// frontend/app/services/auth.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./api"; // Assuming api.ts exports the configured Axios instance

// --- 1. Interfaces ---

export interface AuthUser {
    id: string;
    role: 'admin' | 'school' | 'parent';
    email?: string;
    phone?: string;
    name?: string;
    // Les autres champs importants de School ou Parent (ex: isApproved, name, etc.)
}

// --- 2. Login Functions ---

/**
 * Logique de connexion pour les rôles utilisant email/mot de passe (Admin et École).
 */
export async function loginWithPassword(email: string, password: string, role: 'admin' | 'school'): Promise<AuthUser> {
    // Choisir l'endpoint en fonction du rôle
    const endpoint = role === 'admin' ? "/auth/login-admin" : "/auth/login-school";
    
    // Le backend retourne { token, school } ou { token, user }
    const res = await api.post(endpoint, { email, password });
    
    // Normaliser les données de réponse pour obtenir l'objet utilisateur
    const userData = res.data.user || res.data.school; 
    const token = res.data.token;
    
    if (!userData || !token) {
        throw new Error("Réponse de connexion invalide: token ou données utilisateur manquantes.");
    }
    
    // Stocker les données
    const user: AuthUser = { 
        ...userData, 
        role: role, 
        id: userData.id 
    };

    await AsyncStorage.setItem("auth_token", token);
    await AsyncStorage.setItem("user_data", JSON.stringify(user));

    return user;
}


/**
 * Étape 1: Demander un OTP par numéro de téléphone (Parent).
 */
export async function requestOtp(phone: string): Promise<{ message: string }> {
    const res = await api.post("/auth/request-otp", { phone });
    return res.data;
}

/**
 * Étape 2: Vérifier l'OTP et se connecter (Parent).
 */
export async function verifyOtp(phone: string, otp: string): Promise<AuthUser> {
    const res = await api.post("/auth/verify-otp", { phone, otp });
    
    // Le backend retourne { token, parent }
    const parentData = res.data.parent;
    const token = res.data.token;

    if (!parentData || !token) {
        throw new Error("Réponse de vérification OTP invalide: token ou données parent manquantes.");
    }

    // Stocker les données
    const user: AuthUser = { 
        ...parentData, 
        role: 'parent', 
        id: parentData.id 
    };

    await AsyncStorage.setItem("auth_token", token);
    await AsyncStorage.setItem("user_data", JSON.stringify(user));

    return user;
}

// --- 3. Gestion de l'état de la session ---

export async function logout(): Promise<void> {
    await AsyncStorage.removeItem("auth_token");
    await AsyncStorage.removeItem("user_data");
}

export async function getCurrentUser(): Promise<AuthUser | null> {
    const userData = await AsyncStorage.getItem("user_data");
    if (!userData) return null;

    try {
        const user: AuthUser = JSON.parse(userData);
        // Ajout d'une vérification de base pour s'assurer que l'objet est complet
        if (user.id && user.role) {
             return user;
        }
    } catch (e) {
        console.error("Erreur de parsing des données utilisateur:", e);
        await logout(); // Déconnexion si les données sont corrompues
    }
    return null;
}

export async function isAuthenticated(): Promise<boolean> {
    const token = await AsyncStorage.getItem("auth_token");
    const user = await getCurrentUser();
    // L'utilisateur est authentifié si le token ET les données utilisateur sont présents
    return !!token && !!user;
}
