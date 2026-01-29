import {
  collection,
  getDocs,
  doc,
  addDoc,
  updateDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { BillingPeriod } from '@/lib/types/billing';

/**
 * Migration script to convert existing students to the new billing periods system
 *
 * This script:
 * 1. Finds all existing students
 * 2. Creates a "Legacy Period" billing period for each student
 * 3. Migrates existing payment data to the new structure
 * 4. Updates student summary fields
 */
export async function migrateStudentsToBillingPeriods(schoolId: string): Promise<{
  success: boolean;
  studentsProcessed: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let studentsProcessed = 0;

  try {
    // Get all students
    const studentsRef = collection(db, 'schools', schoolId, 'students');
    const studentsSnapshot = await getDocs(studentsRef);

    for (const studentDoc of studentsSnapshot.docs) {
      try {
        const student = studentDoc.data();

        // Check if student already has billing periods
        const billingPeriodsRef = collection(
          db,
          'schools',
          schoolId,
          'students',
          studentDoc.id,
          'billingPeriods'
        );
        const existingPeriods = await getDocs(billingPeriodsRef);

        if (!existingPeriods.empty) {
          console.log(`Skipping student ${studentDoc.id} - already has billing periods`);
          continue;
        }

        // Create legacy billing period
        const enrollmentDate = student.enrollmentDate || Timestamp.now();
        const now = new Date();
        const endDate = new Date(now.getFullYear(), now.getMonth() + 3, now.getDate());

        const legacyPeriod: Omit<BillingPeriod, 'id'> = {
          periodType: 'term',
          periodIdentifier: 'Legacy Period',
          periodStart: enrollmentDate,
          periodEnd: Timestamp.fromDate(endDate),
          baseAmount: student.amountDue || 0,
          previousBalance: 0,
          totalDue: student.amountDue || 0,
          totalPaid: student.totalPaid || 0,
          balance: student.balance || 0,
          feeTypeName: student.feeType || 'Unknown',
          feeTypeId: student.feeTypeId || '',
          status: (student.totalPaid || 0) === 0
            ? 'pending'
            : (student.balance || 0) > 0
            ? 'partial'
            : 'paid',
          billedAt: enrollmentDate,
          payments: (student.payments || []).map((payment: any) => ({
            id: `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            amount: payment.amount || 0,
            date: payment.date || payment.timestamp || Timestamp.now(),
            method: payment.method || 'cash',
            reference: payment.reference || '',
            recordedBy: payment.recordedBy || 'system',
          })),
        };

        // Add legacy period
        await addDoc(billingPeriodsRef, legacyPeriod);

        // Update student with new fields
        const studentRef = doc(db, 'schools', schoolId, 'students', studentDoc.id);
        await updateDoc(studentRef, {
          billingFrequency: student.billingFrequency || 'termly',
          totalLifetimePaid: student.totalPaid || 0,
          totalLifetimeDue: student.amountDue || 0,
          overallBalance: student.balance || 0,
          isActive: student.status === 'active' || true,
        });

        studentsProcessed++;
        console.log(`Migrated student ${studentDoc.id}`);
      } catch (error) {
        const errorMsg = `Error migrating student ${studentDoc.id}: ${error instanceof Error ? error.message : 'Unknown error'}`;
        errors.push(errorMsg);
        console.error(errorMsg);
      }
    }

    return {
      success: errors.length === 0,
      studentsProcessed,
      errors,
    };
  } catch (error) {
    errors.push(`Migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return {
      success: false,
      studentsProcessed,
      errors,
    };
  }
}

/**
 * Rollback migration (use with caution!)
 */
export async function rollbackBillingPeriodsMigration(schoolId: string): Promise<{
  success: boolean;
  studentsProcessed: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let studentsProcessed = 0;

  try {
    const studentsRef = collection(db, 'schools', schoolId, 'students');
    const studentsSnapshot = await getDocs(studentsRef);

    for (const studentDoc of studentsSnapshot.docs) {
      try {
        // Delete all billing periods
        const billingPeriodsRef = collection(
          db,
          'schools',
          schoolId,
          'students',
          studentDoc.id,
          'billingPeriods'
        );
        const periodsSnapshot = await getDocs(billingPeriodsRef);

        const batch = writeBatch(db);
        periodsSnapshot.docs.forEach((periodDoc) => {
          batch.delete(periodDoc.ref);
        });

        await batch.commit();

        studentsProcessed++;
        console.log(`Rolled back student ${studentDoc.id}`);
      } catch (error) {
        const errorMsg = `Error rolling back student ${studentDoc.id}: ${error instanceof Error ? error.message : 'Unknown error'}`;
        errors.push(errorMsg);
        console.error(errorMsg);
      }
    }

    return {
      success: errors.length === 0,
      studentsProcessed,
      errors,
    };
  } catch (error) {
    errors.push(`Rollback failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return {
      success: false,
      studentsProcessed,
      errors,
    };
  }
}
