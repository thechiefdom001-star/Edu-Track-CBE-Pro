
import { FeeItem, AppSettings, Grade } from './types';

export const GRADES: { value: Grade; label: string }[] = [
  { value: 'grade7', label: 'Grade 7' },
  { value: 'grade8', label: 'Grade 8' },
  { value: 'grade9', label: 'Grade 9' },
];

export const DEFAULT_REMINDER_TEMPLATE = `Dear {{parentName}},

This is a professional reminder regarding the outstanding school fee balance for {{studentName}} (Adm: {{studentId}}).

Our records show a pending balance of {{balanceAmount}}. We kindly request that this amount be settled by {{dueDate}} to ensure uninterrupted learning for the student.

Payment can be made via our standard channels. Thank you for your continued cooperation.

Best Regards,
{{schoolName}} Administration`;

export const DEFAULT_FEE_ITEMS: FeeItem[] = [
  { id: 'admission', name: 'Admission Fees', amount: 5000, category: 'Admission', isRequired: true, isActive: true, targetGrade: 'all' },
  { id: 'caution', name: 'Caution Fees', amount: 3000, category: 'Admission', isRequired: true, isActive: true, targetGrade: 'all' },
  { id: 'term1', name: 'Term 1 Tuition', amount: 20000, category: 'Tuition', isRequired: true, isActive: true, term: 1, targetGrade: 'all' },
  { id: 'term2', name: 'Term 2 Tuition', amount: 20000, category: 'Tuition', isRequired: true, isActive: true, term: 2, targetGrade: 'all' },
  { id: 'term3', name: 'Term 3 Tuition', amount: 20000, category: 'Tuition', isRequired: true, isActive: true, term: 3, targetGrade: 'all' },
  { id: 'pta', name: 'PTA Fees', amount: 1000, category: 'General', isRequired: true, isActive: true, targetGrade: 'all' },
  { id: 'grade7-lab', name: 'Grade 7 Science Kit', amount: 5000, category: 'Equipment', isRequired: false, isActive: true, targetGrade: 'grade7' },
  { id: 'grade8-field', name: 'Grade 8 Field Trip', amount: 12000, category: 'Activity', isRequired: false, isActive: true, targetGrade: 'grade8' },
  { id: 'grade9-exam', name: 'Grade 9 National Assessment', amount: 4500, category: 'Exams', isRequired: true, isActive: true, targetGrade: 'grade9' },
  { id: 'uniform', name: 'Uniform', amount: 7500, category: 'Equipment', isRequired: true, isActive: true, targetGrade: 'all' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  schoolName: 'Edu-Track Junior Academy',
  schoolAddress: 'P.O. Box 12345, Nairobi, Kenya',
  schoolPhone: '+254 712 345 678',
  schoolEmail: 'info@edutrack.ac.ke',
  currency: 'KES',
  academicYear: '2024/2025',
  reminderTemplate: DEFAULT_REMINDER_TEMPLATE,
};
