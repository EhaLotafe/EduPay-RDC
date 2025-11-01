// app/screens/SchoolRegisterScreen.tsx
import React, { useState } from "react";
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Toast from "react-native-toast-message";
import api from "../../src/services/api";

export default function SchoolRegisterScreen({ navigation }: any) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const showToast = (type: "success" | "error", text1: string, text2?: string) =>
    Toast.show({ type, text1, text2, position: "bottom" });

  const onRegister = async () => {
    if (!name || !email || !password) return showToast("error", "Champs requis", "Tous les champs sont obligatoires");
    setLoading(true);
    try {
      const res = await api.post("/auth/register-school", { name, email, password });
      showToast("success", "Compte créé");
      navigation.replace("SchoolLogin");
    } catch (e: any) {
      console.error(e);
      showToast("error", "Erreur", e?.response?.data?.message || "Impossible de créer le compte");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, padding: 24, backgroundColor: "#FAFAFA" }}>
      <View style={{ alignItems: "center", marginBottom: 24 }}>
        <Text style={{ fontSize: 22, fontWeight: "700" }}>Créer un compte école</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Nom de l'école</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} />

        <Text style={[styles.label, { marginTop: 12 }]}>Email</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" />

        <Text style={[styles.label, { marginTop: 12 }]}>Mot de passe</Text>
        <TextInput secureTextEntry style={styles.input} value={password} onChangeText={setPassword} />

        <TouchableOpacity style={[styles.btn, loading && { opacity: 0.7 }]} onPress={onRegister} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Créer</Text>}
        </TouchableOpacity>
      </View>

      <Toast />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  form: { backgroundColor: "#fff", padding: 16, borderRadius: 12, elevation: 2 },
  label: { fontSize: 13, color: "#666", marginBottom: 6 },
  input: { borderWidth: 1, borderColor: "#eee", padding: 12, borderRadius: 8, backgroundColor: "#fafafa" },
  btn: { backgroundColor: "#2E7D32", padding: 14, borderRadius: 10, marginTop: 16, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700" },
});
