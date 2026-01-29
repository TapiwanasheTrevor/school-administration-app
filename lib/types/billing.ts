import { Timestamp } from 'firebase/firestore';

export interface Term {
  id: string;
  name: string;              // "Term 1 2024"
  termNumber: number;        // 1, 2, 3
  academicYear: string;      // "2024"
  startDate: Timestamp;
  endDate: Timestamp;
  status: 'upcoming' | 'current' | 'past';
  createdAt: Timestamp;
}

export interface Payment {
  id: string;
  amount: number;
  date: Timestamp;
  method: string;
  reference?: string;
  recordedBy: string;
}

export interface BillingPeriod {
  id: string;
  periodType: 'term' | 'month';
  periodIdentifier: string;    // "Term 1 2024" or "January 2024"
  periodStart: Timestamp;
  periodEnd: Timestamp;

  baseAmount: number;          // Fee for this period
  previousBalance: number;     // Carried forward from previous periods
  totalDue: number;            // baseAmount + previousBalance
  totalPaid: number;
  balance: number;             // totalDue - totalPaid

  feeTypeName: string;
  feeTypeId: string;
  status: 'pending' | 'partial' | 'paid';
  billedAt: Timestamp;

  payments: Payment[];         // Inline payment records
}

export interface BillingJob {
  id: string;
  jobType: 'monthly' | 'termly';
  periodIdentifier: string;
  executedAt: Timestamp;
  executedBy: string;
  studentsProcessed: number;
  studentsBilled: number;
  status: 'completed' | 'failed';
  error?: string;
}

export interface FeeType {
  id: string;
  name: string;
  amount: number;
  description?: string;
  billingFrequency: 'monthly' | 'termly';
  isActive: boolean;
  createdAt: Timestamp;
}

export interface StudentBillingInfo {
  feeType: string;
  feeTypeId: string;
  feeAmount: number;
  billingFrequency: 'monthly' | 'termly';

  // Summary fields
  currentPeriodId?: string;
  totalLifetimePaid: number;
  totalLifetimeDue: number;
  overallBalance: number;

  // Legacy fields (backward compatibility)
  amountDue: number;
  totalPaid: number;
  balance: number;
  payments: Payment[];
}
