import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import Toast from "react-native-toast-message";
import { RefreshControl } from 'react-native';
import api from "../../src/services/api";
import { useAuth } from "../../src/context/AuthContext";

// --- Interfaces de Données ---
interface Student {
    id: string;
    name: string;
    classGrade: string;
    paid: boolean;
}

interface FeeDetail {
    id: string;
    fee_name: string;
    amount: number;
    currency: string;
    due_date: string | null;
    status: 'paid' | 'pending' | 'partially_paid';
    students: Student[];
    description?: string;
    school?: {
        id: string;
        name: string;
    };
}

// --- Composant Principal ---
export default function FeeDetailScreen({ route, navigation }: any) {
    const { feeId } = route.params; 
    const { user } = useAuth();
    
    const [fee, setFee] = useState<FeeDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Fonction de chargement des données
    const loadFee = async (showRefresh = false) => {
        if (!showRefresh) setLoading(true);
        else setRefreshing(true);

        try {
            // Endpoint adapté selon le rôle de l'utilisateur
            let endpoint = '';
            
            if (user?.role === 'school') {
                endpoint = `/schools/fees/${feeId}`;
            } else if (user?.role === 'parent') {
                endpoint = `/parents/fees/${feeId}`;
            } else {
                endpoint = `/fees/${feeId}`;
            }

            const response = await api.get(endpoint);
            
            if (response.data) {
                setFee(response.data);
            } else {
                throw new Error('Données non reçues');
            }
            
        } catch (error: any) {
            console.error("Erreur de chargement du frais:", error);
            
            let errorMessage = "Impossible de charger le détail du frais";
            if (error.response?.status === 404) {
                errorMessage = "Frais non trouvé";
            } else if (error.response?.status === 403) {
                errorMessage = "Vous n'avez pas accès à ce frais";
            }
            
            Toast.show({ 
                type: "error", 
                text1: "Erreur", 
                text2: errorMessage 
            });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    // Fonction pour marquer un paiement
    const handleMarkAsPaid = async (studentId: string) => {
        try {
            Toast.show({ 
                type: "info", 
                text1: "Traitement", 
                text2: "Marquage du paiement..." 
            });

            // Endpoint pour marquer comme payé (école seulement)
            await api.put(`/schools/fees/${feeId}/students/${studentId}/mark-paid`);
            
            Toast.show({ 
                type: "success", 
                text1: "Succès", 
                text2: "Paiement marqué comme complété" 
            });
            
            // Recharger les données
            loadFee(true);
            
        } catch (error: any) {
            console.error("Erreur marquage paiement:", error);
            Toast.show({ 
                type: "error", 
                text1: "Erreur", 
                text2: "Impossible de marquer le paiement" 
            });
        }
    };

    // Fonction pour initier un paiement (parent)
    const handlePayFee = async () => {
        if (!fee) return;
        
        try {
            Toast.show({ 
                type: "info", 
                text1: "Redirection", 
                text2: "Préparation du paiement..." 
            });

            // Navigation vers l'écran de paiement
            navigation.navigate('PaymentMethodScreen', { 
                feeId: fee.id,
                amount: fee.amount,
                feeName: fee.fee_name
            });
            
        } catch (error) {
            console.error("Erreur initiation paiement:", error);
            Toast.show({ 
                type: "error", 
                text1: "Erreur", 
                text2: "Impossible d'initier le paiement" 
            });
        }
    };

    // Charger les données au montage
    useEffect(() => {
        loadFee();
    }, [feeId]);

    // --- Rendu des états de chargement/erreur ---
    if (loading && !refreshing) {
        return (
            <SafeAreaView style={styles.center}>
                <ActivityIndicator size="large" color="#2E7D32" />
                <View>
                    <Text style={{ marginTop: 10, color: '#555' }}>Chargement du détail...</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (!fee) {
        return (
            <SafeAreaView style={styles.center}>
                <View style={styles.errorContainer}>
                    <Ionicons name="alert-circle-outline" size={50} color="#FF6B6B" />
                    <Text style={styles.empty}>Aucun détail de frais trouvé</Text>
                    <TouchableOpacity onPress={() => loadFee()} style={styles.retryButton}>
                        <Ionicons name="refresh" size={16} color="#fff" />
                        <Text style={styles.retryButtonText}>Réessayer</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    // --- Logique d'affichage ---
    const getStatusStyle = (status: FeeDetail['status']) => {
        switch (status) {
            case "paid":
                return styles.paid;
            case "partially_paid":
                return styles.partial;
            case "pending":
            default:
                return styles.pending;
        }
    };
    
    const formatStatus = (status: FeeDetail['status']) => {
        switch (status) {
            case "paid":
                return "Entièrement Payé";
            case "partially_paid":
                return "Partiellement Payé";
            case "pending":
            default:
                return "En Attente";
        }
    };

    const formatDate = (dateString: string | null) => {
        if (!dateString) return "Non définie";
        
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    // Statistiques des étudiants
    const paidStudents = fee.students?.filter(s => s.paid).length || 0;
    const totalStudents = fee.students?.length || 0;

    return (
        <SafeAreaView style={styles.mainContainer}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.title}>Détail du Frais</Text>
                <TouchableOpacity onPress={() => loadFee(true)} style={styles.refreshButton}>
                    <Ionicons name="refresh" size={20} color="#2E7D32" />
                </TouchableOpacity>
            </View>

            <ScrollView 
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => loadFee(true)}
                        tintColor="#2E7D32"
                    />
                }
            >
                
                {/* Résumé du Frais */}
                <View style={styles.card}>
                    <Text style={styles.feeName}>{fee.fee_name}</Text>
                    
                    {fee.description && (
                        <Text style={styles.description}>{fee.description}</Text>
                    )}
                    
                    <View style={styles.statusContainer}>
                        <Text style={[styles.status, getStatusStyle(fee.status)]}>
                            {formatStatus(fee.status)}
                        </Text>
                    </View>

                    <View style={styles.infoGrid}>
                        <View style={styles.infoItem}>
                            <Ionicons name="cash-outline" size={20} color="#4CAF50" />
                            <Text style={styles.infoLabel}>Montant</Text>
                            <Text style={styles.infoValue}>
                                {fee.amount.toLocaleString()} {fee.currency}
                            </Text>
                        </View>

                        <View style={styles.infoItem}>
                            <Ionicons name="calendar-outline" size={20} color="#FF9800" />
                            <Text style={styles.infoLabel}>Date Limite</Text>
                            <Text style={styles.infoValue}>
                                {formatDate(fee.due_date)}
                            </Text>
                        </View>
                    </View>

                    {fee.school && (
                        <View style={styles.schoolInfo}>
                            <Ionicons name="business-outline" size={16} color="#666" />
                            <Text style={styles.schoolText}>{fee.school.name}</Text>
                        </View>
                    )}

                    {/* Bouton de paiement pour les parents */}
                    {user?.role === 'parent' && fee.status !== 'paid' && (
                        <TouchableOpacity 
                            style={styles.payButton}
                            onPress={handlePayFee}
                        >
                            <Ionicons name="card-outline" size={20} color="#fff" />
                            <Text style={styles.payButtonText}>Payer ce frais</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* Section Élèves Concernés */}
                <View style={[styles.section, { marginTop: 20 }]}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionTitleRow}>
                            <Ionicons name="people-outline" size={20} color="#333" />
                            <Text style={styles.sectionTitle}>
                                Élèves Concernés ({totalStudents})
                            </Text>
                        </View>
                        <View style={styles.statsBadge}>
                            <Text style={styles.statsText}>
                                {paidStudents}/{totalStudents} payés
                            </Text>
                        </View>
                    </View>

                    <View style={styles.list}>
                        {fee.students?.length ? (
                            fee.students.map((student) => (
                                <View key={student.id} style={styles.studentRow}>
                                    <View style={styles.studentInfo}>
                                        <Text style={styles.studentName}>{student.name}</Text>
                                        <Text style={styles.studentClass}>{student.classGrade}</Text>
                                    </View>
                                    
                                    <View style={styles.studentActions}>
                                        <Text style={[
                                            styles.studentStatus, 
                                            student.paid ? styles.paid : styles.pending
                                        ]}>
                                            {student.paid ? "Payé" : "En attente"}
                                        </Text>
                                        
                                        {/* Bouton pour marquer comme payé (école seulement) */}
                                        {user?.role === 'school' && !student.paid && (
                                            <TouchableOpacity 
                                                style={styles.markPaidButton}
                                                onPress={() => handleMarkAsPaid(student.id)}
                                            >
                                                <Ionicons name="checkmark" size={14} color="#fff" />
                                                <Text style={styles.markPaidText}>Marquer payé</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>
                            ))
                        ) : (
                            <View style={styles.emptyState}>
                                <Ionicons name="people-outline" size={40} color="#E0E0E0" />
                                <Text style={styles.empty}>Aucun élève associé à ce frais</Text>
                            </View>
                        )}
                    </View>
                </View>
            </ScrollView>
            <Toast />
        </SafeAreaView>
    );
}

// --- Styles ---
const styles = StyleSheet.create({
    mainContainer: { 
        flex: 1, 
        backgroundColor: "#f8faf9", 
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 30,
    },
    center: { 
        flex: 1, 
        justifyContent: "center", 
        alignItems: "center",
        backgroundColor: "#f8faf9",
    },
    errorContainer: {
        alignItems: 'center',
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 20,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    backButton: {
        padding: 5,
    },
    refreshButton: {
        padding: 5,
    },
    title: { 
        fontSize: 18, 
        fontWeight: "700", 
        color: "#1A237E" 
    },
    card: { 
        backgroundColor: "#fff", 
        padding: 20, 
        borderRadius: 16, 
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4 
    },
    feeName: { 
        fontSize: 22, 
        fontWeight: "800", 
        color: "#1A237E", 
        marginBottom: 8 
    },
    description: {
        fontSize: 14,
        color: "#666",
        marginBottom: 15,
        lineHeight: 20,
    },
    statusContainer: {
        marginBottom: 20,
    },
    status: { 
        fontSize: 16, 
        fontWeight: "700", 
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 20,
        alignSelf: 'flex-start',
    },
    paid: { 
        color: "#2E7D32",
        backgroundColor: "#E8F5E9",
    },
    pending: { 
        color: "#FF9800",
        backgroundColor: "#FFF3E0",
    },
    partial: {
        color: "#2196F3",
        backgroundColor: "#E3F2FD",
    },
    infoGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 15,
    },
    infoItem: {
        alignItems: 'center',
        flex: 1,
    },
    infoLabel: {
        fontSize: 12,
        color: "#666",
        marginTop: 4,
        marginBottom: 2,
    },
    infoValue: {
        fontSize: 16,
        fontWeight: '600',
        color: "#333",
    },
    schoolInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
    },
    schoolText: {
        fontSize: 14,
        color: "#666",
        marginLeft: 6,
    },
    payButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: "#2E7D32",
        paddingVertical: 14,
        paddingHorizontal: 20,
        borderRadius: 12,
        marginTop: 15,
        gap: 8,
    },
    payButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
    section: { 
        backgroundColor: "#fff", 
        borderRadius: 16, 
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    sectionTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    sectionTitle: { 
        fontSize: 18, 
        fontWeight: "700", 
        marginLeft: 8,
        color: "#1A237E",
    },
    statsBadge: {
        backgroundColor: '#F5F5F5',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statsText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#666',
    },
    list: {
        marginTop: 5,
    },
    studentRow: { 
        flexDirection: "row", 
        justifyContent: "space-between", 
        alignItems: 'center',
        paddingVertical: 12, 
        borderBottomWidth: 1, 
        borderColor: "#f5f5f5" 
    },
    studentInfo: {
        flex: 1,
    },
    studentName: {
        fontWeight: '600',
        fontSize: 16,
        color: '#333',
    },
    studentClass: {
        fontSize: 13,
        color: '#777',
        marginTop: 2,
    },
    studentActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    studentStatus: {
        fontWeight: "700",
        fontSize: 14,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    markPaidButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#4CAF50',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        gap: 4,
    },
    markPaidText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 30,
    },
    empty: { 
        color: "#777", 
        fontSize: 14,
        textAlign: 'center',
        paddingVertical: 10,
    },
    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2E7D32',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 8,
        marginTop: 15,
        gap: 8,
    },
    retryButtonText: {
        color: '#fff',
        fontWeight: '600',
    }
});

// Ajouter l'import RefreshControl manquant
