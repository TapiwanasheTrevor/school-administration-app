import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { BillingPeriod, BillingJob, Term } from '@/lib/types/billing';
import { billingService } from './billing-service';

export class AutoBillingService {
  private getBillingJobsCollection(schoolId: string) {
    return collection(db, 'schools', schoolId, 'billingJobs');
  }

  /**
   * Check if a billing job already exists for a specific period
   */
  async billingJobExists(
    schoolId: string,
    periodIdentifier: string
  ): Promise<boolean> {
    const jobsRef = this.getBillingJobsCollection(schoolId);
    const q = query(jobsRef, where('periodIdentifier', '==', periodIdentifier));
    const snapshot = await getDocs(q);

    return !snapshot.empty;
  }

  /**
   * Generate term bills for all active students
   */
  async generateTermBills(
    schoolId: string,
    term: Term,
    executedBy: string
  ): Promise<BillingJob> {
    // Check for duplicate billing
    const exists = await this.billingJobExists(schoolId, term.name);
    if (exists) {
      throw new Error(`Billing job already exists for ${term.name}`);
    }

    // Get all active students with termly billing
    const studentsRef = collection(db, 'schools', schoolId, 'students');
    const q = query(
      studentsRef,
      where('isActive', '==', true),
      where('billingFrequency', '==', 'termly')
    );
    const studentsSnapshot = await getDocs(q);

    let studentsProcessed = 0;
    let studentsBilled = 0;
    const batch = writeBatch(db);
    let batchCount = 0;

    try {
      for (const studentDoc of studentsSnapshot.docs) {
        studentsProcessed++;
        const student = studentDoc.data();

        // Check if student already has a billing period for this term
        const periodExists = await billingService.billingPeriodExists(
          schoolId,
          studentDoc.id,
          term.name
        );

        if (periodExists) {
          console.log(`Skipping student ${studentDoc.id} - already billed for ${term.name}`);
          continue;
        }

        // Calculate previous outstanding balance
        const previousBalance = await billingService.calculateOutstandingBalance(
          schoolId,
          studentDoc.id
        );

        // Create billing period
        const baseAmount = student.feeAmount || 0;
        const totalDue = baseAmount + previousBalance;

        const billingPeriod: Omit<BillingPeriod, 'id'> = {
          periodType: 'term',
          periodIdentifier: term.name,
          periodStart: term.startDate,
          periodEnd: term.endDate,
          baseAmount,
          previousBalance,
          totalDue,
          totalPaid: 0,
          balance: totalDue,
          feeTypeName: student.feeType || '',
          feeTypeId: student.feeTypeId || '',
          status: 'pending',
          billedAt: Timestamp.now(),
          payments: [],
        };

        const periodRef = doc(
          collection(db, 'schools', schoolId, 'students', studentDoc.id, 'billingPeriods')
        );
        batch.set(periodRef, billingPeriod);

        // Update student summary fields
        const lifetimeTotals = await billingService.calculateLifetimeTotals(
          schoolId,
          studentDoc.id
        );

        const studentRef = doc(db, 'schools', schoolId, 'students', studentDoc.id);
        batch.update(studentRef, {
          currentPeriodId: periodRef.id,
          totalLifetimeDue: lifetimeTotals.totalLifetimeDue + totalDue,
          totalLifetimePaid: lifetimeTotals.totalLifetimePaid,
          overallBalance: lifetimeTotals.overallBalance + totalDue,
          // Update legacy fields for backward compatibility
          amountDue: totalDue,
          balance: lifetimeTotals.overallBalance + totalDue,
        });

        studentsBilled++;
        batchCount++;

        // Firestore batch limit is 500 operations
        if (batchCount >= 250) {
          await batch.commit();
          batchCount = 0;
        }
      }

      // Commit any remaining batched operations
      if (batchCount > 0) {
        await batch.commit();
      }

      // Create billing job record
      const billingJob: Omit<BillingJob, 'id'> = {
        jobType: 'termly',
        periodIdentifier: term.name,
        executedAt: Timestamp.now(),
        executedBy,
        studentsProcessed,
        studentsBilled,
        status: 'completed',
      };

      const jobRef = await addDoc(this.getBillingJobsCollection(schoolId), billingJob);

      return {
        id: jobRef.id,
        ...billingJob,
      };
    } catch (error) {
      // Create failed billing job record
      const billingJob: Omit<BillingJob, 'id'> = {
        jobType: 'termly',
        periodIdentifier: term.name,
        executedAt: Timestamp.now(),
        executedBy,
        studentsProcessed,
        studentsBilled,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      };

      const jobRef = await addDoc(this.getBillingJobsCollection(schoolId), billingJob);

      throw error;
    }
  }

  /**
   * Generate monthly bills for all active students
   */
  async generateMonthlyBills(
    schoolId: string,
    year: number,
    month: number,
    executedBy: string
  ): Promise<BillingJob> {
    const periodIdentifier = billingService.generateMonthlyPeriodIdentifier(
      new Date(year, month, 1)
    );

    // Check for duplicate billing
    const exists = await this.billingJobExists(schoolId, periodIdentifier);
    if (exists) {
      throw new Error(`Billing job already exists for ${periodIdentifier}`);
    }

    const { start, end } = billingService.getMonthDateRange(year, month);

    // Get all active students with monthly billing
    const studentsRef = collection(db, 'schools', schoolId, 'students');
    const q = query(
      studentsRef,
      where('isActive', '==', true),
      where('billingFrequency', '==', 'monthly')
    );
    const studentsSnapshot = await getDocs(q);

    let studentsProcessed = 0;
    let studentsBilled = 0;
    const batch = writeBatch(db);
    let batchCount = 0;

    try {
      for (const studentDoc of studentsSnapshot.docs) {
        studentsProcessed++;
        const student = studentDoc.data();

        // Check if student already has a billing period for this month
        const periodExists = await billingService.billingPeriodExists(
          schoolId,
          studentDoc.id,
          periodIdentifier
        );

        if (periodExists) {
          console.log(`Skipping student ${studentDoc.id} - already billed for ${periodIdentifier}`);
          continue;
        }

        // Calculate previous outstanding balance
        const previousBalance = await billingService.calculateOutstandingBalance(
          schoolId,
          studentDoc.id
        );

        // Create billing period
        const baseAmount = student.feeAmount || 0;
        const totalDue = baseAmount + previousBalance;

        const billingPeriod: Omit<BillingPeriod, 'id'> = {
          periodType: 'month',
          periodIdentifier,
          periodStart: Timestamp.fromDate(start),
          periodEnd: Timestamp.fromDate(end),
          baseAmount,
          previousBalance,
          totalDue,
          totalPaid: 0,
          balance: totalDue,
          feeTypeName: student.feeType || '',
          feeTypeId: student.feeTypeId || '',
          status: 'pending',
          billedAt: Timestamp.now(),
          payments: [],
        };

        const periodRef = doc(
          collection(db, 'schools', schoolId, 'students', studentDoc.id, 'billingPeriods')
        );
        batch.set(periodRef, billingPeriod);

        // Update student summary fields
        const lifetimeTotals = await billingService.calculateLifetimeTotals(
          schoolId,
          studentDoc.id
        );

        const studentRef = doc(db, 'schools', schoolId, 'students', studentDoc.id);
        batch.update(studentRef, {
          currentPeriodId: periodRef.id,
          totalLifetimeDue: lifetimeTotals.totalLifetimeDue + totalDue,
          totalLifetimePaid: lifetimeTotals.totalLifetimePaid,
          overallBalance: lifetimeTotals.overallBalance + totalDue,
          // Update legacy fields for backward compatibility
          amountDue: totalDue,
          balance: lifetimeTotals.overallBalance + totalDue,
        });

        studentsBilled++;
        batchCount++;

        // Firestore batch limit is 500 operations
        if (batchCount >= 250) {
          await batch.commit();
          batchCount = 0;
        }
      }

      // Commit any remaining batched operations
      if (batchCount > 0) {
        await batch.commit();
      }

      // Create billing job record
      const billingJob: Omit<BillingJob, 'id'> = {
        jobType: 'monthly',
        periodIdentifier,
        executedAt: Timestamp.now(),
        executedBy,
        studentsProcessed,
        studentsBilled,
        status: 'completed',
      };

      const jobRef = await addDoc(this.getBillingJobsCollection(schoolId), billingJob);

      return {
        id: jobRef.id,
        ...billingJob,
      };
    } catch (error) {
      // Create failed billing job record
      const billingJob: Omit<BillingJob, 'id'> = {
        jobType: 'monthly',
        periodIdentifier,
        executedAt: Timestamp.now(),
        executedBy,
        studentsProcessed,
        studentsBilled,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      };

      const jobRef = await addDoc(this.getBillingJobsCollection(schoolId), billingJob);

      throw error;
    }
  }

  /**
   * Get billing jobs history
   */
  async getBillingJobs(schoolId: string): Promise<BillingJob[]> {
    const jobsRef = this.getBillingJobsCollection(schoolId);
    const q = query(jobsRef, orderBy('executedAt', 'desc'));
    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as BillingJob[];
  }
}

export const autoBillingService = new AutoBillingService();
