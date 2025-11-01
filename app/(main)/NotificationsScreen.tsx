import React, { useState, useCallback, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    RefreshControl,
    SafeAreaView,
    Alert,
    ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../../src/services/api";
import { useAuth } from "../../src/context/AuthContext";
import Toast from "react-native-toast-message";

// --- Types ---
type NotificationType = "payment" | "reminder" | "info" | "fee" | "system";

interface Notification {
    id: string;
    type: NotificationType;
    title: string;
    message: string;
    date: string;
    read: boolean;
    metadata?: {
        paymentId?: string;
        feeId?: string;
        childId?: string;
        schoolId?: string;
        amount?: number;
        currency?: string;
    };
}

// --- Composant Principal ---

export default function NotificationsScreen({ navigation }: any) {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [markingAsRead, setMarkingAsRead] = useState<string | null>(null);

    // Charger les notifications
    const loadNotifications = async (showRefresh = false) => {
        if (!showRefresh) setLoading(true);
        else setRefreshing(true);

        try {
            const response = await api.get('/notifications');
            
            if (response.data && Array.isArray(response.data)) {
                // Transformer les données de l'API en format local
                const formattedNotifications: Notification[] = response.data.map((item: any) => ({
                    id: item.id,
                    type: mapNotificationType(item.type),
                    title: item.title,
                    message: item.message,
                    date: formatDate(item.createdAt),
                    read: item.read,
                    metadata: item.metadata || {}
                }));
                
                setNotifications(formattedNotifications);
            } else {
                throw new Error('Format de données invalide');
            }

        } catch (error: any) {
            console.error('Erreur chargement notifications:', error);
            
            let errorMessage = "Erreur lors du chargement des notifications";
            if (error.response?.status === 401) {
                errorMessage = "Session expirée, veuillez vous reconnecter";
            } else if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            }

            Toast.show({
                type: 'error',
                text1: 'Erreur',
                text2: errorMessage
            });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    // Mapper les types de notification de l'API vers les types locaux
    const mapNotificationType = (apiType: string): NotificationType => {
        const typeMap: { [key: string]: NotificationType } = {
            'PAYMENT_SUCCESS': 'payment',
            'PAYMENT_FAILED': 'payment',
            'FEE_REMINDER': 'reminder',
            'FEE_CREATED': 'fee',
            'SYSTEM_UPDATE': 'system',
            'INFO': 'info'
        };
        return typeMap[apiType] || 'info';
    };

    // Formater la date
    const formatDate = (dateString: string): string => {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - date.getTime());
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) {
            return "Aujourd'hui";
        } else if (diffDays === 1) {
            return "Hier";
        } else if (diffDays < 7) {
            return `Il y a ${diffDays} jours`;
        } else {
            return date.toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
        }
    };

    // Marquer une notification comme lue
    const markAsRead = async (notificationId: string) => {
        setMarkingAsRead(notificationId);
        
        try {
            await api.put(`/notifications/${notificationId}/read`);
            
            // Mettre à jour l'état local
            setNotifications(prev => 
                prev.map(n => 
                    n.id === notificationId ? { ...n, read: true } : n
                )
            );
            
        } catch (error) {
            console.error('Erreur marquage comme lu:', error);
            Toast.show({
                type: 'error',
                text1: 'Erreur',
                text2: 'Impossible de marquer comme lu'
            });
        } finally {
            setMarkingAsRead(null);
        }
    };

    // Marquer toutes les notifications comme lues
    const markAllAsRead = async () => {
        try {
            await api.put('/notifications/mark-all-read');
            
            // Mettre à jour l'état local
            setNotifications(prev => 
                prev.map(n => ({ ...n, read: true }))
            );
            
            Toast.show({
                type: 'success',
                text1: 'Succès',
                text2: 'Toutes les notifications marquées comme lues'
            });
            
        } catch (error) {
            console.error('Erreur marquage tout comme lu:', error);
            Toast.show({
                type: 'error',
                text1: 'Erreur',
                text2: 'Impossible de marquer toutes comme lues'
            });
        }
    };

    // Supprimer une notification
    const deleteNotification = async (notificationId: string) => {
        Alert.alert(
            "Supprimer la notification",
            "Voulez-vous vraiment supprimer cette notification ?",
            [
                { text: "Annuler", style: "cancel" },
                { 
                    text: "Supprimer", 
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await api.delete(`/notifications/${notificationId}`);
                            
                            // Mettre à jour l'état local
                            setNotifications(prev => 
                                prev.filter(n => n.id !== notificationId)
                            );
                            
                            Toast.show({
                                type: 'success',
                                text1: 'Succès',
                                text2: 'Notification supprimée'
                            });
                            
                        } catch (error) {
                            console.error('Erreur suppression notification:', error);
                            Toast.show({
                                type: 'error',
                                text1: 'Erreur',
                                text2: 'Impossible de supprimer la notification'
                            });
                        }
                    }
                }
            ]
        );
    };

    // Gérer le clic sur une notification
    const handleNotificationPress = (notification: Notification) => {
        // Marquer comme lu si ce n'est pas déjà fait
        if (!notification.read) {
            markAsRead(notification.id);
        }

        // Navigation selon le type de notification
        switch (notification.type) {
            case 'payment':
                if (notification.metadata?.paymentId) {
                    navigation.navigate('PaymentDetailScreen', { 
                        paymentId: notification.metadata.paymentId 
                    });
                }
                break;
            case 'fee':
            case 'reminder':
                if (notification.metadata?.feeId) {
                    navigation.navigate('FeeDetailScreen', { 
                        feeId: notification.metadata.feeId 
                    });
                }
                break;
            default:
                // Pour les notifications info/system, afficher un détail si nécessaire
                break;
        }
    };

    // Rafraîchir les données
    const handleRefresh = useCallback(() => {
        loadNotifications(true);
    }, []);

    // Charger les données au montage
    useEffect(() => {
        loadNotifications();
    }, []);

    // Retourne l'icône et la couleur correspondante au type de notification
    const getNotificationStyle = (type: NotificationType) => {
        switch (type) {
            case "payment":
                return { icon: "card-outline", color: "#27AE60", bgColor: "#E8F5E9" };
            case "reminder":
                return { icon: "time-outline", color: "#E67E22", bgColor: "#FFF3E0" };
            case "fee":
                return { icon: "school-outline", color: "#9C27B0", bgColor: "#F3E5F5" };
            case "system":
                return { icon: "settings-outline", color: "#607D8B", bgColor: "#ECEFF1" };
            case "info":
            default:
                return { icon: "information-circle-outline", color: "#2E86DE", bgColor: "#E3F2FD" };
        }
    };

    const renderItem = ({ item }: { item: Notification }) => {
        const { icon, color, bgColor } = getNotificationStyle(item.type);

        return (
            <TouchableOpacity 
                activeOpacity={0.7} 
                style={[
                    styles.card, 
                    item.read ? styles.readCard : styles.unreadCard,
                    { backgroundColor: item.read ? '#fff' : bgColor }
                ]}
                onPress={() => handleNotificationPress(item)}
                onLongPress={() => deleteNotification(item.id)}
            >
                <View style={styles.iconContainer}>
                    {markingAsRead === item.id ? (
                        <ActivityIndicator size="small" color={color} />
                    ) : (
                        <Ionicons name={icon as any} size={24} color={color} />
                    )}
                    {/* Indicateur visuel "non lu" */}
                    {!item.read && <View style={styles.unreadDot} />}
                </View>

                <View style={styles.content}>
                    <Text style={[styles.title, item.read && styles.readText]}>
                        {item.title}
                    </Text>
                    <Text style={[styles.message, item.read && styles.readText]}>
                        {item.message}
                    </Text>
                    <Text style={styles.date}>{item.date}</Text>
                    
                    {/* Actions */}
                    <View style={styles.actions}>
                        {!item.read && (
                            <TouchableOpacity 
                                onPress={() => markAsRead(item.id)} 
                                style={styles.actionButton}
                                disabled={markingAsRead === item.id}
                            >
                                <Text style={[styles.actionText, { color: "#27AE60" }]}>
                                    Marquer comme lu
                                </Text>
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity 
                            onPress={() => deleteNotification(item.id)} 
                            style={styles.actionButton}
                        >
                            <Text style={[styles.actionText, { color: "#E74C3C" }]}>
                                Supprimer
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    const unreadCount = notifications.filter(n => !n.read).length;

    // État de chargement initial
    if (loading && !refreshing) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#2E7D32" />
                    <Text style={styles.loadingText}>Chargement des notifications...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            {/* Header Personnalisé */}
            <View style={styles.header}>
                <View style={styles.headerContent}>
                    <Text style={styles.headerTitle}>Notifications</Text>
                    {unreadCount > 0 && (
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{unreadCount}</Text>
                        </View>
                    )}
                </View>
                
                {unreadCount > 0 && (
                    <TouchableOpacity 
                        style={styles.markAllButton}
                        onPress={markAllAsRead}
                    >
                        <Ionicons name="checkmark-done-outline" size={18} color="#2E7D32" />
                        <Text style={styles.markAllText}>Tout marquer comme lu</Text>
                    </TouchableOpacity>
                )}
            </View>

            <FlatList
                data={notifications}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                refreshControl={
                    <RefreshControl 
                        refreshing={refreshing} 
                        onRefresh={handleRefresh} 
                        tintColor="#2E7D32"
                        colors={["#2E7D32"]}
                    />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="notifications-off-outline" size={60} color="#E0E0E0" />
                        <Text style={styles.emptyTitle}>Aucune notification</Text>
                        <Text style={styles.emptySubtitle}>
                            Vous serez notifié des nouveaux paiements, rappels et informations importantes
                        </Text>
                        <TouchableOpacity 
                            style={styles.refreshEmptyButton}
                            onPress={handleRefresh}
                        >
                            <Ionicons name="refresh" size={16} color="#2E7D32" />
                            <Text style={styles.refreshEmptyText}>Actualiser</Text>
                        </TouchableOpacity>
                    </View>
                }
                contentContainerStyle={
                    notifications.length === 0 ? styles.emptyListContent : styles.listContent
                }
            />
            <Toast />
        </SafeAreaView>
    );
}

// --- Styles ---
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
    header: {
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingTop: 15,
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: "800",
        color: "#1A237E",
    },
    badge: {
        marginLeft: 10,
        backgroundColor: '#E74C3C',
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 4,
        minWidth: 24,
        alignItems: 'center',
    },
    badgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    markAllButton: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingVertical: 6,
        paddingHorizontal: 12,
        backgroundColor: '#E8F5E9',
        borderRadius: 8,
        gap: 6,
    },
    markAllText: {
        color: '#2E7D32',
        fontSize: 14,
        fontWeight: '600',
    },
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 20,
        paddingTop: 10,
    },
    emptyListContent: {
        flexGrow: 1,
    },
    card: {
        flexDirection: "row",
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'transparent',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    unreadCard: { 
        borderColor: '#2E7D3220',
    },
    readCard: { 
        borderColor: '#f0f0f0',
    },
    iconContainer: { 
        marginRight: 16, 
        justifyContent: "flex-start",
        paddingTop: 2,
        position: 'relative',
    },
    unreadDot: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#E74C3C',
        borderWidth: 2,
        borderColor: '#fff',
    },
    content: { 
        flex: 1 
    },
    title: { 
        fontSize: 16, 
        fontWeight: "700", 
        color: "#1A237E",
        marginBottom: 4,
    },
    message: { 
        fontSize: 14, 
        color: "#555", 
        lineHeight: 20,
        marginBottom: 8,
    },
    date: { 
        fontSize: 12, 
        color: "#999",
    },
    actions: { 
        flexDirection: "row", 
        marginTop: 12,
        gap: 16,
    },
    actionButton: {
        paddingVertical: 4,
    },
    actionText: { 
        fontSize: 13, 
        fontWeight: "600", 
    },
    readText: { 
        color: "#7F8C8D" 
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginTop: 16,
        marginBottom: 8,
    },
    emptySubtitle: {
        textAlign: "center", 
        color: "#666", 
        fontSize: 14,
        lineHeight: 20,
    },
    refreshEmptyButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 20,
        paddingVertical: 10,
        paddingHorizontal: 20,
        backgroundColor: '#E8F5E9',
        borderRadius: 8,
        gap: 6,
    },
    refreshEmptyText: {
        color: '#2E7D32',
        fontWeight: '600',
        fontSize: 14,
    },
});