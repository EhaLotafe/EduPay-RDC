import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Toast from "react-native-toast-message";
import api from "../../src/services/api";
import { useAuth } from "../../src/context/AuthContext"; // <-- Import essentiel

export default function SchoolLoginScreen({ navigation }: any) {
    // Récupération de la fonction 'login' du contexte
    const { login } = useAuth();
    
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const showToast = (type: "success" | "error", text1: string, text2?: string) =>
        Toast.show({ type, text1, text2, position: "bottom" });

    const onLogin = async () => {
        if (!email || !password) return showToast("error", "Champs requis", "Email et mot de passe requis");
        setLoading(true);
        
        try {
            const res = await api.post("/auth/login-school", { email, password });
            const { access_token, school } = res.data;
            
            // 1. Appel de la fonction 'login' du contexte
            // On passe le rôle 'school' pour que l'AppNavigator sache où rediriger.
            await login(access_token, school, 'school'); 

            showToast("success", "Connexion OK", `Bienvenue, ${school.name || 'École'} !`);
            
            // 2. Redirection non nécessaire
            // Après l'appel à 'login', l'état global change, et AppNavigator s'occupera
            // automatiquement de router vers l'écran SchoolDashboard.
            
        } catch (e: any) {
            console.error(e);
            showToast("error", "Connexion échouée", e?.response?.data?.message || "Vérifie tes identifiants ou ta connexion.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, padding: 24, backgroundColor: "#FAFAFA" }}>
            <View style={{ alignItems: "center", marginBottom: 36 }}>
                <Ionicons name="school" size={72} color="#2E7D32" />
                <Text style={{ fontSize: 26, fontWeight: "800", marginTop: 8, color: '#333' }}>Espace École</Text>
                <Text style={{ fontSize: 16, color: "#666", marginTop: 4 }}>Connectez-vous à votre portail.</Text>
            </View>

            <View style={styles.form}>
                <Text style={styles.label}>Email</Text>
                <TextInput 
                    style={styles.input} 
                    value={email} 
                    onChangeText={setEmail} 
                    keyboardType="email-address" 
                    autoCapitalize="none"
                    placeholder="example@ecole.rdc"
                />

                <Text style={[styles.label, { marginTop: 18 }]}>Mot de passe</Text>
                <TextInput 
                    style={styles.input} 
                    secureTextEntry 
                    value={password} 
                    onChangeText={setPassword} 
                    placeholder="••••••••"
                />

                <TouchableOpacity 
                    style={[styles.btn, loading && styles.disabledBtn]} 
                    onPress={onLogin} 
                    disabled={loading}
                >
                    {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Se connecter</Text>}
                </TouchableOpacity>

                <TouchableOpacity 
                    onPress={() => navigation.navigate("SchoolRegister")} 
                    style={{ marginTop: 20 }}
                >
                    <Text style={styles.linkText}>Créer un compte école</Text>
                </TouchableOpacity>
                
                 <TouchableOpacity 
                    onPress={() => navigation.navigate("ParentLogin")} 
                    style={{ marginTop: 10 }}
                >
                    <Text style={styles.linkText}>← Retour à la connexion Parent</Text>
                </TouchableOpacity>

            </View>

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    form: { 
        backgroundColor: "#fff", 
        padding: 20, 
        borderRadius: 16, 
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4 
    },
    label: { 
        fontSize: 14, 
        color: "#333", 
        marginBottom: 6, 
        fontWeight: '600' 
    },
    input: { 
        borderWidth: 1, 
        borderColor: "#DDD", 
        padding: 14, 
        borderRadius: 10, 
        backgroundColor: "#fafafa",
        fontSize: 16
    },
    btn: { 
        backgroundColor: "#2E7D32", 
        padding: 16, 
        borderRadius: 10, 
        marginTop: 24, 
        alignItems: "center" 
    },
    disabledBtn: { 
        opacity: 0.6 
    },
    btnText: { 
        color: "#fff", 
        fontWeight: "700", 
        fontSize: 16 
    },
    linkText: { 
        color: "#2E7D32", 
        textAlign: "center", 
        fontSize: 14,
        fontWeight: '600'
    }
});
