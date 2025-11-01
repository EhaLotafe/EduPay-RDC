// SplashScreen.tsx
import { useNavigation } from "@react-navigation/native";
import LottieView from "lottie-react-native";
import React, { useEffect, useState } from "react";
import {
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";

export default function SplashScreen() {
  const navigation = useNavigation();

  const [loadingText, setLoadingText] = useState("Chargement...");
  const [isInitializing, setIsInitializing] = useState(true);
  const [showRetry, setShowRetry] = useState(false);
  const [showForceUpdate, setShowForceUpdate] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      performInitialization();
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  const performInitialization = async () => {
    try {
      setLoadingText("Connexion aux services sécurisés...");
      await delay(1200);

      setLoadingText("Chargement des données de paiement...");
      await delay(1200);

      setLoadingText("Vérification réseau...");
      await delay(1200);

      setIsInitializing(false);
      setLoadingText("Initialisation terminée");

      setTimeout(() => navigateNext(), 1000);
    } catch (e) {
      setShowRetry(true);
      setIsInitializing(false);
    }
  };

  const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

  const navigateNext = () => {
    const userData = {
      isAuthenticated: true,
      hasBiometricSession: true,
      isFirstTime: false,
    };

    if (userData.isAuthenticated && userData.hasBiometricSession) {
      navigation.reset({ index: 0, routes: [{ name: "DashboardScreen" as never }] });
    } else {
      navigation.reset({ index: 0, routes: [{ name: "LoginScreen" as never }] });
    }
  };

  const retryInitialization = () => {
    setShowRetry(false);
    setIsInitializing(true);
    setLoadingText("Nouvelle tentative...");
    performInitialization();
  };

  const handleForceUpdate = () => {
    setShowForceUpdate(false);
    setIsInitializing(true);
    setLoadingText("Téléchargement de la mise à jour...");
    setTimeout(() => retryInitialization(), 2000);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Logo de ton app */}
      <Image 
        source={require("@assets/images/icon.png")} 
        style={styles.logo} 
        resizeMode="contain"
      />

      <Text style={styles.title}>EduPay RDC</Text>

      {/* Animation Lottie */}
      {isInitializing && (
        <View style={styles.section}>
          <LottieView
            source={require("@assets/animations/loader.json")}
            autoPlay
            loop
            style={{ width: 120, height: 120 }}
          />
          <Text style={styles.loadingText}>{loadingText}</Text>
        </View>
      )}

      {/* Retry */}
      {showRetry && (
        <View style={styles.section}>
          <Text style={styles.errorText}>Échec de connexion</Text>
          <TouchableOpacity style={styles.button} onPress={retryInitialization}>
            <Text style={styles.buttonText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Force update */}
      {showForceUpdate && (
        <View style={styles.section}>
          <Text style={styles.errorText}>Mise à jour requise</Text>
          <TouchableOpacity style={styles.button} onPress={handleForceUpdate}>
            <Text style={styles.buttonText}>Mettre à jour</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Version */}
      <View style={styles.footer}>
        <Text style={styles.version}>Version 1.0.0 • EduPay RDC</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 20,
  },
  section: {
    marginTop: 20,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#555",
    textAlign: "center",
  },
  errorText: {
    fontSize: 16,
    color: "#D32F2F",
    marginBottom: 16,
  },
  button: {
    backgroundColor: "#2E7D32",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  buttonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  version: {
    fontSize: 14,
    color: "#777",
  },
});
