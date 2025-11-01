// app/index.tsx
import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import Toast from 'react-native-toast-message';

// Import des composants modulaires
import AppNavigator from '../src/navigation/AppNavigator';
import { AuthProvider } from '../src/context/AuthContext';
import { ParentProvider } from '../src/context/ParentContext'; // ← AJOUT

// Configuration du Toast
const toastConfig = {
  success: (props: any) => (
    <View style={{ 
      height: 60, 
      width: '90%', 
      backgroundColor: '#2E7D32',
      padding: 15, 
      borderRadius: 10,
      flexDirection: 'row',
      alignItems: 'center'
    }}>
      <Ionicons name="checkmark-circle" size={24} color="#fff" />
      <View style={{ marginLeft: 10 }}>
        <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 14 }}>
          {props.text1}
        </Text>
        <Text style={{ color: '#fff', fontSize: 12 }}>
          {props.text2}
        </Text>
      </View>
    </View>
  ),
  error: (props: any) => (
    <View style={{ 
      height: 60, 
      width: '90%', 
      backgroundColor: '#E74C3C',
      padding: 15, 
      borderRadius: 10,
      flexDirection: 'row',
      alignItems: 'center'
    }}>
      <Ionicons name="close-circle" size={24} color="#fff" />
      <View style={{ marginLeft: 10 }}>
        <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 14 }}>
          {props.text1}
        </Text>
        <Text style={{ color: '#fff', fontSize: 12 }}>
          {props.text2}
        </Text>
      </View>
    </View>
  ),
  // Ajouter d'autres types si nécessaire
};

// Composant wrapper conditionnel pour ParentProvider
function ConditionalParentProvider({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      {/* ParentProvider sera conditionnel dans AppNavigator si nécessaire */}
      <ParentProvider>
        {children}
      </ParentProvider>
    </AuthProvider>
  );
}

export default function App() {
  return (
    <ConditionalParentProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FAFAFA" />
        <AppNavigator />
      </SafeAreaView>
      <Toast config={toastConfig} />
    </ConditionalParentProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAFAFA"
  }
});

// Ajouter les imports manquants pour Toast
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';