import React from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons"; // ← AJOUT DE L'IMPORT
import ChildCard from "./ChildCard";

interface Child {
  id: string;
  name: string;
  classGrade: string;
  school: {
    name: string;
  };
  fees: any[];
}

interface ChildListProps {
  children: Child[];
  onChildPress: (child: Child) => void;
}

const ChildList: React.FC<ChildListProps> = ({ children, onChildPress }) => {
  if (children.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="people-outline" size={48} color="#CCC" />
        <Text style={styles.emptyText}>Aucun enfant enregistré</Text>
        <Text style={styles.emptySubtext}>
          Ajoutez votre premier enfant pour commencer
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mes enfants</Text>
        <Text style={styles.count}>({children.length})</Text>
      </View>
      
      <FlatList
        horizontal
        data={children}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <ChildCard 
            child={item} 
            onPayPress={onChildPress}
          />
        )}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
  },
  count: {
    fontSize: 14,
    color: "#666",
    marginLeft: 6,
  },
  listContent: {
    paddingHorizontal: 4,
  },
  emptyContainer: {
    alignItems: "center",
    padding: 40,
    backgroundColor: "#fff",
    borderRadius: 16,
    marginHorizontal: 4,
  },
  emptyText: {
    fontSize: 16,
    color: "#666",
    marginTop: 12,
    fontWeight: "500",
  },
  emptySubtext: {
    fontSize: 14,
    color: "#999",
    marginTop: 4,
    textAlign: "center",
  },
});

export default React.memo(ChildList);