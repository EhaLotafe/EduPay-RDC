import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import React from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { useAuth } from "../context/AuthContext";

// 🔹 Import écrans Parents
import ParentLoginScreen from "../../app/(main)/ParentLoginScreen";
import SplashScreen from "../../app/(main)/SplashScreen";
import DashboardScreen from "../../app/(main)/DashboardScreen";
import AddChildScreen from "../../app/(main)/AddChildScreen";
import MobileMoneyPaymentScreen from "../../app/(main)/MobileMoneyPaymentScreen";
import NotificationsScreen from "../../app/(main)/NotificationsScreen";
import PaymentHistoryScreen from "../../app/(main)/PaymentHistoryScreen";
import PaymentMethodScreen from "../../app/(main)/PaymentMethodScreen";
import ProfileSettingsScreen from "../../app/(main)/ProfileSettingsScreen";
import ReceiptDetailScreen from "../../app/(main)/ReceiptDetailScreen";
import FeeDetailScreen from "../../app/(main)/FeeDetailScreen";
import AddFeeScreen from "../../app/(main)/AddFeeScreen";

// 🔹 Import écrans Écoles
import SchoolDashboard from "../../app/(main)/SchoolDashboard";
import SchoolLoginScreen from "../../app/(main)/SchoolLoginScreen";
import SchoolRegisterScreen from "../../app/(main)/SchoolRegisterScreen";

// 🔹 Import écrans Admin
import AdminDashboardScreen from "../../app/(main)/admin/AdminDashboardScreen";
import AdminLoginScreen from "../../app/(main)/admin/AdminLoginScreen";

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// ==============================
// 🔹 Types de navigation
// ==============================
export type RootStackParamList = {
  // Auth
  Splash: undefined;
  ParentLogin: undefined;
  SchoolLogin: undefined;
  SchoolRegister: undefined;
  AdminLogin: undefined;
  
  // Parent Tabs
  ParentTabs: undefined;
  Dashboard: undefined;
  PaymentHistory: undefined;
  Notifications: undefined;
  Profile: undefined;
  
  // Parent Screens
  AddChildScreen: undefined;
  PaymentMethodScreen: {
    child: any;
    fee?: any;
    amount?: number;
  };
  MobileMoneyPaymentScreen: {
    provider: string;
    amount: number;
    feeId?: string;
    childId: string;
    studentName: string;
    description: string;
  };
  ReceiptDetailScreen: {
    paymentId: string;
  };
  FeeDetailScreen: {
    feeId: string;
  };
  
  // School Screens
  SchoolDashboard: undefined;
  AddFee: undefined;
  FeeDetail: {
    feeId: string;
  };
  
  // Admin Screens
  AdminDashboard: undefined;
};

// ==============================
// 🔹 Onglets Parents
// ==============================
function ParentTabs() {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarIcon: ({ focused, color, size }) => {
                    let iconName: keyof typeof Ionicons.glyphMap = "home";
                    
                    if (route.name === "Dashboard") {
                        iconName = focused ? "home" : "home-outline";
                    } else if (route.name === "Paiements") {
                        iconName = focused ? "card" : "card-outline";
                    } else if (route.name === "Alertes") {
                        iconName = focused ? "notifications" : "notifications-outline";
                    } else if (route.name === "Profil") {
                        iconName = focused ? "person" : "person-outline";
                    }

                    return <Ionicons name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: "#2E7D32",
                tabBarInactiveTintColor: "#9E9E9E",
                tabBarStyle: {
                    backgroundColor: "#fff",
                    borderTopWidth: 1,
                    borderTopColor: "#f0f0f0",
                    paddingBottom: 5,
                    paddingTop: 5,
                    height: 60,
                },
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: "500",
                },
            })}
        >
            <Tab.Screen 
                name="Dashboard" 
                component={DashboardScreen}
                options={{ title: "Accueil" }}
            />
            <Tab.Screen 
                name="Paiements" 
                component={PaymentHistoryScreen}
                options={{ title: "Paiements" }}
            />
            <Tab.Screen 
                name="Alertes" 
                component={NotificationsScreen}
                options={{ title: "Alertes" }}
            />
            <Tab.Screen 
                name="Profil" 
                component={ProfileSettingsScreen}
                options={{ title: "Profil" }}
            />
        </Tab.Navigator>
    );
}

// ==============================
// 🔹 Stack Parents
// ==============================
function ParentStack() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="ParentTabs" component={ParentTabs} />
            <Stack.Screen name="AddChildScreen" component={AddChildScreen} />
            <Stack.Screen name="PaymentMethodScreen" component={PaymentMethodScreen} />
            <Stack.Screen name="MobileMoneyPaymentScreen" component={MobileMoneyPaymentScreen} />
            <Stack.Screen name="ReceiptDetailScreen" component={ReceiptDetailScreen} />
            <Stack.Screen name="FeeDetailScreen" component={FeeDetailScreen} />
        </Stack.Navigator>
    );
}

// ==============================
// 🔹 Stack Écoles
// ==============================
function SchoolStack() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="SchoolDashboard" component={SchoolDashboard} />
            <Stack.Screen name="AddFee" component={AddFeeScreen} />
            <Stack.Screen name="FeeDetail" component={FeeDetailScreen} />
        </Stack.Navigator>
    );
}

// ==============================
// 🔹 Stack Admin
// ==============================
function AdminStack() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
        </Stack.Navigator>
    );
}

// ==============================
// 🔹 Navigator principal
// ==============================
export default function AppNavigator() {
    const { isLoading, role } = useAuth();
    const isAuthenticated = !!role;

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: '#F8FAF9' }}>
                <ActivityIndicator size="large" color="#2E7D32" />
                <Text style={{ marginTop: 16, color: '#666', fontSize: 16 }}>Chargement de la session...</Text>
            </View>
        );
    }

    // Détermine l'écran initial basé sur l'authentification et le rôle
    let initialRoute: keyof RootStackParamList = "Splash";
    
    if (isAuthenticated) {
        switch (role) {
            case 'parent':
                initialRoute = "ParentTabs";
                break;
            case 'school':
                initialRoute = "SchoolDashboard";
                break;
            case 'admin':
                initialRoute = "AdminDashboard";
                break;
            default:
                initialRoute = "ParentLogin";
                break;
        }
    } else {
        initialRoute = "ParentLogin";
    }

    return (
        <Stack.Navigator
            screenOptions={{ 
                headerShown: false,
                cardStyle: { backgroundColor: "#F8FAF9" }
            }}
            initialRouteName={initialRoute}
        >
            {/* Écrans d'authentification (Accessibles sans auth) */}
            <Stack.Group>
                <Stack.Screen name="Splash" component={SplashScreen} />
                <Stack.Screen name="ParentLogin" component={ParentLoginScreen} />
                <Stack.Screen name="SchoolLogin" component={SchoolLoginScreen} />
                <Stack.Screen name="SchoolRegister" component={SchoolRegisterScreen} />
                <Stack.Screen name="AdminLogin" component={AdminLoginScreen} />
            </Stack.Group>

            {/* Écrans Parents (Nécessitent auth parent) */}
            {isAuthenticated && role === 'parent' && (
                <Stack.Group>
                    <Stack.Screen name="ParentTabs" component={ParentStack} />
                </Stack.Group>
            )}

            {/* Écrans Écoles (Nécessitent auth school) */}
            {isAuthenticated && role === 'school' && (
                <Stack.Group>
                    <Stack.Screen name="SchoolDashboard" component={SchoolStack} />
                </Stack.Group>
            )}

            {/* Écrans Admin (Nécessitent auth admin) */}
            {isAuthenticated && role === 'admin' && (
                <Stack.Group>
                    <Stack.Screen name="AdminDashboard" component={AdminStack} />
                </Stack.Group>
            )}

            {/* Écrans partagés (Accessibles depuis différents stacks) */}
            <Stack.Group>
                <Stack.Screen name="AddChildScreen" component={AddChildScreen} />
                <Stack.Screen name="PaymentMethodScreen" component={PaymentMethodScreen} />
                <Stack.Screen name="MobileMoneyPaymentScreen" component={MobileMoneyPaymentScreen} />
                <Stack.Screen name="ReceiptDetailScreen" component={ReceiptDetailScreen} />
                <Stack.Screen name="FeeDetailScreen" component={FeeDetailScreen} />
                <Stack.Screen name="AddFee" component={AddFeeScreen} />
            </Stack.Group>
        </Stack.Navigator>
    );
}