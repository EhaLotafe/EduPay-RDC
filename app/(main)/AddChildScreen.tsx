// app/(main)/AddChildScreen.tsx
import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    Image,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    Modal,
    FlatList,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/context/AuthContext";
import { useParent } from "../../src/context/ParentContext"; // ← AJOUT IMPORT CONTEXTE PARENT
import api from "../../src/services/api";

// Types
interface School {
  id: string;
  name: string;
  email: string;
}

interface FeeType {
  key: string;
  label: string;
  amount: string;
  selected: boolean;
}

export default function AddChildScreen({ navigation }: any) {
    const { user } = useAuth();
    const { refreshData } = useParent(); // ← POUR RAFRAÎCHIR LES DONNÉES APRÈS AJOUT
    
    // Form state
    const [name, setName] = useState("");
    const [classGrade, setClassGrade] = useState("");
    const [schoolId, setSchoolId] = useState("");
    const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
    
    // Écoles et recherche
    const [schools, setSchools] = useState<School[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [showSchoolModal, setShowSchoolModal] = useState(false);
    const [loadingSchools, setLoadingSchools] = useState(false);

    // Frais scolaires
    const [feeTypes, setFeeTypes] = useState<FeeType[]>([
        { key: "minerval", label: "Minerval", amount: "", selected: false },
        { key: "cantine", label: "Frais de Cantine", amount: "", selected: false },
        { key: "uniforme", label: "Frais d'Uniforme", amount: "", selected: false },
        { key: "transport", label: "Frais de Transport", amount: "", selected: false },
    ]);

    const [image, setImage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Charger les écoles au montage
    useEffect(() => {
        searchSchools("");
    }, []);

    // Recherche d'écoles
    const searchSchools = async (query: string) => {
        if (query.length < 3 && query !== "") return;
        
        setLoadingSchools(true);
        try {
            const response = await api.get(`/schools/search?q=${encodeURIComponent(query)}`);
            setSchools(response.data);
        } catch (error: any) {
            console.error("Erreur recherche écoles:", error);
            Alert.alert("Erreur", "Impossible de charger les écoles");
        } finally {
            setLoadingSchools(false);
        }
    };

    // Sélectionner une école
    const selectSchool = (school: School) => {
        setSelectedSchool(school);
        setSchoolId(school.id);
        setShowSchoolModal(false);
        setSearchQuery(school.name);
    };

    // Réinitialiser la recherche
    const resetSearch = () => {
        setSearchQuery("");
        setSelectedSchool(null);
        setSchoolId("");
        setShowSchoolModal(false);
    };

    // Image Picker
    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert("Permission requise", "Veuillez autoriser l'accès à la galerie photo.");
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
        });

        if (!result.canceled) {
            setImage(result.assets[0].uri);
        }
    };

    const removeImage = () => setImage(null);

    // Gestion des frais
    const toggleFeeSelection = (index: number) => {
        const updatedFees = [...feeTypes];
        updatedFees[index].selected = !updatedFees[index].selected;
        
        // Si désélectionné, réinitialiser le montant
        if (!updatedFees[index].selected) {
            updatedFees[index].amount = "";
        }
        
        setFeeTypes(updatedFees);
    };

    const updateFeeAmount = (index: number, amount: string) => {
        const updatedFees = [...feeTypes];
        // Nettoyer l'entrée et limiter à 10 chiffres
        const cleanedAmount = amount.replace(/[^0-9]/g, '').slice(0, 10);
        updatedFees[index].amount = cleanedAmount;
        setFeeTypes(updatedFees);
    };

    // Validation améliorée
    const validateForm = () => {
        if (!name.trim()) return "Le nom complet est requis.";
        if (name.trim().length < 2) return "Le nom doit contenir au moins 2 caractères.";
        if (!classGrade.trim()) return "La classe est requise.";
        if (!schoolId) return "Veuillez sélectionner une école.";
        
        const selectedFees = feeTypes.filter(fee => fee.selected);
        if (selectedFees.length === 0) {
            return "Veuillez sélectionner au moins un type de frais.";
        }

        for (const fee of selectedFees) {
            if (!fee.amount || parseFloat(fee.amount) <= 0) {
                return `Veuillez spécifier un montant valide pour ${fee.label.toLowerCase()}.`;
            }
            if (parseFloat(fee.amount) > 1000000) {
                return `Le montant pour ${fee.label.toLowerCase()} semble trop élevé.`;
            }
        }

        return null;
    };

    // Enregistrer l'enfant
    const saveChild = async () => {
        const error = validateForm();
        if (error) {
            Alert.alert("Erreur de Validation", error);
            return;
        }

        setLoading(true);
        try {
            // Données pour l'API
            const childData = {
                name: name.trim(),
                classGrade: classGrade.trim(),
                schoolId: schoolId,
            };

            console.log("Envoi des données enfant:", childData);

            // Appel API pour créer l'enfant
            const response = await api.post('/children', childData);
            const childId = response.data.id;
            
            // Créer les frais si sélectionnés
            const selectedFees = feeTypes.filter(fee => fee.selected);
            const feePromises = selectedFees.map(fee => 
                api.post('/fees/create', {
                    childId: childId,
                    feeType: fee.key,
                    amount: parseFloat(fee.amount),
                    currency: "CDF",
                    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 jours
                    description: `${fee.label} pour ${name.trim()} - ${classGrade.trim()}`
                })
            );

            // Attendre que tous les frais soient créés
            await Promise.all(feePromises);

            // Rafraîchir les données du parent
            await refreshData();

            Alert.alert(
                "✅ Succès", 
                `${name} a été ajouté avec succès !\n\nLes frais scolaires ont été configurés.`,
                [{ 
                    text: "OK", 
                    onPress: () => navigation.goBack() 
                }]
            );

        } catch (error: any) {
            console.error("Erreur enregistrement:", error);
            const errorMessage = error.response?.data?.error || 
                               error.message || 
                               "Impossible d'ajouter l'enfant. Vérifiez votre connexion.";
            
            Alert.alert("❌ Erreur", errorMessage);
        } finally {
            setLoading(false);
        }
    };

    // Calculer le total des frais sélectionnés
    const calculateTotalFees = () => {
        return feeTypes
            .filter(fee => fee.selected && fee.amount)
            .reduce((total, fee) => total + parseFloat(fee.amount), 0);
    };

    const totalFees = calculateTotalFees();
    const hasSelectedFees = feeTypes.some(fee => fee.selected);

    // Rendu d'une école dans la liste
    const renderSchoolItem = ({ item }: { item: School }) => (
        <TouchableOpacity
            style={styles.schoolItem}
            onPress={() => selectSchool(item)}
        >
            <View style={styles.schoolIcon}>
                <Ionicons name="business-outline" size={20} color="#2E7D32" />
            </View>
            <View style={styles.schoolInfo}>
                <Text style={styles.schoolName}>{item.name}</Text>
                <Text style={styles.schoolEmail}>{item.email}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#999" />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
                {/* HEADER */}
                <View style={styles.header}>
                    <TouchableOpacity 
                        onPress={() => navigation.goBack()} 
                        style={styles.iconButton}
                        disabled={loading}
                    >
                        <Ionicons name="arrow-back-outline" size={24} color="#333" />
                    </TouchableOpacity>
                    <Text style={styles.title}>Ajouter un Enfant</Text>
                    <View style={{ width: 24 }} />
                </View>

                {/* FORM */}
                <ScrollView 
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    
                    <Text style={styles.sectionTitle}>📸 Photo & Informations</Text>
                    
                    {/* Photo */}
                    <TouchableOpacity 
                        style={styles.imageBox} 
                        onPress={pickImage}
                        disabled={loading}
                    >
                        {image ? (
                            <>
                                <Image source={{ uri: image }} style={styles.image} />
                                <TouchableOpacity 
                                    onPress={removeImage} 
                                    style={styles.removeImageButton}
                                    disabled={loading}
                                >
                                    <Ionicons name="close-circle" size={20} color="#D32F2F" />
                                </TouchableOpacity>
                            </>
                        ) : (
                            <View style={styles.imagePlaceholder}>
                                <Ionicons name="camera-outline" size={30} color="#999" />
                                <Text style={styles.imageText}>Ajouter une photo</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    {/* Nom */}
                    <TextInput
                        style={styles.input}
                        placeholder="Nom complet de l'enfant *"
                        placeholderTextColor="#999"
                        value={name}
                        onChangeText={setName}
                        editable={!loading}
                    />

                    {/* Classe */}
                    <TextInput
                        style={styles.input}
                        placeholder="Classe (Ex: 6ème Primaire) *"
                        placeholderTextColor="#999"
                        value={classGrade}
                        onChangeText={setClassGrade}
                        editable={!loading}
                    />

                    {/* École - Recherche avec Modal */}
                    <View style={styles.schoolContainer}>
                        <TouchableOpacity 
                            style={[
                                styles.input, 
                                selectedSchool && styles.inputSelected
                            ]}
                            onPress={() => setShowSchoolModal(true)}
                            disabled={loading}
                        >
                            <View pointerEvents="none" style={styles.schoolInputContent}>
                                <Text style={[
                                    styles.schoolPlaceholder,
                                    selectedSchool && styles.schoolSelectedText
                                ]}>
                                    {selectedSchool ? selectedSchool.name : "Rechercher une école..."}
                                </Text>
                            </View>
                            <View style={styles.schoolIcons}>
                                {selectedSchool && (
                                    <TouchableOpacity 
                                        onPress={resetSearch}
                                        style={styles.clearSchoolButton}
                                    >
                                        <Ionicons name="close-circle" size={18} color="#999" />
                                    </TouchableOpacity>
                                )}
                                <Ionicons name="search-outline" size={20} color="#999" />
                            </View>
                        </TouchableOpacity>

                        {selectedSchool && (
                            <Text style={styles.selectedSchoolInfo}>
                                École sélectionnée: {selectedSchool.name}
                            </Text>
                        )}
                    </View>

                    {/* Modal de recherche d'écoles */}
                    <Modal
                        visible={showSchoolModal}
                        animationType="slide"
                        presentationStyle="pageSheet"
                    >
                        <SafeAreaView style={styles.modalContainer}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>🏫 Sélectionner une école</Text>
                                <TouchableOpacity 
                                    onPress={() => setShowSchoolModal(false)}
                                    style={styles.closeButton}
                                >
                                    <Ionicons name="close" size={24} color="#333" />
                                </TouchableOpacity>
                            </View>
                            
                            <View style={styles.searchContainer}>
                                <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
                                <TextInput
                                    style={styles.searchInput}
                                    placeholder="Rechercher une école par nom..."
                                    value={searchQuery}
                                    onChangeText={(text) => {
                                        setSearchQuery(text);
                                        searchSchools(text);
                                    }}
                                    autoFocus
                                />
                            </View>

                            {loadingSchools ? (
                                <View style={styles.loaderContainer}>
                                    <ActivityIndicator size="large" color="#2E7D32" />
                                    <Text style={styles.loadingText}>Recherche des écoles...</Text>
                                </View>
                            ) : (
                                <FlatList
                                    data={schools}
                                    keyExtractor={(item) => item.id}
                                    renderItem={renderSchoolItem}
                                    ListEmptyComponent={
                                        <View style={styles.emptyContainer}>
                                            <Ionicons name="school-outline" size={48} color="#CCC" />
                                            <Text style={styles.emptyText}>
                                                {searchQuery.length >= 3 
                                                    ? "Aucune école trouvée" 
                                                    : "Tapez au moins 3 caractères pour rechercher"
                                                }
                                            </Text>
                                        </View>
                                    }
                                    contentContainerStyle={styles.listContent}
                                />
                            )}
                        </SafeAreaView>
                    </Modal>

                    {/* Frais scolaires */}
                    <Text style={styles.sectionTitle}>💰 Frais de scolarité</Text>
                    
                    {feeTypes.map((fee, index) => (
                        <View key={fee.key} style={styles.feeRow}>
                            <TouchableOpacity
                                style={styles.checkbox}
                                onPress={() => toggleFeeSelection(index)}
                                disabled={loading}
                            >
                                <Ionicons 
                                    name={fee.selected ? "checkbox" : "square-outline"} 
                                    size={24} 
                                    color={fee.selected ? "#2E7D32" : "#999"} 
                                />
                            </TouchableOpacity>
                            <Text style={styles.feeLabel}>{fee.label}</Text>
                            {fee.selected && (
                                <View style={styles.inputContainer}>
                                    <TextInput
                                        style={styles.feeInput}
                                        placeholder="0"
                                        placeholderTextColor="#ccc"
                                        keyboardType="numeric"
                                        value={fee.amount}
                                        onChangeText={(val) => updateFeeAmount(index, val)}
                                        editable={!loading}
                                    />
                                    <Text style={styles.currency}>CDF</Text>
                                </View>
                            )}
                        </View>
                    ))}

                    {/* Total des frais */}
                    {hasSelectedFees && (
                        <View style={styles.totalContainer}>
                            <Text style={styles.totalLabel}>Total des frais:</Text>
                            <Text style={styles.totalAmount}>
                                {totalFees.toLocaleString()} CDF
                            </Text>
                        </View>
                    )}
                    
                    <View style={{ height: 40 }} />
                </ScrollView>

                {/* BOUTON ENREGISTRER */}
                <View style={styles.footer}>
                    <TouchableOpacity
                        style={[
                            styles.saveBtn, 
                            loading && styles.saveBtnDisabled,
                            !hasSelectedFees && styles.saveBtnIncomplete
                        ]}
                        onPress={saveChild}
                        disabled={loading || !hasSelectedFees}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <>
                                <Ionicons name="person-add" size={20} color="#fff" />
                                <Text style={styles.saveText}>
                                    Enregistrer l'Enfant
                                </Text>
                            </>
                        )}
                    </TouchableOpacity>
                    
                    {!hasSelectedFees && (
                        <Text style={styles.hintText}>
                            Sélectionnez au moins un type de frais pour continuer
                        </Text>
                    )}
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#f9f9f9" },
    scrollContent: { paddingBottom: 140, paddingHorizontal: 16 },
    
    // Header
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        padding: 16,
        backgroundColor: "#fff",
        borderBottomWidth: 1,
        borderColor: "#eee",
        elevation: 2,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    iconButton: { padding: 8 },
    title: { fontSize: 18, fontWeight: "bold", color: "#333" },
    
    // Image
    imageBox: {
        alignSelf: "center",
        marginVertical: 20,
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 2,
        borderColor: "#2E7D32",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#E8F5E9",
        overflow: 'hidden',
    },
    imagePlaceholder: { 
        justifyContent: "center", 
        alignItems: "center",
        padding: 20,
    },
    image: { 
        width: "100%", 
        height: "100%", 
        borderRadius: 60 
    },
    imageText: { 
        color: "#666", 
        fontSize: 12, 
        marginTop: 8,
        textAlign: 'center'
    },
    removeImageButton: {
        position: 'absolute', 
        top: 5, 
        right: 5,
        backgroundColor: '#fff', 
        borderRadius: 12, 
        padding: 2,
        elevation: 2,
    },

    // Inputs
    sectionTitle: {
        marginTop: 20, 
        marginBottom: 16,
        fontWeight: "bold", 
        fontSize: 18, 
        color: "#2E7D32",
        paddingBottom: 8, 
        borderBottomWidth: 1, 
        borderBottomColor: '#eee',
    },
    input: {
        backgroundColor: "#fff", 
        padding: 16, 
        marginVertical: 8,
        borderRadius: 12, 
        borderWidth: 1, 
        borderColor: "#ddd",
        fontSize: 16,
    },
    inputSelected: {
        borderColor: "#2E7D32",
        backgroundColor: "#F0F9F0",
    },

    // École
    schoolContainer: {
        marginVertical: 8,
    },
    schoolInputContent: {
        flex: 1,
    },
    schoolPlaceholder: {
        color: '#999',
        fontSize: 16,
    },
    schoolSelectedText: {
        color: '#333',
        fontWeight: '500',
    },
    schoolIcons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    clearSchoolButton: {
        padding: 2,
    },
    selectedSchoolInfo: {
        fontSize: 12,
        color: '#2E7D32',
        marginTop: 4,
        marginLeft: 16,
        fontStyle: 'italic',
    },

    // Modal Écoles
    modalContainer: { 
        flex: 1, 
        backgroundColor: '#fff' 
    },
    modalHeader: {
        flexDirection: 'row', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        padding: 16, 
        borderBottomWidth: 1, 
        borderBottomColor: '#eee',
        backgroundColor: '#f9f9f9',
    },
    modalTitle: { 
        fontSize: 18, 
        fontWeight: 'bold', 
        color: '#333' 
    },
    closeButton: {
        padding: 4,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        margin: 16,
        backgroundColor: '#f5f5f5',
        borderRadius: 12,
        paddingHorizontal: 12,
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 12,
        fontSize: 16,
    },
    schoolItem: {
        flexDirection: 'row', 
        alignItems: 'center', 
        padding: 16,
        borderBottomWidth: 1, 
        borderBottomColor: '#f0f0f0',
        backgroundColor: '#fff',
    },
    schoolIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#E8F5E9',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    schoolInfo: { 
        flex: 1, 
    },
    schoolName: { 
        fontSize: 16, 
        fontWeight: '500', 
        color: '#333',
        marginBottom: 2,
    },
    schoolEmail: { 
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
    },
    emptyContainer: {
        alignItems: 'center',
        padding: 40,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 16,
        color: '#666',
        fontSize: 16,
    },
    listContent: {
        flexGrow: 1,
    },

    // Frais
    feeRow: {
        flexDirection: "row", 
        alignItems: "center", 
        paddingVertical: 12,
        backgroundColor: "#fff", 
        borderRadius: 12, 
        marginBottom: 8,
        borderWidth: 1, 
        borderColor: "#f0f0f0", 
        paddingHorizontal: 16,
    },
    checkbox: { 
        padding: 4, 
        marginRight: 12 
    },
    feeLabel: { 
        flex: 1, 
        fontSize: 16, 
        color: "#333", 
        fontWeight: '500' 
    },
    inputContainer: {
        flexDirection: 'row', 
        alignItems: 'center', 
        borderWidth: 1,
        borderColor: '#E0E0E0', 
        borderRadius: 8, 
        paddingHorizontal: 12,
        backgroundColor: '#F7F7F7', 
        minWidth: 120,
    },
    feeInput: {
        flex: 1, 
        paddingVertical: 8, 
        fontSize: 16,
        color: "#2E7D32", 
        fontWeight: 'bold', 
        textAlign: 'right',
    },
    currency: { 
        fontSize: 14, 
        color: '#999', 
        marginLeft: 6,
        fontWeight: '500',
    },
    totalContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        marginTop: 16,
        borderWidth: 1,
        borderColor: '#2E7D32',
        borderStyle: 'dashed',
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    totalAmount: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#2E7D32',
    },

    // Footer
    footer: {
        position: "absolute", 
        bottom: 0, 
        width: "100%",
        padding: 16, 
        backgroundColor: "#fff",
        borderTopWidth: 1, 
        borderColor: "#eee",
        elevation: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    saveBtn: {
        backgroundColor: "#2E7D32", 
        padding: 16,
        borderRadius: 12, 
        alignItems: "center", 
        elevation: 3,
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
    },
       saveBtnDisabled: { 
        opacity: 0.6, 
        backgroundColor: "#9E9E9E" 
    },
    saveBtnIncomplete: {
        backgroundColor: "#BDBDBD",
    },
    saveText: { 
        color: "#fff", 
        fontWeight: "bold", 
        fontSize: 16 
    },
    hintText: {
        fontSize: 12,
        color: "#666",
        textAlign: "center",
        marginTop: 8,
        fontStyle: "italic",
    },
});