import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
    ActivityIndicator,
    SafeAreaView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity
} from "react-native";
import Toast from "react-native-toast-message";
import api from "../../../src/services/api";
import { useAuth } from "../../../src/context/AuthContext"; // Import du hook d'authentification

export default function AdminLoginScreen({ navigation }: any) {
    // 1. Récupération de la fonction 'login' du contexte
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const showToast = (type: "success" | "error" | "info", text1: string, text2: string = ""): void =>
        Toast.show({ type, text1, text2, position: "bottom", visibilityTime: 2500 });

    const handleLogin = async () => {
        if (!email || !password) {
            showToast("error", "Champs manquants", "Remplissez tous les champs.");
            return;
        }
        
        setLoading(true);
        try {
            const res = await api.post("/auth/admin-login", { email, password });
            const { access_token, admin } = res.data;
            
            // 2. Appel de la fonction 'login' du contexte avec le rôle 'admin'
            // Le contexte gère le stockage et la redirection automatique par AppNavigator.
            await login(access_token, admin, 'admin'); 

            showToast("success", "Connexion réussie 🎉");
            // La redirection vers 'AdminDashboard' est gérée par AppNavigator

        } catch (e: any) {
            console.error(e);
            showToast("error", "Échec de la connexion", e?.response?.data?.message || "Identifiants incorrects.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar backgroundColor="#2E7D32" barStyle="light-content" />
            <Ionicons name="shield-checkmark" size={70} color="#2E7D32" />
            <Text style={styles.title}>SuperUser - EduPay RDC</Text>
            <Text style={styles.subtitle}>Accès réservé aux administrateurs</Text>


            <TextInput
                style={styles.input}
                placeholder="Email administrateur"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
                editable={!loading}
            />
            <TextInput
                style={styles.input}
                placeholder="Mot de passe"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                editable={!loading}
            />

            <TouchableOpacity
                style={[styles.button, loading && styles.disabled]}
                onPress={handleLogin}
                disabled={loading}
            >
                {loading ? (
                    <ActivityIndicator color="#FFF" />
                ) : (
                    <Text style={styles.buttonText}>Se connecter</Text>
                )}
            </TouchableOpacity>
            
            <TouchableOpacity 
                onPress={() => navigation.navigate("ParentLogin")} 
                style={{ marginTop: 20 }}
                disabled={loading}
            >
                <Text style={styles.linkText}>← Retour à l'écran de connexion principal</Text>
            </TouchableOpacity>

            <Toast />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FAFAFA",
        alignItems: "center",
        justifyContent: "center",
        padding: 30,
    },
    title: {
        fontSize: 26,
        fontWeight: "bold",
        color: "#2E7D32",
        marginTop: 16,
    },
    subtitle: {
        fontSize: 16,
        color: "#666",
        marginBottom: 30,
    },
    input: {
        width: "100%",
        backgroundColor: "#FFF",
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: "#DDD",
        fontSize: 16,
        marginBottom: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    button: {
        width: "100%",
        backgroundColor: "#2E7D32",
        borderRadius: 12,
        paddingVertical: 18,
        alignItems: "center",
        marginTop: 12,
        shadowColor: '#2E7D32',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 6,
    },
    disabled: { backgroundColor: "#A5D6A7", shadowOpacity: 0 },
    buttonText: { color: "#FFF", fontSize: 18, fontWeight: "bold" },
    linkText: { 
        color: "#888", 
        fontSize: 14, 
        fontWeight: '500', 
        borderBottomWidth: 1, 
        borderBottomColor: '#CCC' 
    },
});
