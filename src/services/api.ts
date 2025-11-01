// src/services/api.ts
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

// --- DÉTECTION DE L'ENVIRONNEMENT ET CONFIGURATION DE BASE URL ---

// 1. URLs Distantes (Production ou Test distant)
// Note: On prend l'URL du .env s'il est distant, ou le fallback Render.
const RENDER_FALLBACK_URL = "https://backend-edupayrdc.onrender.com/api";

// 2. L'adresse IP locale de votre PC pour les tests mobiles (Port 8001)
// C'est l'adresse Wi-Fi 192.168.77.41 avec le port 8001 de votre FastAPI.
const PHYSICAL_DEVICE_URL = "http://localhost:8001/api"; 

// 3. L'URL définie dans votre EXPO_PUBLIC_BACKEND_URL (.env du frontend)
const EXPO_ENV_URL = process.env.EXPO_PUBLIC_BACKEND_URL?.trim();

// 4. Détermination de l'URL finale
const BASE_URL = (() => {
  if (!__DEV__) {
    // Mode production ou build : utilise l'URL définie dans le config d'Expo ou le fallback Render
    // (Note: La configuration "extra" que vous avez montrée est souvent l'URL de production.)
    return EXPO_ENV_URL && !EXPO_ENV_URL.includes('localhost') ? EXPO_ENV_URL : RENDER_FALLBACK_URL;
  }

  // Mode développement (__DEV__ est true)

  if (!EXPO_ENV_URL) {
    // Si la variable EXPO_PUBLIC_BACKEND_URL n'est pas définie (cas rare)
    console.warn("⚠️ EXPO_PUBLIC_BACKEND_URL non défini. Utilisation de l'IP physique.");
    return PHYSICAL_DEVICE_URL;
  }
  
  // Si EXPO_ENV_URL est défini sur localhost (votre cas: http://localhost:8001/api)
  if (EXPO_ENV_URL.includes('localhost') || EXPO_ENV_URL.includes('127.0.0.1')) {
    // Expo Go utilise souvent REACT_NATIVE_SERVER_HOST pour connaître l'IP réelle.
    const isRunningOnPhysicalDevice = !["localhost", "127.0.0.1"].includes(
      process.env.REACT_NATIVE_SERVER_HOST
    );

    if (isRunningOnPhysicalDevice) {
      console.log("Mode Dev: Correction de localhost vers l'IP physique pour l'appareil mobile.");
      return PHYSICAL_DEVICE_URL;
    }
    
    // Sinon, nous sommes sur PC/Web et localhost est correct
    console.log("Mode Dev: Utilisation de localhost (PC/Web) via EXPO_ENV_URL.");
    return EXPO_ENV_URL;
  }
  
  // Si EXPO_ENV_URL pointe vers une URL distante (ex: Render, même en dev)
  console.log("Mode Dev: Utilisation de l'URL distante définie dans EXPO_ENV_URL.");
  return EXPO_ENV_URL;
})();

// Affiche l'URL utilisée pour debug
console.log(`🔌 API Base URL: ${BASE_URL}`);

// ✅ Création de l'instance Axios
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000, // 10 secondes max par requête
});

// ✅ Intercepteur : ajout automatique du token JWT avant chaque requête
api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (error) {
    console.warn("⚠️ Erreur lecture token AsyncStorage:", error);
  }
  return config;
});

// ✅ Intercepteur : gestion centralisée des réponses / erreurs
api.interceptors.response.use(
  (response) => response, // si tout se passe bien
  async (error) => {
    // Gestion des erreurs réseau
    if (!error.response) {
      console.error("❌ Erreur réseau ou serveur injoignable:", error.message);
      return Promise.reject({
        message:
          "Le serveur est injoignable. Vérifie ta connexion Internet ou réessaie plus tard.",
      });
    }

    const { status, data } = error.response;

    // Gestion des erreurs d’authentification (Token expiré ou invalide)
    if (status === 401) {
      console.warn("🔐 Token expiré ou invalide — déconnexion automatique.");
      await AsyncStorage.multiRemove(["auth_token", "parent_data"]);
      // C'est ici que la navigation vers l'écran de connexion devrait être déclenchée.
    }

    // Gestion des erreurs 403 (accès refusé)
    if (status === 403) {
      console.warn("🚫 Accès refusé à la ressource demandée.");
    }

    // Logs pour les autres erreurs
    console.error(
      `❌ Erreur API ${status}:`,
      data?.message || data || error.message
    );

    // Retourne le message d'erreur le plus pertinent au code métier
    return Promise.reject(error.response?.data || error);
  }
);

// ✅ Logs automatiques en mode développement
if (__DEV__) {
  api.interceptors.request.use((config) => {
    console.log(
      `➡️ [${config.method?.toUpperCase()}] ${config.baseURL}${config.url}`
    );
    if (config.data) console.log("📦 Données envoyées:", config.data);
    return config;
  });

  api.interceptors.response.use(
    (response) => {
      console.log(`✅ [${response.status}] ${response.config.url}`);
      return response;
    },
    (error) => {
      console.log(
        `❌ [${error.response?.status || "NO_RESPONSE"}] ${error.config?.url}`
      );
      return Promise.reject(error);
    }
  );
}

// ✅ Export de l'instance pour toute l'app
export default api;
