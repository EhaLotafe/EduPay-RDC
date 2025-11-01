import React, { useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    SafeAreaView,
    Alert,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import api from "../../src/services/api";
import { useAuth } from "../../src/context/AuthContext";
import Toast from "react-native-toast-message";

// --- Interfaces ---
interface PaymentParams {
    provider: "airtel_money" | "orange_money" | "mpesa" | "africell_money";
    amount: number;
    feeId?: string;
    studentName?: string;
    childId?: string;
    description?: string;
}

// --- Composant Principal ---
export default function MobileMoneyPaymentScreen({ route, navigation }: any) {
    const { user } = useAuth();
    const { 
        provider = "orange_money", 
        amount = 0, 
        feeId, 
        studentName = "Élève",
        childId,
        description = "Frais scolaire"
    }: PaymentParams = route.params || {};

    const [phone, setPhone] = useState("");
    const [loading, setLoading] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [otp, setOtp] = useState("");
    const [transactionId, setTransactionId] = useState("");

    // Validation du numéro de téléphone
    const validatePhoneNumber = (phoneNumber: string): boolean => {
        const cleaned = phoneNumber.replace(/\s/g, '');
        // Validation pour numéros congolais (+243) et formats locaux
        const phoneRegex = /^(?:\+243|0)[0-9]{9}$/;
        return phoneRegex.test(cleaned);
    };

    // Formater le nom du fournisseur pour l'affichage
    const getProviderDisplayName = (provider: string) => {
        const providers: { [key: string]: string } = {
            'orange_money': 'Orange Money',
            'airtel_money': 'Airtel Money',
            'mpesa': 'M-Pesa',
            'africell_money': 'Africell Money'
        };
        return providers[provider] || provider;
    };

    // Formater la devise
    const getCurrency = () => {
        return provider === 'mpesa' ? 'CDF' : 'USD';
    };

    // Étape 1: Initier la transaction
    const initiatePayment = async () => {
        const cleanedPhone = phone.replace(/\s/g, '');
        
        if (!validatePhoneNumber(cleanedPhone)) {
            Alert.alert("Erreur", "Veuillez entrer un numéro de téléphone valide (format: +243 XX XXX XXXX ou 0XX XXX XXXX)");
            return;
        }

        if (amount <= 0) {
            Alert.alert("Erreur", "Le montant doit être supérieur à 0");
            return;
        }

        setLoading(true);

        try {
            const payload = {
                provider,
                phoneNumber: cleanedPhone,
                amount,
                feeId,
                childId,
                description: `${description} - ${studentName}`,
                parentId: user?.id
            };

            console.log("Initiation paiement:", payload);

            const response = await api.post('/payments/mobile-money/initiate', payload);
            
            if (response.data.success) {
                setTransactionId(response.data.transactionId);
                setOtpSent(true);
                Toast.show({
                    type: 'success',
                    text1: 'OTP Envoyé',
                    text2: `Un code de confirmation a été envoyé au ${cleanedPhone}`
                });
            } else {
                throw new Error(response.data.message || "Échec de l'initiation du paiement");
            }

        } catch (error: any) {
            console.error('Erreur initiation paiement:', error);
            
            let errorMessage = "Erreur lors de l'initiation du paiement";
            if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            } else if (error.message) {
                errorMessage = error.message;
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

    // Étape 2: Confirmer le paiement avec OTP
    const confirmPayment = async () => {
        if (!otp || otp.length !== 6) {
            Alert.alert("Erreur", "Veuillez entrer le code OTP à 6 chiffres");
            return;
        }

        if (!transactionId) {
            Alert.alert("Erreur", "ID de transaction manquant");
            return;
        }

        setLoading(true);

        try {
            const payload = {
                transactionId,
                otp,
                provider
            };

            console.log("Confirmation paiement:", payload);

            const response = await api.post('/payments/mobile-money/confirm', payload);
            
            if (response.data.success) {
                // Paiement réussi
                Toast.show({
                    type: 'success',
                    text1: 'Paiement Réussi !',
                    text2: `Votre paiement de ${amount.toLocaleString()} ${getCurrency()} a été confirmé`
                });

                // Naviguer vers l'écran de succès ou historique
                setTimeout(() => {
                    navigation.replace('PaymentSuccessScreen', {
                        amount,
                        currency: getCurrency(),
                        studentName,
                        transactionId: response.data.paymentId,
                        provider: getProviderDisplayName(provider)
                    });
                }, 1500);

            } else {
                throw new Error(response.data.message || "Échec de la confirmation du paiement");
            }

        } catch (error: any) {
            console.error('Erreur confirmation paiement:', error);
            
            let errorMessage = "Erreur lors de la confirmation du paiement";
            if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            } else if (error.message) {
                errorMessage = error.message;
            }

            Toast.show({
                type: 'error',
                text1: 'Erreur de paiement',
                text2: errorMessage
            });

            // En cas d'erreur, permettre à l'utilisateur de réessayer
            setOtp("");
        } finally {
            setLoading(false);
        }
    };

    // Annuler la transaction
    const cancelTransaction = async () => {
        if (!transactionId) {
            setOtpSent(false);
            setOtp("");
            return;
        }

        try {
            await api.post('/payments/mobile-money/cancel', { transactionId });
        } catch (error) {
            console.error('Erreur annulation:', error);
        } finally {
            setOtpSent(false);
            setOtp("");
            setTransactionId("");
        }
    };

    const displayAmount = amount.toLocaleString("fr-FR");
    const providerDisplayName = getProviderDisplayName(provider);

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView 
                behavior={Platform.OS === "ios" ? "padding" : "height"} 
                style={styles.keyboardContainer}
            >
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    {/* HEADER */}
                    <View style={styles.header}>
                        <TouchableOpacity 
                            onPress={() => {
                                if (otpSent) {
                                    Alert.alert(
                                        "Annuler le paiement",
                                        "Voulez-vous vraiment annuler cette transaction ?",
                                        [
                                            { text: "Non", style: "cancel" },
                                            { 
                                                text: "Oui", 
                                                style: "destructive",
                                                onPress: () => {
                                                    cancelTransaction();
                                                    navigation.goBack();
                                                }
                                            }
                                        ]
                                    );
                                } else {
                                    navigation.goBack();
                                }
                            }} 
                            style={styles.backButton}
                        >
                            <Ionicons name="arrow-back" size={24} color="#333" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Payer par {providerDisplayName}</Text>
                        <View style={{ width: 24 }} />
                    </View>

                    {/* CARTE INFORMATIONS */}
                    <View style={styles.infoCard}>
                        <View style={styles.infoRow}>
                            <Ionicons name="person-outline" size={16} color="#666" />
                            <Text style={styles.infoLabel}>Élève :</Text>
                            <Text style={styles.infoValue}>{studentName}</Text>
                        </View>

                        <View style={styles.infoRow}>
                            <Ionicons name="card-outline" size={16} color="#666" />
                            <Text style={styles.infoLabel}>Service :</Text>
                            <Text style={styles.infoValue}>{providerDisplayName}</Text>
                        </View>

                        {description && (
                            <View style={styles.infoRow}>
                                <Ionicons name="document-text-outline" size={16} color="#666" />
                                <Text style={styles.infoLabel}>Description :</Text>
                                <Text style={styles.infoValue} numberOfLines={2}>{description}</Text>
                            </View>
                        )}

                        <View style={styles.amountContainer}>
                            <Text style={styles.amountLabel}>Montant à payer</Text>
                            <Text style={styles.amount}>
                                {displayAmount} {getCurrency()}
                            </Text>
                        </View>
                    </View>

                    {/* FORMULAIRE */}
                    {!otpSent ? (
                        <View style={styles.formCard}>
                            <View style={styles.stepHeader}>
                                <View style={[styles.stepIndicator, styles.stepActive]}>
                                    <Text style={styles.stepNumber}>1</Text>
                                </View>
                                <Text style={styles.stepTitle}>Entrez votre numéro {providerDisplayName}</Text>
                            </View>
                            
                            <Text style={styles.subText}>
                                Assurez-vous que ce numéro est lié à votre compte {providerDisplayName}
                            </Text>
                            
                            <View style={styles.inputContainer}>
                                <Text style={styles.inputLabel}>Numéro de téléphone</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="+243 99 123 4567 ou 099 123 4567"
                                    keyboardType="phone-pad"
                                    value={phone}
                                    onChangeText={setPhone}
                                    autoCapitalize="none"
                                    autoComplete="tel"
                                />
                            </View>

                            <TouchableOpacity
                                style={[
                                    styles.button, 
                                    styles.buttonPrimary,
                                    (!validatePhoneNumber(phone) || loading) && styles.buttonDisabled
                                ]}
                                onPress={initiatePayment}
                                disabled={!validatePhoneNumber(phone) || loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#fff" size="small" />
                                ) : (
                                    <>
                                        <Ionicons name="send-outline" size={18} color="#fff" />
                                        <Text style={styles.buttonText}>Envoyer la demande de paiement</Text>
                                    </>
                                )}
                            </TouchableOpacity>

                            <View style={styles.securityNote}>
                                <Ionicons name="shield-checkmark-outline" size={14} color="#27ae60" />
                                <Text style={styles.securityText}>
                                    Transaction sécurisée par cryptage SSL
                                </Text>
                            </View>
                        </View>
                    ) : (
                        <View style={styles.formCard}>
                            <View style={styles.stepHeader}>
                                <View style={[styles.stepIndicator, styles.stepCompleted]}>
                                    <Ionicons name="checkmark" size={16} color="#fff" />
                                </View>
                                <Text style={styles.stepTitle}>Étape 1 terminée</Text>
                            </View>

                            <View style={styles.stepHeader}>
                                <View style={[styles.stepIndicator, styles.stepActive]}>
                                    <Text style={styles.stepNumber}>2</Text>
                                </View>
                                <Text style={styles.stepTitle}>Confirmez avec le code OTP</Text>
                            </View>

                            <Text style={styles.subText}>
                                Entrez le code à 6 chiffres reçu par SMS sur le {phone}
                            </Text>
                            
                            <View style={styles.inputContainer}>
                                <Text style={styles.inputLabel}>Code de confirmation</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="123456"
                                    keyboardType="numeric"
                                    maxLength={6}
                                    value={otp}
                                    onChangeText={setOtp}
                                    autoComplete="sms-otp"
                                />
                            </View>

                            <TouchableOpacity
                                style={[
                                    styles.button, 
                                    styles.buttonSuccess,
                                    (otp.length !== 6 || loading) && styles.buttonDisabled
                                ]}
                                onPress={confirmPayment}
                                disabled={otp.length !== 6 || loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#fff" size="small" />
                                ) : (
                                    <>
                                        <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
                                        <Text style={styles.buttonText}>Confirmer le paiement</Text>
                                    </>
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity 
                                onPress={cancelTransaction}
                                style={styles.cancelButton}
                                disabled={loading}
                            >
                                <Text style={styles.cancelText}>Modifier le numéro</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
            <Toast />
        </SafeAreaView>
    );
}

// --- Styles ---
const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        backgroundColor: "#F8FAF9" 
    },
    keyboardContainer: { 
        flex: 1 
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 20,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: "#fff",
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        justifyContent: "space-between",
    },
    backButton: {
        padding: 4,
    },
    headerTitle: { 
        fontSize: 18, 
        fontWeight: "700", 
        color: "#1A237E" 
    },
    infoCard: {
        backgroundColor: "#fff",
        margin: 20,
        padding: 20,
        borderRadius: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
        borderLeftWidth: 4,
        borderLeftColor: '#2E7D32',
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    infoLabel: { 
        fontSize: 14, 
        color: "#666", 
        fontWeight: '500',
        marginLeft: 8,
        marginRight: 6,
        width: 80,
    },
    infoValue: { 
        fontSize: 14, 
        fontWeight: "600", 
        color: "#333",
        flex: 1,
    },
    amountContainer: {
        marginTop: 15,
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        alignItems: 'center',
    },
    amountLabel: {
        fontSize: 14,
        color: "#666",
        marginBottom: 5,
    },
    amount: { 
        fontSize: 28, 
        fontWeight: "800", 
        color: "#2E7D32" 
    },
    formCard: {
        backgroundColor: "#fff",
        marginHorizontal: 20,
        padding: 20,
        borderRadius: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    stepHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    stepIndicator: {
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    stepActive: {
        backgroundColor: '#2E7D32',
    },
    stepCompleted: {
        backgroundColor: '#27ae60',
    },
    stepNumber: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 12,
    },
    stepTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1A237E',
    },
    subText: {
        fontSize: 14,
        color: '#666',
        marginBottom: 20,
        lineHeight: 20,
    },
    inputContainer: {
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: "#E0E0E0",
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        backgroundColor: '#FAFAFA',
        color: '#333',
    },
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 12,
        gap: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    buttonPrimary: {
        backgroundColor: "#2E7D32",
    },
    buttonSuccess: {
        backgroundColor: "#27ae60",
    },
    buttonDisabled: {
        backgroundColor: "#CCCCCC",
        opacity: 0.6,
    },
    buttonText: { 
        color: "#fff", 
        fontWeight: "700", 
        fontSize: 16 
    },
    cancelButton: {
        alignItems: 'center',
        padding: 12,
        marginTop: 10,
    },
    cancelText: {
        color: '#666',
        fontSize: 14,
        fontWeight: '600',
    },
    securityNote: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 15,
        gap: 6,
    },
    securityText: {
        fontSize: 12,
        color: '#27ae60',
        fontWeight: '500',
    }
});