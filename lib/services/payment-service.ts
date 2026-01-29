import {
  collection,
  doc,
  getDocs,
  updateDoc,
  Timestamp,
  writeBatch,
  query,
  orderBy,
  where,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { BillingPeriod, Payment } from '@/lib/types/billing';
import { billingService } from './billing-service';

export class PaymentService {
  /**
   * Record a payment and distribute it across unpaid billing periods (FIFO)
   */
  async recordPayment(
    schoolId: string,
    studentId: string,
    paymentAmount: number,
    paymentMethod: string,
    paymentReference: string,
    recordedBy: string
  ): Promise<void> {
    if (paymentAmount <= 0) {
      throw new Error('Payment amount must be greater than 0');
    }

    // Get all unpaid periods ordered by period start (oldest first - FIFO)
    const unpaidPeriods = await billingService.getUnpaidBillingPeriods(
      schoolId,
      studentId
    );

    if (unpaidPeriods.length === 0) {
      throw new Error('No outstanding balance found');
    }

    const batch = writeBatch(db);
    let remainingPayment = paymentAmount;

    // Create base payment object
    const basePayment: Omit<Payment, 'id'> = {
      amount: 0, // Will be set for each period
      date: Timestamp.now(),
      method: paymentMethod,
      reference: paymentReference,
      recordedBy,
    };

    // Distribute payment across periods (FIFO)
    for (const period of unpaidPeriods) {
      if (remainingPayment <= 0) break;

      const paymentForThisPeriod = Math.min(remainingPayment, period.balance);

      // Create payment record for this period
      const payment: Payment = {
        ...basePayment,
        id: `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        amount: paymentForThisPeriod,
      };

      // Update period
      const newTotalPaid = period.totalPaid + paymentForThisPeriod;
      const newBalance = period.balance - paymentForThisPeriod;
      const newStatus = billingService.determineBillingPeriodStatus(
        period.totalDue,
        newTotalPaid
      );

      const periodRef = doc(
        db,
        'schools',
        schoolId,
        'students',
        studentId,
        'billingPeriods',
        period.id
      );

      batch.update(periodRef, {
        totalPaid: newTotalPaid,
        balance: newBalance,
        status: newStatus,
        payments: [...period.payments, payment],
      });

      remainingPayment -= paymentForThisPeriod;
    }

    // Update student summary fields
    const lifetimeTotals = await billingService.calculateLifetimeTotals(
      schoolId,
      studentId
    );

    const studentRef = doc(db, 'schools', schoolId, 'students', studentId);

    // Add payment to legacy payments array for backward compatibility
    const legacyPayment = {
      amount: paymentAmount,
      date: Timestamp.now(),
      method: paymentMethod,
      reference: paymentReference,
      recordedBy,
    };

    batch.update(studentRef, {
      totalLifetimePaid: lifetimeTotals.totalLifetimePaid + paymentAmount,
      overallBalance: lifetimeTotals.overallBalance - paymentAmount,
      // Update legacy fields for backward compatibility
      totalPaid: lifetimeTotals.totalLifetimePaid + paymentAmount,
      balance: lifetimeTotals.overallBalance - paymentAmount,
      lastPaymentDate: Timestamp.now(),
      payments: [...(await this.getLegacyPayments(schoolId, studentId)), legacyPayment],
    });

    await batch.commit();
  }

  /**
   * Get legacy payments array from student document
   */
  private async getLegacyPayments(
    schoolId: string,
    studentId: string
  ): Promise<any[]> {
    const studentRef = doc(db, 'schools', schoolId, 'students', studentId);
    const studentSnap = await getDocs(
      query(collection(db, 'schools', schoolId, 'students'), where('__name__', '==', studentId))
    );

    if (studentSnap.empty) return [];

    const studentData = studentSnap.docs[0].data();
    return studentData.payments || [];
  }
}

export const paymentService = new PaymentService();
