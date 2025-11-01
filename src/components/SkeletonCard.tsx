import React from 'react';
import { View, StyleSheet } from 'react-native';
import { getTheme } from '../core/theme';

type Props = {
  count?: number;
};

// Composant de chargement squelette pour React Native
export const SkeletonCard: React.FC<Props> = ({ count = 3 }) => {
  const AppTheme = getTheme();

  // On utilise StyleSheet pour un meilleur rendu et des performances optimisées
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      flexDirection: 'column',
      paddingHorizontal: 16,
    },
    card: {
      marginVertical: 8,
      padding: 16,
      backgroundColor: AppTheme.colors.surface,
      borderRadius: AppTheme.radius.md,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2, // Pour Android
      width: '100%',
    },
    // Styles pour les barres qui simulent le contenu
    line1: {
      height: 16,
      width: '80%',
      backgroundColor: AppTheme.colors.muted,
      opacity: 0.3,
      borderRadius: AppTheme.radius.sm,
      marginBottom: 8,
    },
    line2: {
      height: 12,
      width: '60%',
      backgroundColor: AppTheme.colors.muted,
      opacity: 0.2,
      borderRadius: AppTheme.radius.sm,
      marginBottom: 8,
    },
    line3: {
      height: 10,
      width: '90%',
      backgroundColor: AppTheme.colors.muted,
      opacity: 0.1,
      borderRadius: AppTheme.radius.sm,
    },
  });

  return (
    <View style={styles.container}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.card}>
          <View style={styles.line1} />
          <View style={styles.line2} />
          <View style={styles.line3} />
        </View>
      ))}
    </View>
  );
};
