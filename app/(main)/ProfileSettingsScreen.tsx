import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    Switch,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/context/AuthContext";
import api from "../../src/services/api";
import Toast from "react-native-toast-message";

// --- Types ---
type Language = "fr" | "en";

interface UserProfile {
    id: string;
    name: string;
    email?: string;
    phone: string;
    role: "parent" | "school" | "admin";
    schoolName?: string;
    childrenCount?: number;
    createdAt?: string;
}

// --- Composant Principal ---
export default function ProfileSettingsScreen({ navigation }: any) {
    const { user, logout } = useAuth();
    const [biometricEnabled, setBiometricEnabled] = useState(true);
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [language, setLanguage] = useState<Language>("fr");
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    // 🔹 Charger le profil détaillé
    const fetchUserProfile = async () => {
        if (!user) return;

        setLoading(true);
        try {
            let endpoint = '';
            let response;

            // Adapter l'endpoint selon le rôle
            switch (user.role) {
                case 'parent':
                    endpoint = '/parents/me';
                    break;
                case 'school':
                    endpoint = '/schools/profile';
                    break;
                case 'admin':
                    endpoint = '/admin/profile';
                    break;
                default:
                    throw new Error('Rôle utilisateur non reconnu');
            }

            response = await api.get(endpoint);
            
            if (response.data) {
                const profileData: UserProfile = {
                    id: response.data.id,
                    name: response.data.name || user.name || 'Utilisateur',
                    email: response.data.email,
                    phone: response.data.phone,
                    role: user.role,
                    schoolName: response.data.school?.name || response.data.schoolName,
                    childrenCount: response.data.childrenCount,
                    createdAt: response.data.createdAt
                };
                setProfile(profileData);
            }

        } catch (error: any) {
            console.error('Erreur chargement profil:', error);
            
            // Fallback avec les données basiques de l'utilisateur
            setProfile({
                id: user.id,
                name: user.name || 'Utilisateur',
                email: user.email,
                phone: user.phone || 'Non défini',
                role: user.role
            });

            if (error.response?.status !== 401) {
                Toast.show({
                    type: 'error',
                    text1: 'Erreur',
                    text2: 'Impossible de charger le profil complet'
                });
            }
        } finally {
            setLoading(false);
        }
    };

    // 🔹 Changer la langue
    const toggleLanguage = () => {
        const newLang = language === "fr" ? "en" : "fr";
        setLanguage(newLang);
        
        // Sauvegarder la préférence
        api.post('/users/language-preference', { language: newLang })
            .catch(error => console.error('Erreur sauvegarde langue:', error));
        
        Toast.show({
            type: 'success',
            text1: 'Langue changée',
            text2: `Interface en ${newLang === "fr" ? "Français" : "Anglais"}`
        });
    };

    // 🔹 Gérer les notifications
    const handleNotificationsToggle = async (value: boolean) => {
        setNotificationsEnabled(value);
        
        try {
            await api.put('/users/notification-settings', {
                enabled: value,
                pushNotifications: value,
                emailNotifications: value
            });
        } catch (error) {
            console.error('Erreur mise à jour notifications:', error);
            // Revert on error
            setNotificationsEnabled(!value);
        }
    };

    // 🔹 Gérer la biométrie
    const handleBiometricToggle = async (value: boolean) => {
        setBiometricEnabled(value);
        
        try {
            await api.put('/users/security-settings', {
                biometricAuth: value
            });
        } catch (error) {
            console.error('Erreur mise à jour biométrie:', error);
            setBiometricEnabled(!value);
        }
    };

    // 🔹 Déconnexion
    const handleLogout = () => {
        Alert.alert(
            "Déconnexion", 
            "Voulez-vous vraiment vous déconnecter de votre compte ?",
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Déconnecter",
                    style: "destructive",
                    onPress: () => {
                        logout();
                        Toast.show({
                            type: 'success',
                            text1: 'Déconnexion',
                            text2: 'À bientôt !'
                        });
                    },
                },
            ]
        );
    };

    // 🔹 Éditer le profil
    const handleEditProfile = () => {
        navigation.navigate('EditProfileScreen', { profile });
    };

    // 🔹 Changer le mot de passe
    const handleChangePassword = () => {
        navigation.navigate('ChangePasswordScreen');
    };

    // 🔹 Gérer les enfants (parents seulement)
    const handleManageChildren = () => {
        if (user?.role === 'parent') {
            navigation.navigate('AddChildScreen');
        }
    };

    // 🔹 Voir l'historique des paiements
    const handleViewPaymentHistory = () => {
        navigation.navigate('PaymentHistoryScreen');
    };

    // 🔹 Composant réutilisable pour une ligne de paramètre
    const SettingLink = ({ 
        icon, 
        label, 
        onPress, 
        rightContent = null,
        showArrow = true 
    }: {
        icon: keyof typeof Ionicons.glyphMap;
        label: string;
        onPress: () => void;
        rightContent?: React.ReactNode;
        showArrow?: boolean;
    }) => (
        <TouchableOpacity style={styles.row} onPress={onPress}>
            <View style={styles.settingLeft}>
                <Ionicons name={icon} size={22} color="#2E7D32" />
                <Text style={styles.label}>{label}</Text>
            </View>
            <View style={styles.settingRight}>
                {rightContent}
                {showArrow && <Ionicons name="chevron-forward" size={18} color="#999" />}
            </View>
        </TouchableOpacity>
    );

    // 🔹 Composant réutilisable pour une ligne avec Switch
    const SettingSwitch = ({ icon, label, value, onValueChange }: {
        icon: keyof typeof Ionicons.glyphMap;
        label: string;
        value: boolean;
        onValueChange: (val: boolean) => void;
    }) => (
        <View style={styles.row}>
            <View style={styles.settingLeft}>
                <Ionicons name={icon} size={22} color="#2E7D32" />
                <Text style={styles.label}>{label}</Text>
            </View>
            <Switch
                value={value}
                onValueChange={onValueChange}
                trackColor={{ false: "#E0E0E0", true: "#C8E6C9" }}
                thumbColor={value ? "#2E7D32" : "#F5F5F5"}
            />
        </View>
    );

    // 🔹 Chargement initial
    useEffect(() => {
        if (user) {
            fetchUserProfile();
        }
    }, [user]);

    if (!user) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color="#2E7D32" />
                    <Text style={styles.loadingText}>Chargement...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* HEADER */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Profil & Paramètres</Text>
                </View>

                {/* CARTE PROFIL */}
                <View style={styles.card}>
                    {loading ? (
                        <ActivityIndicator size="large" color="#2E7D32" style={styles.avatarIcon} />
                    ) : (
                        <View style={styles.avatarContainer}>
                            <Ionicons 
                                name={user.role === 'school' ? "business" : "person-circle"} 
                                size={80} 
                                color="#2E7D32" 
                            />
                            <View style={styles.roleBadge}>
                                <Text style={styles.roleText}>
                                    {user.role === 'parent' ? 'Parent' : 
                                     user.role === 'school' ? 'École' : 'Admin'}
                                </Text>
                            </View>
                        </View>
                    )}
                    
                    {profile ? (
                        <>
                            <Text style={styles.name}>{profile.name}</Text>
                            {profile.email && (
                                <Text style={styles.info}>{profile.email}</Text>
                            )}
                            <Text style={styles.info}>{profile.phone}</Text>
                            
                            {profile.schoolName && (
                                <Text style={styles.schoolInfo}>{profile.schoolName}</Text>
                            )}
                            
                            {profile.childrenCount !== undefined && (
                                <Text style={styles.childrenInfo}>
                                    {profile.childrenCount} enfant(s) inscrit(s)
                                </Text>
                            )}
                        </>
                    ) : (
                        <Text style={styles.name}>{user.name}</Text>
                    )}

                    <TouchableOpacity 
                        style={styles.editButton} 
                        onPress={handleEditProfile}
                        disabled={updating}
                    >
                        {updating ? (
                            <ActivityIndicator size="small" color="#2E7D32" />
                        ) : (
                            <>
                                <Ionicons name="create-outline" size={16} color="#2E7D32" />
                                <Text style={styles.editButtonText}>Éditer le profil</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>

                {/* SECTION COMPTE */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>Mon Compte</Text>
                    
                    {user.role === 'parent' && (
                        <SettingLink
                            icon="people-outline"
                            label="Gérer mes enfants"
                            onPress={handleManageChildren}
                        />
                    )}
                    
                    <SettingLink
                        icon="card-outline"
                        label="Historique des paiements"
                        onPress={handleViewPaymentHistory}
                    />
                    
                    <SettingLink
                        icon="lock-closed-outline"
                        label="Changer le mot de passe"
                        onPress={handleChangePassword}
                    />
                </View>

                {/* SECTION PRÉFÉRENCES */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>Préférences</Text>

                    <SettingLink
                        icon="language-outline"
                        label="Langue de l'application"
                        onPress={toggleLanguage}
                        rightContent={
                            <Text style={styles.languageText}>
                                {language === "fr" ? "Français" : "English"}
                            </Text>
                        }
                    />

                    <SettingSwitch
                        icon="notifications-outline"
                        label="Notifications push"
                        value={notificationsEnabled}
                        onValueChange={handleNotificationsToggle}
                    />

                    <SettingSwitch
                        icon="finger-print-outline"
                        label="Authentification biométrique"
                        value={biometricEnabled}
                        onValueChange={handleBiometricToggle}
                    />
                </View>

                {/* SECTION SUPPORT */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>Aide & Support</Text>
                    
                    <SettingLink
                        icon="document-text-outline"
                        label="Conditions d'utilisation"
                        onPress={() => navigation.navigate('TermsOfServiceScreen')}
                    />
                    
                    <SettingLink
                        icon="shield-checkmark-outline"
                        label="Politique de confidentialité"
                        onPress={() => navigation.navigate('PrivacyPolicyScreen')}
                    />
                    
                    <SettingLink
                        icon="help-circle-outline"
                        label="Centre d'aide"
                        onPress={() => navigation.navigate('HelpCenterScreen')}
                    />
                    
                    <SettingLink
                        icon="chatbubble-outline"
                        label="Nous contacter"
                        onPress={() => navigation.navigate('ContactSupportScreen')}
                    />
                </View>

                {/* INFORMATIONS APPLICATION */}
                <View style={styles.infoSection}>
                    <Text style={styles.infoText}>EduPay RDC v1.0.0</Text>
                    <Text style={styles.infoSubtext}>Votre partenaire paiements scolaires</Text>
                </View>

                {/* DÉCONNEXION */}
                <TouchableOpacity 
                    style={styles.logoutButton} 
                    onPress={handleLogout}
                    disabled={updating}
                >
                    <Ionicons name="log-out-outline" size={20} color="#fff" />
                    <Text style={styles.logoutText}>Déconnexion</Text>
                </TouchableOpacity>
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
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    header: {
        paddingVertical: 20,
    },
    headerTitle: { 
        fontSize: 24, 
        fontWeight: "700", 
        color: "#1A237E",
        textAlign: 'center',
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: '#666',
    },
    // Carte profil
    card: {
        backgroundColor: "#fff",
        padding: 24,
        borderRadius: 20,
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
        marginBottom: 24,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 16,
    },
    avatarIcon: {
        marginBottom: 16,
    },
    roleBadge: {
        position: 'absolute',
        bottom: -5,
        right: -5,
        backgroundColor: "#2E7D32",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    roleText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '700',
    },
    name: { 
        fontSize: 22, 
        fontWeight: "700", 
        color: "#1A237E", 
        marginBottom: 8,
        textAlign: 'center',
    },
    info: { 
        fontSize: 15, 
        color: "#666", 
        marginBottom: 4,
        textAlign: 'center',
    },
    schoolInfo: {
        fontSize: 14,
        color: "#2E7D32",
        fontWeight: '600',
        marginTop: 8,
        textAlign: 'center',
    },
    childrenInfo: {
        fontSize: 13,
        color: "#666",
        fontStyle: 'italic',
        marginTop: 4,
        textAlign: 'center',
    },
    editButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 16,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: '#E8F5E9',
        borderWidth: 1,
        borderColor: '#2E7D32',
        gap: 6,
    },
    editButtonText: {
        color: '#2E7D32',
        fontSize: 14,
        fontWeight: '600',
    },
    // Sections
    section: { 
        backgroundColor: "#fff", 
        borderRadius: 16, 
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    sectionHeader: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1A237E',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 8,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderColor: "#f5f5f5",
    },
    settingLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    settingRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    label: { 
        fontSize: 16, 
        color: "#333", 
        marginLeft: 12,
        flex: 1,
    },
    languageText: {
        fontSize: 14,
        color: '#2E7D32',
        fontWeight: '600',
    },
    // Section info
    infoSection: {
        alignItems: 'center',
        marginVertical: 24,
        padding: 16,
    },
    infoText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
    },
    infoSubtext: {
        fontSize: 12,
        color: '#999',
        marginTop: 4,
    },
    // Bouton déconnexion
    logoutButton: {
        backgroundColor: "#E74C3C",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        borderRadius: 12,
        marginTop: 8,
        shadowColor: "#E74C3C",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    logoutText: { 
        color: "#fff", 
        fontSize: 16, 
        fontWeight: "600", 
        marginLeft: 8,
    },
});