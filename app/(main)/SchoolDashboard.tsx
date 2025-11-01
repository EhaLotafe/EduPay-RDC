import React, { useEffect, useState, useCallback } from "react";
import { SafeAreaView, View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../../src/services/api";
// NOTE: Ces composants doivent exister dans le dossier 'app/components'
import StatCard from "../../src/components/StatCard"; 
import QuickActions from "../../src/components/QuickActions";
import FeesList from "../../src/components/FeesList";
import SchoolHeader from "../../src/components/SchoolHeader";
import Toast from "react-native-toast-message";
import { useAuth } from "../../src/context/AuthContext"; // <-- NOUVEAU: Import du contexte d'auth

type FeeItem = {
    id: string;
    childName: string;
    feeType: string;
    amount: number;
    currency: string;
    status: string;
    dueDate?: string;
};

// NOTE: J'ai retiré 'route' et 'navigation' des props pour le moment, car ils seront utilisés via useNavigation() si besoin.
// J'ai aussi ajouté un type générique si vous utilisez React Navigation v6
export default function SchoolDashboard({ navigation }: { navigation: any }) {
    const { user, isLoading, role } = useAuth(); // Récupération des données utilisateur et de l'état
    
    // Si l'utilisateur n'est pas une école ou est en cours de chargement
    if (isLoading || role !== 'school') {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#2E7D32" />
                <Text style={{ marginTop: 10 }}>Chargement de l'espace école...</Text>
            </View>
        );
    }
    
    // Les données de l'école proviennent du contexte
    const school = user?.data || { name: "École Inconnue", id: "0" };

    const [stats, setStats] = useState({ students: 0, pending: 0, paid: 0, balance: 0 });
    const [fees, setFees] = useState<FeeItem[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    const loadData = async () => {
        if (!school.id) return;

        try {
            // Utiliser l'ID de l'école pour charger les données
            // NOTE: api.get("/schools/me") devrait fonctionner si le token est configuré dans l'API
            const resStats = await api.get(`/schools/${school.id}/dashboard`); 
            
            const data = resStats.data;
            setStats({
                students: data.students ?? 0,
                pending: data.pending ?? 0,
                paid: data.paid ?? 0,
                balance: data.balance ?? 0,
            });
            setFees(data.fees ?? []);
        } catch (e) {
            console.error("Erreur de chargement du tableau de bord:", e);
            Toast.show({ type: "error", text1: "Erreur", text2: "Impossible de charger les données" });
        }
    };

    useEffect(() => {
        // Chargement initial des données de l'école
        loadData();
    }, [school.id]); // Rechargement si l'ID de l'école change (rare, mais bonne pratique)

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        loadData().finally(() => setRefreshing(false));
    }, [school.id]);

    const actions = [
        { key: "addFee", label: "Ajouter un frais", icon: "add", onPress: () => navigation.navigate("AddFee") },
        { key: "students", label: "Voir élèves", icon: "people", onPress: () => navigation.navigate("Students") },
        { key: "parents", label: "Parents", icon: "person", onPress: () => navigation.navigate("Parents") },
        { key: "send", label: "Rappels", icon: "megaphone", onPress: () => navigation.navigate("Reminders") },
    ];

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView 
                contentContainerStyle={styles.scrollViewContent} 
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2E7D32" />}
            >
                <SchoolHeader 
                    name={school.name} 
                    onOpenProfile={() => navigation.navigate("SchoolProfile")} 
                    onOpenNotifications={() => navigation.navigate("Notifications")} 
                />

                {/* Cartes de statistiques */}
                <View style={styles.statRow}>
                    <StatCard title="Élèves" value={stats.students} subtitle={`${stats.paid} payés`} color="#2563EB" />
                    <StatCard title="En attente" value={stats.pending} subtitle="Non payés" color="#F59E0B" />
                    <StatCard title="Reçu" value={`${stats.balance} CDF`} subtitle="Solde total" color="#16A34A" />
                </View>

                <Text style={styles.sectionTitle}>Actions rapides</Text>
                <QuickActions actions={actions} />

                {/* Frais Récents */}
                <View style={styles.feesSection}>
                    <View style={styles.feesHeader}>
                        <Text style={styles.sectionTitle}>Frais récents</Text>
                        <TouchableOpacity onPress={() => navigation.navigate("AllFees")}>
                            <Text style={styles.linkText}>Voir tout</Text>
                        </TouchableOpacity>
                    </View>

                    <FeesList data={fees} onPressItem={(f) => navigation.navigate("FeeDetail", { feeId: f.id })} />
                </View>
            </ScrollView>

            {/* Le Toast est géré par l'index.tsx, mais c'est une bonne habitude de le garder ici si vous voulez le configurer localement */}
            {/* <Toast /> */}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        backgroundColor: "#FAFAFA" 
    },
    scrollViewContent: { 
        padding: 16, 
        paddingBottom: 40 // Marge pour le bas
    },
    statRow: { 
        flexDirection: "row", 
        marginVertical: 8,
        justifyContent: 'space-between' 
    },
    sectionTitle: { 
        fontSize: 16, 
        fontWeight: "700", 
        marginTop: 12, 
        color: '#333'
    },
    feesSection: { 
        marginTop: 12 
    },
    feesHeader: { 
        flexDirection: "row", 
        justifyContent: "space-between", 
        alignItems: "center", 
        marginBottom: 8 
    },
    linkText: { 
        color: "#2E7D32", 
        fontWeight: '600' 
    },
});
