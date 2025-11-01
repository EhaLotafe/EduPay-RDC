//app/screens/ParentLoginScreen.tsx
import React, { useState } from "react";
import { 
    SafeAreaView, 
    View, 
    Text, 
    TextInput, 
    TouchableOpacity, 
    StyleSheet, 
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Animatable from "react-native-animatable";
import Toast from "react-native-toast-message";
import { useAuth } from "../../src/context/AuthContext"; // Import du hook d'authentification
// Ceci écrase l'URL par défaut de ParentLoginScreen.tsx pour n'être que /ParentLogin
export const unstable_settings = {
  // Le nom de l'itinéraire dans la barre d'adresse
  href: 'ParentLogin',
};

export default function ParentLoginScreen({ navigation }: any) {
    // Récupération des fonctions d'authentification par OTP
    const { requestOTP, verifyOTP } = useAuth();

    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState("");
    const [step, setStep] = useState<"phone" | "otp">("phone");
    const [loading, setLoading] = useState(false);

    // Fonction d'affichage de Toast simplifiée
    const showToast = (type: "success" | "error" | "info", text1: string, text2: string = ""): void =>
        Toast.show({ type, text1, text2, position: "bottom", visibilityTime: 2500 });

    const handleRequestOTP = async () => {
        if (!phone.trim()) {
            showToast("error", "Numéro manquant", "Entrez un numéro valide.");
            return;
        }
        setLoading(true);
        const success = await requestOTP(phone);

        if (success) {
            showToast("success", "Code OTP envoyé", `Vers le +243${phone}`);
            setStep("otp");
        } else {
            showToast("error", "Erreur d’envoi", "Vérifiez votre connexion Internet.");
        }
        setLoading(false);
    };

    const handleVerifyOTP = async () => {
        if (!otp.trim() || otp.trim().length !== 6) {
            showToast("error", "Code manquant", "Saisissez votre code OTP (6 chiffres).");
            return;
        }
        setLoading(true);
        // La fonction verifyOTP appelle login() si elle réussit, ce qui gère la redirection
        const success = await verifyOTP(phone, otp);

        if (success) {
             // Toast de succès est géré dans le contexte ou à l'appel API. 
             // Le AppNavigator s'occupe de la navigation.
        } else {
            showToast("error", "Code invalide", "Vérifiez votre OTP.");
        }
        setLoading(false);
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
                <ScrollView contentContainerStyle={styles.authContainer}>
                    <Animatable.View animation="fadeInDown" duration={800} style={styles.header}>
                        <Ionicons name="school" size={72} color="#2E7D32" />
                        <Text style={styles.title}>EduPay RDC - Parent</Text>
                        <Text style={styles.subtitle}>Paiement scolaire simplifié</Text>
                    </Animatable.View>

                    <Animatable.View
                        animation="fadeInUp"
                        duration={700}
                        style={styles.formContainer}
                    >
                        {/* --- Étape 1: Saisie du numéro de téléphone --- */}
                        {step === "phone" ? (
                            <>
                                <Text style={styles.label}>Numéro de téléphone</Text>
                                <View style={styles.inputContainer}>
                                    <Text style={styles.countryCode}>+243</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="970000000"
                                        keyboardType="phone-pad"
                                        value={phone}
                                        onChangeText={setPhone}
                                        maxLength={10}
                                        editable={!loading}
                                    />
                                </View>

                                <TouchableOpacity
                                    style={[styles.button, loading && styles.disabled]}
                                    onPress={handleRequestOTP}
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#fff" />
                                    ) : (
                                        <Text style={styles.buttonText}>Recevoir Code OTP</Text>
                                    )}
                                </TouchableOpacity>
                            </>
                        ) : (
                            /* --- Étape 2: Saisie du code OTP --- */
                            <>
                                <Text style={styles.label}>Code OTP reçu (envoyé à +243{phone})</Text>
                                <TextInput
                                    style={styles.otpInput}
                                    placeholder="••••••"
                                    keyboardType="numeric"
                                    maxLength={6}
                                    value={otp}
                                    onChangeText={setOtp}
                                    editable={!loading}
                                />

                                <TouchableOpacity
                                    style={[styles.button, loading && styles.disabled]}
                                    onPress={handleVerifyOTP}
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#fff" />
                                    ) : (
                                        <Text style={styles.buttonText}>Vérifier et Se connecter</Text>
                                    )}
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.linkButton}
                                    onPress={() => setStep("phone")}
                                    disabled={loading}
                                >
                                    <Text style={styles.linkText}>Changer de numéro ou renvoyer</Text>
                                </TouchableOpacity>
                            </>
                        )}
                        
                        {/* Lien pour changer de rôle */}
                        <TouchableOpacity 
                            onPress={() => navigation.navigate("SchoolLogin")} 
                            style={[styles.linkButton, {marginTop: 20}]}
                            disabled={loading}
                        >
                            <Text style={styles.secondaryLinkText}>Se connecter en tant qu'école</Text>
                        </TouchableOpacity>

                    </Animatable.View>
                </ScrollView>
            </KeyboardAvoidingView>
            {/* Le composant Toast est géré dans index.tsx */}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#FAFAFA" },
    authContainer: { flexGrow: 1, padding: 24, justifyContent: "center" },
    header: { alignItems: "center", marginBottom: 48 },
    title: { fontSize: 30, fontWeight: "bold", color: "#2E7D32", marginTop: 16 },
    subtitle: { fontSize: 16, color: "#666", textAlign: "center", marginTop: 8 },
    formContainer: { 
        backgroundColor: "#FFF", 
        borderRadius: 20, 
        padding: 24, 
        elevation: 5, // Android shadow
        shadowColor: '#000', // iOS shadow
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
    },
    label: { fontSize: 15, fontWeight: "600", color: "#333", marginBottom: 8 },
    inputContainer: {
        flexDirection: "row",
        alignItems: "center",
        borderColor: "#A5D6A7",
        borderWidth: 1,
        borderRadius: 12,
        marginBottom: 16,
        backgroundColor: "#F5F5F5",
    },
    countryCode: { paddingHorizontal: 12, fontSize: 16, color: "#555", fontWeight: '700' },
    input: { flex: 1, paddingVertical: 14, fontSize: 16, color: "#333" },
    otpInput: {
        textAlign: "center",
        letterSpacing: 8,
        fontSize: 24,
        fontWeight: "bold",
        backgroundColor: "#F0F0F0",
        borderRadius: 12,
        paddingVertical: 16,
        marginBottom: 12,
        color: '#333'
    },
    button: {
        backgroundColor: "#2E7D32",
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: "center",
        marginTop: 8,
    },
    disabled: { backgroundColor: "#A5D6A7" },
    buttonText: { color: "#FFF", fontSize: 16, fontWeight: "600" },
    linkButton: { marginTop: 16, alignItems: "center" },
    linkText: { color: "#2E7D32", fontSize: 15, fontWeight: '600' },
    secondaryLinkText: { color: "#888", fontSize: 14, fontWeight: '500', borderBottomWidth: 1, borderBottomColor: '#CCC' },
});

