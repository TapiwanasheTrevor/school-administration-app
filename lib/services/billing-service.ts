import {
  collection,
  doc,
  getDocs,
  query,
  orderBy,
  where,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { BillingPeriod } from '@/lib/types/billing';

export class BillingService {
  private getBillingPeriodsCollection(schoolId: string, studentId: string) {
    return collection(db, 'schools', schoolId, 'students', studentId, 'billingPeriods');
  }

  /**
   * Get all billing periods for a student, ordered by period start date (newest first)
   */
  async getStudentBillingPeriods(
    schoolId: string,
    studentId: string
  ): Promise<BillingPeriod[]> {
    const periodsRef = this.getBillingPeriodsCollection(schoolId, studentId);
    const q = query(periodsRef, orderBy('periodStart', 'desc'));
    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as BillingPeriod[];
  }

  /**
   * Get unpaid/partially paid billing periods for a student, ordered oldest first (FIFO)
   */
  async getUnpaidBillingPeriods(
    schoolId: string,
    studentId: string
  ): Promise<BillingPeriod[]> {
    const periodsRef = this.getBillingPeriodsCollection(schoolId, studentId);
    const q = query(
      periodsRef,
      where('balance', '>', 0),
      orderBy('balance', 'asc'),
      orderBy('periodStart', 'asc')
    );
    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as BillingPeriod[];
  }

  /**
   * Calculate total outstanding balance across all billing periods
   */
  async calculateOutstandingBalance(
    schoolId: string,
    studentId: string
  ): Promise<number> {
    const unpaidPeriods = await this.getUnpaidBillingPeriods(schoolId, studentId);
    return unpaidPeriods.reduce((sum, period) => sum + period.balance, 0);
  }

  /**
   * Calculate lifetime totals for a student
   */
  async calculateLifetimeTotals(
    schoolId: string,
    studentId: string
  ): Promise<{
    totalLifetimeDue: number;
    totalLifetimePaid: number;
    overallBalance: number;
  }> {
    const periods = await this.getStudentBillingPeriods(schoolId, studentId);

    const totalLifetimeDue = periods.reduce((sum, period) => sum + period.totalDue, 0);
    const totalLifetimePaid = periods.reduce((sum, period) => sum + period.totalPaid, 0);
    const overallBalance = totalLifetimeDue - totalLifetimePaid;

    return {
      totalLifetimeDue,
      totalLifetimePaid,
      overallBalance,
    };
  }

  /**
   * Determine billing period status based on payment
   */
  determineBillingPeriodStatus(totalDue: number, totalPaid: number): 'pending' | 'partial' | 'paid' {
    if (totalPaid === 0) {
      return 'pending';
    } else if (totalPaid >= totalDue) {
      return 'paid';
    } else {
      return 'partial';
    }
  }

  /**
   * Generate period identifier for monthly billing
   */
  generateMonthlyPeriodIdentifier(date: Date): string {
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
  }

  /**
   * Get month start and end dates
   */
  getMonthDateRange(year: number, month: number): { start: Date; end: Date } {
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0, 23, 59, 59, 999);
    return { start, end };
  }

  /**
   * Check if a billing period exists for a specific period identifier
   */
  async billingPeriodExists(
    schoolId: string,
    studentId: string,
    periodIdentifier: string
  ): Promise<boolean> {
    const periodsRef = this.getBillingPeriodsCollection(schoolId, studentId);
    const q = query(periodsRef, where('periodIdentifier', '==', periodIdentifier));
    const snapshot = await getDocs(q);

    return !snapshot.empty;
  }
}

export const billingService = new BillingService();
