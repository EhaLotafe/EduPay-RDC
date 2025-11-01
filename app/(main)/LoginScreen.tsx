import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";

WebBrowser.maybeCompleteAuthSession();

// Remplacement des importations de composants non définis
const PlaceholderInput = (props: any) => <TextInput {...props} style={styles.input} />;
const PlaceholderButton = ({ onPress, title, disabled, style, textStyle, loading }: any) => (
    <TouchableOpacity
        style={[styles.button, disabled && styles.buttonDisabled, style]}
        onPress={onPress}
        disabled={disabled || loading}
    >
        {loading ? <ActivityIndicator color="#FFF" /> : <Text style={[styles.buttonText, textStyle]}>{title}</Text>}
    </TouchableOpacity>
);

export default function LoginScreen() {
    const navigation = useNavigation();

    // L'état de bascule principal: true = Parent (Phone/OTP), false = Admin/School (Email/Password)
    const [isParentLogin, setIsParentLogin] = useState(true);
    const [loading, setLoading] = useState(false);

    // États pour le mode Parent (Phone/OTP)
    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState("");
    const [step, setStep] = useState<"phone" | "otp">("phone");

    // États pour le mode Admin/School (Email/Password)
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [passwordRole, setPasswordRole] = useState<'school' | 'admin'>('school');


    // Google Auth (Laissée en mock pour l'instant)
    const [request, response, promptAsync] = Google.useAuthRequest({
        clientId: "TON_CLIENT_ID.apps.googleusercontent.com",
        iosClientId: "TON_CLIENT_ID_IOS",
        androidClientId: "TON_CLIENT_ID_ANDROID",
        webClientId: "TON_CLIENT_ID_WEB",
    });

    useEffect(() => {
        if (response?.type === "success") {
            const { authentication } = response;
            console.log("Google token:", authentication?.accessToken);
            Alert.alert("Succès 🎉", "Connexion Google réussie");
            // Remplacer par la logique d'authentification réelle
            navigation.reset({ index: 0, routes: [{ name: "DashboardScreen" as never }] });
        }
    }, [response]);


    // --------------------------------------------------
    // 🔹 LOGIQUE PARENT (PHONE/OTP)
    // --------------------------------------------------
    const handleSendOtp = () => {
        if (phone.length < 9) {
            Alert.alert("Erreur", "Numéro invalide.");
            return;
        }
        // TODO: REMPLACER PAR auth.requestOtp(phone)
        setLoading(true);
        setTimeout(() => {
            Alert.alert("OTP envoyé", "Utilisez le code 123456 (Mock)");
            setStep("otp");
            setLoading(false);
        }, 1500);
    };

    const handleOtpVerify = () => {
        // TODO: REMPLACER PAR auth.verifyOtp(phone, otp)
        if (otp === "123456") {
            Alert.alert("Succès", "Connexion Parent réussie 🎉");
            // Remplacer par la logique de redirection via le contexte Auth
            navigation.reset({ index: 0, routes: [{ name: "DashboardScreen" as never }] });
        } else {
            Alert.alert("Erreur", "Code incorrect. Essayez 123456.");
        }
    };

    // --------------------------------------------------
    // 🔹 LOGIQUE ADMIN/ÉCOLE (EMAIL/PASSWORD)
    // --------------------------------------------------
    const handlePasswordLogin = () => {
        // TODO: REMPLACER PAR auth.loginWithPassword(email, password, passwordRole)
        setLoading(true);
        setTimeout(() => {
             const expectedEmail = passwordRole === 'admin' ? 'admin@mail.com' : 'school@mail.com';
             const expectedPassword = "1234";

             if (email === expectedEmail && password === expectedPassword) {
                 Alert.alert("Succès 🎉", `Connexion ${passwordRole === 'admin' ? 'Admin' : 'École'} réussie`);
                 // Remplacer par la logique de redirection via le contexte Auth
                 navigation.reset({ index: 0, routes: [{ name: "DashboardScreen" as never }] });
             } else {
                 Alert.alert("Erreur", "Identifiants invalides ou rôle incorrect.");
             }
             setLoading(false);
        }, 1500);
    };


    const renderParentForm = () => (
        <View style={styles.card}>
            <Text style={styles.roleTitle}>Connexion Parent</Text>
            {step === "phone" ? (
                <>
                    <Text style={styles.label}>Numéro de téléphone</Text>
                    <View style={styles.phoneRow}>
                        <Text style={styles.prefix}>+243</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="812345678"
                            keyboardType="phone-pad"
                            value={phone}
                            onChangeText={setPhone}
                        />
                    </View>
                    <PlaceholderButton
                        title={loading ? "Envoi..." : "Envoyer OTP"}
                        onPress={handleSendOtp}
                        disabled={phone.length < 9 || loading}
                        loading={loading}
                    />
                </>
            ) : (
                <>
                    <TouchableOpacity style={styles.backRow} onPress={() => setStep("phone")}>
                        <Ionicons name="arrow-back" size={20} color="#333" />
                        <Text style={styles.backText}>Retour</Text>
                    </TouchableOpacity>
                    <Text style={styles.label}>Code OTP (envoyé au {phone})</Text>
                    <TextInput
                        style={[styles.input, styles.otpInput]}
                        placeholder="123456"
                        keyboardType="number-pad"
                        maxLength={6}
                        value={otp}
                        onChangeText={setOtp}
                    />
                    <PlaceholderButton
                        title="Vérifier et Se Connecter"
                        onPress={handleOtpVerify}
                        disabled={otp.length !== 6 || loading}
                    />
                </>
            )}
        </View>
    );

    const renderPasswordForm = () => (
        <View style={styles.card}>
            <Text style={styles.roleTitle}>Connexion Admin / École</Text>

            {/* Role Selector (Admin vs School) */}
            <View style={styles.roleSwitchRow}>
                 <TouchableOpacity
                     style={[styles.roleSwitchButton, passwordRole === "school" && styles.roleSwitchActive]}
                     onPress={() => setPasswordRole("school")}
                 >
                     <Text style={passwordRole === "school" ? styles.roleSwitchTextActive : styles.roleSwitchText}>
                         École
                     </Text>
                 </TouchableOpacity>
                 <TouchableOpacity
                     style={[styles.roleSwitchButton, passwordRole === "admin" && styles.roleSwitchActive]}
                     onPress={() => setPasswordRole("admin")}
                 >
                     <Text style={passwordRole === "admin" ? styles.roleSwitchTextActive : styles.roleSwitchText}>
                         Administrateur
                     </Text>
                 </TouchableOpacity>
            </View>


            <Text style={styles.label}>Email</Text>
            <PlaceholderInput
                placeholder="email@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
            />
            <Text style={styles.label}>Mot de passe</Text>
            <PlaceholderInput
                placeholder="********"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
            />
            <PlaceholderButton
                title={loading ? "Connexion..." : "Connexion"}
                onPress={handlePasswordLogin}
                disabled={!email || !password || loading}
                loading={loading}
            />
        </View>
    );


    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
            {/* Header */}
            <View style={styles.header}>
                <Ionicons name="school" size={64} color="#2E7D32" />
                <Text style={styles.title}>EduPay RDC</Text>
                <Text style={styles.subtitle}>
                    {isParentLogin 
                        ? "Espace Parents : gérez les frais de scolarité par téléphone." 
                        : "Espace Admin/École : connectez-vous avec vos identifiants d'entreprise."
                    }
                </Text>
            </View>

            {/* Formulaires Conditionnels */}
            {isParentLogin ? renderParentForm() : renderPasswordForm()}

            {/* Google Login (commun aux 3 roles, laissé en bas) */}
            <PlaceholderButton
                title="Continuer avec Google (Bientôt)"
                onPress={() => promptAsync()}
                disabled={!request || loading}
                style={styles.googleButton}
                textStyle={styles.googleText}
                loading={false}
            />


            {/* Lien de bascule (Le "petit truc en bas" demandé) */}
            <TouchableOpacity
                style={styles.switchRoleLink}
                onPress={() => {
                    setIsParentLogin(!isParentLogin);
                    setStep('phone'); // Réinitialiser le step Parent au cas où
                    setEmail(''); // Nettoyer les champs
                    setPassword('');
                    setPhone('');
                    setOtp('');
                }}
            >
                <Text style={styles.switchRoleText}>
                    {isParentLogin
                        ? "Connexion Administrateur ou École 🡢"
                        : "🡠 Connexion Parent (par Téléphone)"
                    }
                </Text>
            </TouchableOpacity>

        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#FAFAFA", padding: 24, justifyContent: 'center' },
    header: { alignItems: "center", marginBottom: 32 },
    title: { fontSize: 32, fontWeight: "bold", color: "#2E7D32", marginTop: 12 },
    subtitle: { fontSize: 15, color: "#666", marginTop: 6, textAlign: "center" },
    
    // Card & Form
    card: {
        backgroundColor: "#FFF",
        borderRadius: 16,
        padding: 24,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        marginBottom: 16,
        minHeight: 250,
    },
    roleTitle: { fontSize: 20, fontWeight: "bold", color: "#333", marginBottom: 16, textAlign: 'center' },
    label: { fontSize: 14, fontWeight: "600", marginBottom: 6, color: "#444" },
    
    // Input Phone
    phoneRow: {
        flexDirection: "row",
        borderWidth: 1,
        borderColor: "#DDD",
        borderRadius: 12,
        marginBottom: 16,
        alignItems: 'center',
    },
    prefix: {
        paddingHorizontal: 12,
        fontSize: 16,
        fontWeight: "600",
        borderRightWidth: 1,
        borderRightColor: "#DDD",
        color: "#333",
    },
    input: { 
        flex: 1, 
        padding: 12, 
        fontSize: 16, 
        color: "#333",
        // Styles ajoutés pour les inputs seuls (email/mdp)
        borderWidth: 1,
        borderColor: "#DDD",
        borderRadius: 12,
        marginBottom: 16,
    },
    otpInput: { 
        textAlign: "center", 
        letterSpacing: 8, 
        fontSize: 24, 
        fontWeight: "bold",
        paddingVertical: 18,
    },
    
    // Buttons
    button: { 
        backgroundColor: "#2E7D32", 
        padding: 14, 
        borderRadius: 12, 
        alignItems: "center", 
        marginTop: 12 
    },
    buttonDisabled: { backgroundColor: "#A5D6A7" },
    buttonText: { color: "#FFF", fontSize: 16, fontWeight: "700" },
    
    // Back & Google
    backRow: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
    backText: { marginLeft: 8, fontSize: 16, color: "#333", fontWeight: '500' },
    googleButton: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#E0E0E0", 
        borderRadius: 12,
        paddingVertical: 12,
        justifyContent: "center",
        marginBottom: 16,
    },
    googleText: { marginLeft: 8, fontSize: 16, color: "#333", fontWeight: '600' },
    
    // Role Switch Link (le nouveau lien en bas)
    switchRoleLink: {
        marginTop: 10,
        alignSelf: 'center',
        paddingVertical: 10,
    },
    switchRoleText: {
        fontSize: 14,
        color: '#2E7D32',
        fontWeight: '700',
        textDecorationLine: 'underline',
    },

    // Admin/School Role Selector
    roleSwitchRow: {
        flexDirection: "row",
        marginBottom: 20,
        backgroundColor: '#F5F5F5',
        borderRadius: 10,
        padding: 4,
    },
    roleSwitchButton: { 
        flex: 1, 
        paddingVertical: 10, 
        borderRadius: 8,
        alignItems: 'center',
    },
    roleSwitchActive: { 
        backgroundColor: "#2E7D32", 
        elevation: 2 
    },
    roleSwitchText: { 
        fontSize: 15, 
        color: "#666", 
        fontWeight: '500' 
    },
    roleSwitchTextActive: { 
        fontSize: 15, 
        color: "#FFF", 
        fontWeight: '600' 
    },
});
