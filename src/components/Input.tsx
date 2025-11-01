// app/components/Input.tsx
import React from "react";
import { View, TextInput, Text, StyleSheet } from "react-native";

interface InputProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "email-address" | "numeric" | "phone-pad";
  secureTextEntry?: boolean;
  maxLength?: number;
}

const Input: React.FC<InputProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  secureTextEntry = false,
  maxLength,
}) => {
  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#999"
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        maxLength={maxLength}
      />
    </View>
  );
};

// ---- Input OTP ----
interface OTPInputProps {
  code: string;
  setCode: (text: string) => void;
  length?: number;
}

export const OTPInput: React.FC<OTPInputProps> = ({ code, setCode, length = 6 }) => {
  return (
    <View style={styles.otpContainer}>
      {Array.from({ length }).map((_, i) => (
        <TextInput
          key={i}
          style={styles.otpInput}
          keyboardType="number-pad"
          maxLength={1}
          value={code[i] || ""}
          onChangeText={(text) => {
            let newCode = code.split("");
            newCode[i] = text;
            setCode(newCode.join(""));
          }}
        />
      ))}
    </View>
  );
};

export default Input;

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: "#333",
  },
  // ---- Styles OTP ----
  otpContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 16,
  },
  otpInput: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    fontSize: 20,
    textAlign: "center",
    paddingVertical: 12,
    width: 50,
    color: "#333",
  },
});
