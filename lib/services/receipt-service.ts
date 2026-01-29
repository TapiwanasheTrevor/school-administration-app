import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  where,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface Receipt {
  id: string;
  receiptNumber: string;
  studentId: string;
  studentName: string;
  studentEntryNumber: string;
  studentClass: string;
  amount: number;
  previousBalance: number;
  newBalance: number;
  paymentMethod: string;
  paymentReference?: string;
  date: Timestamp;
  schoolId: string;
  generatedBy: string;
  createdAt: Timestamp;
}

export class ReceiptService {
  /**
   * Generate a unique receipt number
   */
  generateReceiptNumber(): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `RCP-${timestamp}-${random}`;
  }

  /**
   * Save a receipt to Firestore
   */
  async saveReceipt(
    schoolId: string,
    receiptData: Omit<Receipt, 'id' | 'createdAt'>
  ): Promise<string> {
    const receiptsRef = collection(db, 'schools', schoolId, 'receipts');

    const docRef = await addDoc(receiptsRef, {
      ...receiptData,
      createdAt: Timestamp.now(),
    });

    return docRef.id;
  }

  /**
   * Get all receipts for a school
   */
  async getSchoolReceipts(schoolId: string): Promise<Receipt[]> {
    const receiptsRef = collection(db, 'schools', schoolId, 'receipts');
    const q = query(receiptsRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Receipt[];
  }

  /**
   * Get receipts for a specific student
   */
  async getStudentReceipts(schoolId: string, studentId: string): Promise<Receipt[]> {
    const receiptsRef = collection(db, 'schools', schoolId, 'receipts');
    const q = query(
      receiptsRef,
      where('studentId', '==', studentId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Receipt[];
  }

  /**
   * Get receipts for a date range
   */
  async getReceiptsByDateRange(
    schoolId: string,
    startDate: Date,
    endDate: Date
  ): Promise<Receipt[]> {
    const receiptsRef = collection(db, 'schools', schoolId, 'receipts');
    const q = query(
      receiptsRef,
      where('date', '>=', Timestamp.fromDate(startDate)),
      where('date', '<=', Timestamp.fromDate(endDate)),
      orderBy('date', 'desc')
    );
    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Receipt[];
  }
}

export const receiptService = new ReceiptService();
