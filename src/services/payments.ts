// frontend/app/services/payments.ts
import api from "./api";

export type Payment = {
  id: string;
  childId: string;
  childName: string;
  amount: number;
  provider: string;
  status: "pending" | "paid" | "failed";
  date: string;
  transactionId: string;
};

// Initier un paiement Mobile Money
export async function initiatePayment(
  childId: string,
  amount: number,
  provider: string,
  phone: string
) {
  const res = await api.post("/payments/initiate/", {
    childId,
    amount,
    provider,
    phone,
  });
  return res.data;
}

// Confirmer le paiement avec OTP
export async function confirmPayment(transactionId: string, otp: string) {
  const res = await api.post("/payments/confirm/", { transactionId, otp });
  return res.data;
}

// Récupérer l’historique des paiements
export async function getPaymentHistory(): Promise<Payment[]> {
  const res = await api.get("/payments/history/");
  return res.data;
}

// Récupérer les détails d’un reçu
export async function getReceipt(transactionId: string) {
  const res = await api.get(`/payments/receipt/${transactionId}/`);
  return res.data;
}
