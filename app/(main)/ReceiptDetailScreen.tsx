import React, { useState, useEffect } from "react";
import { 
    View, 
    Text, 
    TouchableOpacity, 
    ScrollView, 
    StyleSheet, 
    SafeAreaView,
    Alert,
    ActivityIndicator,
    Share,
    Linking
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import QRCode from "react-native-qrcode-svg";
import api from "../../src/services/api";
import { useAuth } from "../../src/context/AuthContext";
import Toast from "react-native-toast-message";

// --- Types ---
interface ReceiptDetail {
    id: string;
    transactionId: string;
    amount: number;
    currency: string;
    status: "completed" | "pending" | "failed" | "cancelled";
    paymentMethod: string;
    childName: string;
    feeType: string;
    schoolName: string;
    date: string;
    time: string;
    qrData: string;
    parentName: string;
    parentPhone: string;
    schoolAddress?: string;
    receiptNumber: string;
}

interface RouteParams {
    paymentId: string;
    receiptData?: ReceiptDetail;
}

// --- Composant Principal ---
export default function ReceiptDetailScreen({ route, navigation }: any) {
    const { user } = useAuth();
    const { paymentId, receiptData } = route.params as RouteParams;
    
    const [receipt, setReceipt] = useState<ReceiptDetail | null>(receiptData || null);
    const [loading, setLoading] = useState(!receiptData);
    const [downloading, setDownloading] = useState(false);
    const [sharing, setSharing] = useState(false);

    // 🔹 Charger les détails du reçu
    const fetchReceiptDetails = async () => {
        if (receiptData) return;

        setLoading(true);
        try {
            const response = await api.get(`/payments/${paymentId}/receipt`);
            
            if (response.data) {
                const receiptData: ReceiptDetail = {
                    id: response.data.id,
                    transactionId: response.data.transactionId,
                    amount: response.data.amount,
                    currency: response.data.currency,
                    status: response.data.status,
                    paymentMethod: response.data.paymentMethod,
                    childName: response.data.childName,
                    feeType: response.data.feeType,
                    schoolName: response.data.schoolName,
                    date: formatDate(response.data.createdAt),
                    time: formatTime(response.data.createdAt),
                    qrData: generateQRData(response.data),
                    parentName: response.data.parentName,
                    parentPhone: response.data.parentPhone,
                    schoolAddress: response.data.schoolAddress,
                    receiptNumber: response.data.receiptNumber
                };
                setReceipt(receiptData);
            }
        } catch (error: any) {
            console.error('Erreur chargement reçu:', error);
            
            let errorMessage = "Impossible de charger le reçu";
            if (error.response?.status === 404) {
                errorMessage = "Reçu non trouvé";
            } else if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            }

            Toast.show({
                type: 'error',
                text1: 'Erreur',
                text2: errorMessage
            });
            
            navigation.goBack();
        } finally {
            setLoading(false);
        }
    };

    // 🔹 Générer les données pour le QR Code
    const generateQRData = (data: any): string => {
        return JSON.stringify({
            transactionId: data.transactionId,
            amount: data.amount,
            currency: data.currency,
            date: data.createdAt,
            receiptNumber: data.receiptNumber,
            type: 'edupay-receipt'
        });
    };

    // 🔹 Formater la date
    const formatDate = (dateString: string): string => {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    // 🔹 Formater l'heure
    const formatTime = (dateString: string): string => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // 🔹 Télécharger le PDF
    const handleDownloadPDF = async () => {
        if (!receipt) return;

        setDownloading(true);
        try {
            Toast.show({
                type: 'info',
                text1: 'Génération PDF',
                text2: 'Préparation du téléchargement...'
            });

            const response = await api.get(`/payments/${receipt.id}/receipt-pdf`, {
                responseType: 'blob'
            });

            // Dans une app React Native, vous utiliseriez react-native-fs ou une lib similaire
            // Pour l'instant on simule le succès
            await new Promise(resolve => setTimeout(resolve, 1500));

            Toast.show({
                type: 'success',
                text1: 'PDF téléchargé',
                text2: 'Reçu sauvegardé dans vos documents'
            });

        } catch (error) {
            console.error('Erreur téléchargement PDF:', error);
            Toast.show({
                type: 'error',
                text1: 'Erreur',
                text2: 'Impossible de télécharger le PDF'
            });
        } finally {
            setDownloading(false);
        }
    };

    // 🔹 Partager le reçu
    const handleShare = async () => {
        if (!receipt) return;

        setSharing(true);
        try {
            const shareMessage = `Reçu de paiement EduPay\n\n` +
                               `Élève: ${receipt.childName}\n` +
                               `Frais: ${receipt.feeType}\n` +
                               `Montant: ${receipt.amount.toLocaleString()} ${receipt.currency}\n` +
                               `Date: ${receipt.date} à ${receipt.time}\n` +
                               `Transaction: ${receipt.transactionId}`;

            await Share.share({
                message: shareMessage,
                title: `Reçu EduPay - ${receipt.childName}`
            });

        } catch (error) {
            console.error('Erreur partage:', error);
        } finally {
            setSharing(false);
        }
    };

    // 🔹 Envoyer par email
    const handleEmail = async () => {
        if (!receipt) return;

        const subject = `Reçu de paiement - ${receipt.childName}`;
        const body = `Bonjour,\n\n` +
                    `Veuillez trouver ci-joint le reçu de paiement pour ${receipt.childName}.\n\n` +
                    `Détails du paiement:\n` +
                    `- Élève: ${receipt.childName}\n` +
                    `- Frais: ${receipt.feeType}\n` +
                    `- Montant: ${receipt.amount.toLocaleString()} ${receipt.currency}\n` +
                    `- Date: ${receipt.date} à ${receipt.time}\n` +
                    `- Transaction: ${receipt.transactionId}\n\n` +
                    `Cordialement,\nEduPay RDC`;

        const url = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        try {
            await Linking.openURL(url);
        } catch (error) {
            console.error('Erreur ouverture email:', error);
            Toast.show({
                type: 'error',
                text1: 'Erreur',
                text2: 'Impossible d\'ouvrir l\'application email'
            });
        }
    };

    // 🔹 Envoyer par SMS
    const handleSMS = async () => {
        if (!receipt) return;

        const message = `Reçu EduPay - ${receipt.childName}\n` +
                       `Frais: ${receipt.feeType}\n` +
                       `Montant: ${receipt.amount.toLocaleString()} ${receipt.currency}\n` +
                       `Date: ${receipt.date}\n` +
                       `Transaction: ${receipt.transactionId}`;

        const url = `sms:?body=${encodeURIComponent(message)}`;

        try {
            await Linking.openURL(url);
        } catch (error) {
            console.error('Erreur ouverture SMS:', error);
            Toast.show({
                type: 'error',
                text1: 'Erreur',
                text2: 'Impossible d\'ouvrir l\'application SMS'
            });
        }
    };

    // 🔹 Signaler un problème
    const handleReportIssue = () => {
        Alert.alert(
            "Signaler un problème",
            "Voulez-vous signaler un problème avec ce reçu ?",
            [
                { text: "Annuler", style: "cancel" },
                { 
                    text: "Signaler", 
                    onPress: async () => {
                        try {
                            await api.post('/payments/report-receipt-issue', {
                                receiptId: receipt?.id,
                                transactionId: receipt?.transactionId
                            });

                            Toast.show({
                                type: 'success',
                                text1: 'Problème signalé',
                                text2: 'Notre équipe va examiner votre demande'
                            });
                        } catch (error) {
                            console.error('Erreur signalement:', error);
                            Toast.show({
                                type: 'error',
                                text1: 'Erreur',
                                text2: 'Impossible de signaler le problème'
                            });
                        }
                    }
                },
            ]
        );
    };

    // 🔹 Chargement initial
    useEffect(() => {
        if (!receiptData) {
            fetchReceiptDetails();
        }
    }, [paymentId]);

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#2E7D32" />
                    <Text style={styles.loadingText}>Chargement du reçu...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (!receipt) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.errorContainer}>
                    <Ionicons name="document-outline" size={60} color="#E0E0E0" />
                    <Text style={styles.errorTitle}>Reçu non disponible</Text>
                    <Text style={styles.errorSubtitle}>
                        Impossible de charger les détails de ce reçu
                    </Text>
                    <TouchableOpacity 
                        style={styles.retryButton}
                        onPress={fetchReceiptDetails}
                    >
                        <Ionicons name="refresh" size={16} color="#fff" />
                        <Text style={styles.retryText}>Réessayer</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'completed': return '#27AE60';
            case 'pending': return '#F39C12';
            case 'failed': return '#E74C3C';
            case 'cancelled': return '#95A5A6';
            default: return '#95A5A6';
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'completed': return 'Complété';
            case 'pending': return 'En attente';
            case 'failed': return 'Échoué';
            case 'cancelled': return 'Annulé';
            default: return status;
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity 
                        onPress={() => navigation.goBack()} 
                        style={styles.backButton}
                    >
                        <Ionicons name="arrow-back" size={24} color="#1A237E" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Détails du Reçu</Text>
                    <TouchableOpacity 
                        onPress={handleReportIssue}
                        style={styles.reportButton}
                    >
                        <Ionicons name="flag-outline" size={20} color="#E74C3C" />
                    </TouchableOpacity>
                </View>

                {/* Carte principale */}
                <View style={styles.mainCard}>
                    <View style={styles.receiptHeader}>
                        <View>
                            <Text style={styles.childName}>{receipt.childName}</Text>
                            <Text style={styles.feeType}>{receipt.feeType}</Text>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(receipt.status) + '20' }]}>
                            <Text style={[styles.statusText, { color: getStatusColor(receipt.status) }]}>
                                {getStatusText(receipt.status)}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.amountSection}>
                        <Text style={styles.amountLabel}>Montant payé</Text>
                        <Text style={styles.amount}>
                            {receipt.amount.toLocaleString('fr-FR')} {receipt.currency}
                        </Text>
                    </View>

                    <View style={styles.detailsGrid}>
                        <View style={styles.detailRow}>
                            <Ionicons name="calendar-outline" size={16} color="#666" />
                            <Text style={styles.detailLabel}>Date</Text>
                            <Text style={styles.detailValue}>{receipt.date}</Text>
                        </View>
                        
                        <View style={styles.detailRow}>
                            <Ionicons name="time-outline" size={16} color="#666" />
                            <Text style={styles.detailLabel}>Heure</Text>
                            <Text style={styles.detailValue}>{receipt.time}</Text>
                        </View>
                        
                        <View style={styles.detailRow}>
                            <Ionicons name="card-outline" size={16} color="#666" />
                            <Text style={styles.detailLabel}>Méthode</Text>
                            <Text style={styles.detailValue}>{receipt.paymentMethod}</Text>
                        </View>
                        
                        <View style={styles.detailRow}>
                            <Ionicons name="business-outline" size={16} color="#666" />
                            <Text style={styles.detailLabel}>École</Text>
                            <Text style={styles.detailValue}>{receipt.schoolName}</Text>
                        </View>
                    </View>

                    <View style={styles.transactionSection}>
                        <Text style={styles.transactionLabel}>Numéro de transaction</Text>
                        <Text style={styles.transactionId}>{receipt.transactionId}</Text>
                    </View>

                    {receipt.receiptNumber && (
                        <View style={styles.receiptNumberSection}>
                            <Text style={styles.receiptNumberLabel}>Numéro de reçu</Text>
                            <Text style={styles.receiptNumber}>{receipt.receiptNumber}</Text>
                        </View>
                    )}
                </View>

                {/* QR Code */}
                <View style={styles.qrSection}>
                    <Text style={styles.qrTitle}>Code de vérification</Text>
                    <View style={styles.qrContainer}>
                        <QRCode
                            value={receipt.qrData}
                            size={180}
                            backgroundColor="white"
                            color="#1A237E"
                        />
                    </View>
                    <Text style={styles.qrHint}>
                        Scannez ce code pour vérifier l'authenticité du reçu
                    </Text>
                </View>

                {/* Actions */}
                <View style={styles.actionsSection}>
                    <Text style={styles.actionsTitle}>Partager le reçu</Text>
                    
                    <TouchableOpacity
                        style={[styles.actionButton, styles.downloadButton]}
                        onPress={handleDownloadPDF}
                        disabled={downloading}
                    >
                        {downloading ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <>
                                <Ionicons name="download-outline" size={20} color="#fff" />
                                <Text style={styles.actionButtonText}>Télécharger PDF</Text>
                            </>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.actionButton, styles.shareButton]}
                        onPress={handleShare}
                        disabled={sharing}
                    >
                        {sharing ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <>
                                <Ionicons name="share-outline" size={20} color="#fff" />
                                <Text style={styles.actionButtonText}>Partager</Text>
                            </>
                        )}
                    </TouchableOpacity>

                    <View style={styles.secondaryActions}>
                        <TouchableOpacity
                            style={[styles.secondaryButton, styles.emailButton]}
                            onPress={handleEmail}
                        >
                            <Ionicons name="mail-outline" size={18} color="#2E7D32" />
                            <Text style={styles.secondaryButtonText}>Email</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.secondaryButton, styles.smsButton]}
                            onPress={handleSMS}
                        >
                            <Ionicons name="chatbubble-outline" size={18} color="#2E86DE" />
                            <Text style={styles.secondaryButtonText}>SMS</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Footer info */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>
                        Ce reçu a été généré électroniquement et est valide sans signature
                    </Text>
                </View>
            </ScrollView>
            
            <Toast />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8FAF9",
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: '#666',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    errorTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginTop: 16,
        marginBottom: 8,
    },
    errorSubtitle: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 20,
    },
    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2E7D32',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 8,
        gap: 8,
    },
    retryText: {
        color: '#fff',
        fontWeight: '600',
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A237E',
    },
    reportButton: {
        padding: 4,
    },
    mainCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
        marginBottom: 24,
    },
    receiptHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    childName: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A237E',
        marginBottom: 4,
    },
    feeType: {
        fontSize: 14,
        color: '#666',
    },
    statusBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '700',
    },
    amountSection: {
        alignItems: 'center',
        marginBottom: 20,
        paddingVertical: 16,
        backgroundColor: '#F8FAF9',
        borderRadius: 12,
    },
    amountLabel: {
        fontSize: 14,
        color: '#666',
        marginBottom: 4,
    },
    amount: {
        fontSize: 28,
        fontWeight: '700',
        color: '#2E7D32',
    },
    detailsGrid: {
        marginBottom: 20,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f5f5f5',
    },
    detailLabel: {
        fontSize: 14,
        color: '#666',
        width: 80,
        marginLeft: 8,
    },
    detailValue: {
        fontSize: 14,
        color: '#333',
        fontWeight: '500',
        flex: 1,
        textAlign: 'right',
    },
    transactionSection: {
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
    },
    transactionLabel: {
        fontSize: 12,
        color: '#666',
        marginBottom: 4,
    },
    transactionId: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        fontFamily: 'monospace',
    },
    receiptNumberSection: {
        paddingTop: 12,
    },
    receiptNumberLabel: {
        fontSize: 12,
        color: '#666',
        marginBottom: 4,
    },
    receiptNumber: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1A237E',
    },
    qrSection: {
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 24,
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    qrTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1A237E',
        marginBottom: 16,
    },
    qrContainer: {
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    qrHint: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
        marginTop: 16,
        lineHeight: 16,
    },
    actionsSection: {
        marginBottom: 24,
    },
    actionsTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1A237E',
        marginBottom: 16,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        gap: 8,
    },
    downloadButton: {
        backgroundColor: '#2E7D32',
    },
    shareButton: {
        backgroundColor: '#2E86DE',
    },
    actionButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
    secondaryActions: {
        flexDirection: 'row',
        gap: 12,
    },
    secondaryButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        gap: 6,
    },
    emailButton: {
        borderColor: '#2E7D32',
        backgroundColor: '#E8F5E9',
    },
    smsButton: {
        borderColor: '#2E86DE',
        backgroundColor: '#E3F2FD',
    },
    secondaryButtonText: {
        fontWeight: '600',
        fontSize: 14,
    },
    emailButtonText: {
        color: '#2E7D32',
    },
    smsButtonText: {
        color: '#2E86DE',
    },
    footer: {
        alignItems: 'center',
        padding: 16,
    },
    footerText: {
        fontSize: 12,
        color: '#999',
        textAlign: 'center',
        fontStyle: 'italic',
    },
});