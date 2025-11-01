// src/types/parent.ts
export interface School {
  id: string;
  name: string;
  email?: string;
  address?: string;
  phone?: string;
}

export interface Fee {
  id: string;
  amount: number;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue';
  description: string;
  feeType: string;
  currency: string;
  childId?: string; // ← AJOUT pour le contexte
  childName?: string; // ← AJOUT pour l'affichage
}

export interface Child {
  id: string;
  name: string;
  classGrade: string;
  school: School;
  fees: Fee[];
  createdAt?: string;
}

export interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: 'completed' | 'pending' | 'failed' | 'cancelled';
  paymentMethod?: string;
  createdAt: string;
  transactionId?: string;
  fee?: {
    id: string;
    feeType: string;
    child: {
      id: string;
      name: string;
      classGrade: string;
    };
  };
}

export interface ParentProfile {
  id: string;
  phone: string;
  name: string;
  email?: string;
  verified: boolean;
  children: Child[];
  createdAt?: string;
}