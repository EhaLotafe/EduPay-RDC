// app/core/utils.ts

import { DEFAULT_CURRENCY } from "./constants";

// ✅ Formater montant (CDF avec séparateur milliers)
export const formatCurrency = (amount: number): string => {
  return `${amount.toLocaleString("fr-FR")} ${DEFAULT_CURRENCY}`;
};

// ✅ Formater date (jj/mm/aaaa)
export const formatDate = (date: Date): string => {
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

// ✅ Générer ID unique (mock)
export const generateId = (prefix = "id") => {
  return `${prefix}_${Math.random().toString(36).substr(2, 9)}`;
};

// ✅ Validation email simple
export const isValidEmail = (email: string): boolean => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

// ✅ Validation numéro téléphone (RDC)
export const isValidPhone = (phone: string): boolean => {
  const regex = /^[0-9]{9}$/; // ex: 812345678
  return regex.test(phone);
};
