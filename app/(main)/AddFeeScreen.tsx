import { Ionicons } from '@expo/vector-icons';
import React, { useState, useEffect } from "react";
import {
    ActivityIndicator,
    Alert,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    Modal,
    FlatList,
    ScrollView
} from "react-native";
import Toast from "react-native-toast-message";
import api from "../../src/services/api";
import { useAuth } from "../../src/context/AuthContext";

// Types
interface Child {
    id: string;
    name: string;
    classGrade: string;
    school: {
        name: string;
    };
}

interface School {
    id: string;
    name: string;
    email: string;
}

// --- Composant Sélecteur de Devise ---
interface CurrencySelectorProps {
    currency: string;
    setCurrency: (currency: 'CDF' | 'USD') => void;
}

const CurrencySelector: React.FC<CurrencySelectorProps> = ({ currency, setCurrency }) => (
    <View style={currencyStyles.selectorContainer}>
        <TouchableOpacity
            style={[
                currencyStyles.optionButton,
                currency === 'CDF' && currencyStyles.selectedButton
            ]}
            onPress={() => setCurrency('CDF')}
        >
            <Text style={[
                currencyStyles.optionText,
                currency === 'CDF' && currencyStyles.selectedText
            ]}>
                CDF 🇨🇩
            </Text>
        </TouchableOpacity>
        <TouchableOpacity
            style={[
                currencyStyles.optionButton,
                currency === 'USD' && currencyStyles.selectedButton
            ]}
            onPress={() => setCurrency('USD')}
        >
            <Text style={[
                currencyStyles.optionText,
                currency === 'USD' && currencyStyles.selectedText
            ]}>
                USD 💵
            </Text>
        </TouchableOpacity>
    </View>
);

// --- Composant Principal AddFeeScreen ---
export default function AddFeeScreen({ navigation }: any) {
    const { user } = useAuth();
    
    // Form state
    const [feeType, setFeeType] = useState("");
    const [amount, setAmount] = useState("");
    const [currency, setCurrency] = useState<'CDF' | 'USD'>("CDF");
    const [dueDate, setDueDate] = useState("");
    const [description, setDescription] = useState("");
    const [childId, setChildId] = useState("");
    const [selectedChild, setSelectedChild] = useState<Child | null>(null);
    
    // Données dynamiques
    const [children, setChildren] = useState<Child[]>([]);
    const [loadingChildren, setLoadingChildren] = useState(false);
    const [showChildrenModal, setShowChildrenModal] = useState(false);
    
    const [loading, setLoading] = useState(false);

    // Types de frais prédéfinis
    const FEE_TYPES = [
        "Minerval",
        "Frais de Cantine", 
        "Frais d'Uniforme",
        "Frais de Transport",
        "Frais d'Examen",
        "Frais d'Inscription",
        "Frais de Matériel",
        "Frais de Laboratoire",
        "Frais de Bibliothèque",
        "Frais de Sport",
        "Frais de Sortie",
        "Autres frais"
    ];

    // Charger les enfants au montage
    useEffect(() => {
        loadChildren();
    }, []);

    const loadChildren = async () => {
        setLoadingChildren(true);
        try {
            const response = await api.get('/children');
            setChildren(response.data);
        } catch (error: any) {
            console.error("Erreur chargement enfants:", error);
            Alert.alert("Erreur", "Impossible de charger la liste des enfants");
        } finally {
            setLoadingChildren(false);
        }
    };

    // Fonction d'affichage de Toast
    const showToast = (type: "success" | "error", text1: string, text2?: string) =>
        Toast.show({ type, text1, text2, position: "bottom" });

    // Sélectionner un enfant
    const selectChild = (child: Child) => {
        setSelectedChild(child);
        setChildId(child.id);
        setShowChildrenModal(false);
    };

    // Validation du formulaire
    const validateForm = () => {
        if (!feeType.trim()) return "Veuillez sélectionner un type de frais.";
        if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
            return "Veuillez fournir un montant valide supérieur à 0.";
        }
        if (Number(amount) > 10000000) {
            return "Le montant semble trop élevé. Veuillez vérifier.";
        }
        if (!childId) return "Veuillez sélectionner un enfant.";
        
        // Validation de la date si fournie
        if (dueDate) {
            const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
            if (!dateRegex.test(dueDate)) {
                return "Le format de date doit être AAAA-MM-JJ (ex: 2024-12-31)";
            }
            const inputDate = new Date(dueDate);
            if (isNaN(inputDate.getTime())) {
                return "La date fournie est invalide.";
            }
        }

        return null;
    };

    // Fonction de soumission
    const handleSubmit = async () => {
        const error = validateForm();
        if (error) {
            Alert.alert("Validation", error);
            return;
        }
        
        setLoading(true);
        try {
            const feeData = {
                childId,
                feeType: feeType.trim(),
                amount: Number(amount),
                currency,
                dueDate: dueDate ? new Date(dueDate).toISOString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 jours par défaut
                description: description.trim() || `${feeType} pour ${selectedChild?.name}`
            };

            console.log("Envoi des données frais:", feeData);

            // Appel API pour créer le frais
            await api.post("/fees/create", feeData);
            
            showToast("success", "✅ Frais créé avec succès", `Le frais a été ajouté pour ${selectedChild?.name}`);
            
            // Retour après un court délai pour voir le toast
            setTimeout(() => {
                navigation.goBack();
            }, 1500);
            
        } catch (error: any) {
            console.error("Erreur création frais:", error);
            const errorMessage = error.response?.data?.error || 
                               error.message || 
                               "Impossible de créer le frais. Vérifiez votre connexion.";
            
            Alert.alert("❌ Erreur", errorMessage);
        } finally {
            setLoading(false);
        }
    };

    // Rendu d'un enfant dans la liste
    const renderChildItem = ({ item }: { item: Child }) => (
        <TouchableOpacity
            style={[
                styles.childItem,
                selectedChild?.id === item.id && styles.childItemSelected
            ]}
            onPress={() => selectChild(item)}
        >
            <View style={styles.childInfo}>
                <Text style={styles.childName}>{item.name}</Text>
                <Text style={styles.childDetails}>
                    {item.classGrade} • {item.school.name}
                </Text>
            </View>
            {selectedChild?.id === item.id && (
                <Ionicons name="checkmark-circle" size={20} color="#2E7D32" />
            )}
        </TouchableOpacity>
    );

    // Rendu d'un type de frais
    const renderFeeType = ({ item }: { item: string }) => (
        <TouchableOpacity
            style={[
                styles.feeTypeItem,
                feeType === item && styles.feeTypeItemSelected
            ]}
            onPress={() => setFeeType(item)}
        >
            <Text style={[
                styles.feeTypeText,
                feeType === item && styles.feeTypeTextSelected
            ]}>
                {item}
            </Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.title}>Nouveau Frais Scolaire</Text>
                <View style={{ width: 30 }} /> 
            </View>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                <View style={styles.form}>
                    
                    {/* Sélection de l'enfant */}
                    <Text style={styles.label}>👦 Enfant concerné *</Text>
                    <TouchableOpacity 
                        style={styles.childSelector}
                        onPress={() => setShowChildrenModal(true)}
                    >
                        <View style={styles.childSelectorContent}>
                            {selectedChild ? (
                                <View>
                                    <Text style={styles.selectedChildName}>{selectedChild.name}</Text>
                                    <Text style={styles.selectedChildDetails}>
                                        {selectedChild.classGrade} • {selectedChild.school.name}
                                    </Text>
                                </View>
                            ) : (
                                <Text style={styles.childPlaceholder}>Sélectionner un enfant...</Text>
                            )}
                        </View>
                        <Ionicons name="chevron-down" size={20} color="#999" />
                    </TouchableOpacity>

                    {/* Type de frais */}
                    <Text style={styles.label}>📝 Type de frais *</Text>
                    <FlatList
                        data={FEE_TYPES}
                        renderItem={renderFeeType}
                        keyExtractor={(item) => item}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.feeTypesList}
                    />

                    {/* Montant et Devise */}
                    <View style={styles.amountContainer}>
                        <View style={styles.amountInputContainer}>
                            <Text style={styles.label}>💰 Montant *</Text>
                            <TextInput 
                                style={styles.amountInput} 
                                placeholder="Ex: 25000" 
                                value={amount} 
                                onChangeText={setAmount} 
                                keyboardType="numeric" 
                            />
                        </View>
                        
                        <View style={styles.currencyContainer}>
                            <Text style={styles.label}>💱 Devise</Text>
                            <CurrencySelector currency={currency} setCurrency={setCurrency} />
                        </View>
                    </View>

                    {/* Date d'échéance */}
                    <Text style={styles.label}>📅 Date d'échéance</Text>
                    <View style={styles.dateContainer}>
                        <TextInput 
                            style={styles.dateInput} 
                            placeholder="AAAA-MM-JJ (Optionnel)" 
                            value={dueDate} 
                            onChangeText={setDueDate} 
                        />
                        <Text style={styles.dateHint}>
                            Ex: 2024-12-31 • Laisser vide pour 30 jours
                        </Text>
                    </View>

                    {/* Description */}
                    <Text style={styles.label}>📋 Description (Optionnel)</Text>
                    <TextInput 
                        style={styles.descriptionInput} 
                        placeholder="Description détaillée du frais..." 
                        value={description} 
                        onChangeText={setDescription} 
                        multiline
                        numberOfLines={3}
                    />

                    {/* Bouton de soumission */}
                    <TouchableOpacity 
                        style={[
                            styles.submitButton, 
                            loading && styles.submitButtonDisabled,
                            (!feeType || !amount || !childId) && styles.submitButtonIncomplete
                        ]} 
                        onPress={handleSubmit} 
                        disabled={loading || !feeType || !amount || !childId}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <>
                                <Ionicons name="add-circle" size={20} color="#fff" />
                                <Text style={styles.submitButtonText}>
                                    Créer le Frais
                                </Text>
                            </>
                        )}
                    </TouchableOpacity>

                    {(!feeType || !amount || !childId) && (
                        <Text style={styles.hintText}>
                            * Remplissez tous les champs obligatoires pour continuer
                        </Text>
                    )}
                </View>
            </ScrollView>

            {/* Modal de sélection des enfants */}
            <Modal
                visible={showChildrenModal}
                animationType="slide"
                presentationStyle="pageSheet"
            >
                <SafeAreaView style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>👦 Sélectionner un enfant</Text>
                        <TouchableOpacity 
                            onPress={() => setShowChildrenModal(false)}
                            style={styles.closeButton}
                        >
                            <Ionicons name="close" size={24} color="#333" />
                        </TouchableOpacity>
                    </View>

                    {loadingChildren ? (
                        <View style={styles.loaderContainer}>
                            <ActivityIndicator size="large" color="#2E7D32" />
                            <Text style={styles.loadingText}>Chargement des enfants...</Text>
                        </View>
                    ) : (
                        <FlatList
                            data={children}
                            keyExtractor={(item) => item.id}
                            renderItem={renderChildItem}
                            ListEmptyComponent={
                                <View style={styles.emptyContainer}>
                                    <Ionicons name="people-outline" size={48} color="#CCC" />
                                    <Text style={styles.emptyText}>Aucun enfant trouvé</Text>
                                    <Text style={styles.emptySubtext}>
                                        Ajoutez d'abord un enfant pour créer des frais
                                    </Text>
                                </View>
                            }
                        />
                    )}
                </SafeAreaView>
            </Modal>

            <Toast />
        </SafeAreaView>
    );
}

// --- Styles pour le Composant Principal ---
const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        backgroundColor: "#f8faf9", 
    },
    scrollView: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 20,
        backgroundColor: "#fff",
        borderBottomWidth: 1,
        borderBottomColor: "#eee",
        elevation: 2,
    },
    backButton: {
        padding: 4,
    },
    title: { 
        fontSize: 18, 
        fontWeight: "700", 
        color: "#333" 
    },
    form: { 
        backgroundColor: "#fff", 
        margin: 20,
        padding: 20, 
        borderRadius: 16, 
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3 
    },
    label: { 
        fontSize: 14, 
        color: "#2E7D32",
        marginBottom: 8,
        fontWeight: '600',
    },
    
    // Sélection d'enfant
    childSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: "#ddd", 
        padding: 16, 
        borderRadius: 12, 
        backgroundColor: "#fafafa",
        marginBottom: 20,
    },
    childSelectorContent: {
        flex: 1,
    },
    childPlaceholder: {
        color: '#999',
        fontSize: 16,
    },
    selectedChildName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 2,
    },
    selectedChildDetails: {
        fontSize: 14,
        color: '#666',
    },
    
    // Types de frais
    feeTypesList: {
        paddingBottom: 8,
        marginBottom: 20,
    },
    feeTypeItem: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: '#f5f5f5',
        borderRadius: 20,
        marginRight: 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    feeTypeItemSelected: {
        backgroundColor: '#2E7D32',
        borderColor: '#2E7D32',
    },
    feeTypeText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
    },
    feeTypeTextSelected: {
        color: '#fff',
        fontWeight: '600',
    },
    
    // Montant et devise
    amountContainer: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 20,
    },
    amountInputContainer: {
        flex: 2,
    },
    amountInput: {
        borderWidth: 1, 
        borderColor: "#ddd", 
        padding: 16, 
        borderRadius: 12, 
        backgroundColor: "#fafafa",
        fontSize: 16,
        color: '#333',
        fontWeight: '600',
    },
    currencyContainer: {
        flex: 1,
    },
    
    // Date
    dateContainer: {
        marginBottom: 20,
    },
    dateInput: {
        borderWidth: 1, 
        borderColor: "#ddd", 
        padding: 16, 
        borderRadius: 12, 
        backgroundColor: "#fafafa",
        fontSize: 16,
        color: '#333',
    },
    dateHint: {
        fontSize: 12,
        color: '#666',
        marginTop: 6,
        fontStyle: 'italic',
    },
    
    // Description
    descriptionInput: {
        borderWidth: 1, 
        borderColor: "#ddd", 
        padding: 16, 
        borderRadius: 12, 
        backgroundColor: "#fafafa",
        fontSize: 16,
        color: '#333',
        textAlignVertical: 'top',
        minHeight: 80,
        marginBottom: 24,
    },
    
    // Bouton de soumission
    submitButton: { 
        backgroundColor: "#2E7D32", 
        padding: 18, 
        borderRadius: 12, 
        alignItems: "center",
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        shadowColor: '#2E7D32',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    submitButtonDisabled: { 
        opacity: 0.6, 
    },
    submitButtonIncomplete: {
        backgroundColor: "#BDBDBD",
    },
    submitButtonText: { 
        color: "#fff", 
        fontWeight: "700",
        fontSize: 16
    },
    hintText: {
        fontSize: 12,
        color: "#666",
        textAlign: "center",
        marginTop: 12,
        fontStyle: "italic",
    },
    
    // Modal enfants
    modalContainer: { 
        flex: 1, 
        backgroundColor: '#fff' 
    },
    modalHeader: {
        flexDirection: 'row', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        padding: 20, 
        borderBottomWidth: 1, 
        borderBottomColor: '#eee',
        backgroundColor: '#f9f9f9',
    },
    modalTitle: { 
        fontSize: 18, 
        fontWeight: '700', 
        color: '#333' 
    },
    closeButton: {
        padding: 4,
    },
    childItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        backgroundColor: '#fff',
    },
    childItemSelected: {
        backgroundColor: '#F0F9F0',
    },
    childInfo: {
        flex: 1,
    },
    childName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    childDetails: {
        fontSize: 14,
        color: '#666',
    },
    loaderContainer: {
        alignItems: 'center',
        padding: 40,
    },
    loadingText: {
        marginTop: 12,
        color: '#666',
        fontSize: 14,
    },
    emptyContainer: {
        alignItems: 'center',
        padding: 40,
    },
    emptyText: {
        fontSize: 16,
        color: '#666',
        marginTop: 12,
        fontWeight: '500',
    },
    emptySubtext: {
        fontSize: 14,
        color: '#999',
        marginTop: 4,
        textAlign: 'center',
    },
});

// --- Styles pour le Sélecteur de Devise ---
const currencyStyles = StyleSheet.create({
    selectorContainer: {
        flexDirection: 'row',
        backgroundColor: '#fafafa',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#ddd',
        overflow: 'hidden',
        marginTop: 8,
    },
    optionButton: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
    },
    selectedButton: {
        backgroundColor: '#2E7D32',
    },
    optionText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
    },
    selectedText: {
        color: '#fff',
    },
});