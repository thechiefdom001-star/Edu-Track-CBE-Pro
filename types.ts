export type Grade = 'grade7' | 'grade8' | 'grade9';

export interface FeeItem {
  id: string;
  name: string;
  amount: number;
  category: string;
  isRequired: boolean;
  isActive: boolean;
  term?: 1 | 2 | 3;
  targetGrade?: Grade | 'all';
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  class: Grade;
  dob: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  parentAddress: string;
  assignedFees: string[]; // Array of FeeItem IDs
  dateAdded: string;
}

export interface Payment {
  id: string;
  receiptNo: string;
  studentId: string;
  feeItemId: string;
  amount: number;
  date: string;
  method: 'cash' | 'mpesa' | 'bank' | 'cheque' | 'waiver';
  reference?: string;
  notes?: string;
  recordedBy: string;
}

export interface AppSettings {
  schoolName: string;
  schoolAddress: string;
  schoolPhone: string;
  schoolEmail: string;
  currency: string;
  academicYear: string;
  schoolLogo?: string; // Base64 string
  reminderTemplate?: string;
}

export interface AppData {
  students: Student[];
  payments: Payment[];
  feeItems: FeeItem[];
  settings: AppSettings;
}