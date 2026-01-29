# Automatic Billing System Implementation

## Overview
This document describes the automatic billing system with term management, outstanding balance carry-forward, and FIFO payment allocation that has been implemented.

## Implemented Features

### 1. Core Type Definitions
**File: `/lib/types/billing.ts`**
- `Term` - Academic term structure with dates and status
- `BillingPeriod` - Individual billing period with carry-forward balances
- `BillingJob` - Record of automated billing executions
- `FeeType` - Enhanced with billing frequency (monthly/termly)
- `Payment` - Payment record structure

### 2. Services Layer

#### Term Service (`/lib/services/term-service.ts`)
- Create, update, delete, and list academic terms
- Automatic status management (upcoming/current/past)
- Term validation and date handling

#### Billing Service (`/lib/services/billing-service.ts`)
- Get student billing periods (newest first)
- Get unpaid periods (oldest first for FIFO)
- Calculate outstanding balances
- Calculate lifetime totals
- Determine billing period status
- Generate period identifiers

#### Auto Billing Service (`/lib/services/auto-billing-service.ts`)
- Generate term bills for all students with termly frequency
- Generate monthly bills for all students with monthly frequency
- Duplicate billing prevention
- Automatic carry-forward of previous balances
- Batch processing for large schools (500 operations per batch)
- Billing job history tracking

#### Payment Service (`/lib/services/payment-service.ts`)
- FIFO payment allocation (oldest period first)
- Distribute payments across multiple billing periods
- Update billing period payment arrays
- Maintain backward compatibility with legacy payment structure

### 3. User Interface Components

#### Term Management
- **`/components/term-form.tsx`** - Create/edit term form
- **`/components/term-list.tsx`** - Display and manage terms
- **`/app/dashboard/terms/page.tsx`** - Term management page with tabs

#### Billing Management
- **`/components/billing-trigger.tsx`** - Manual billing generation UI with preview
- **`/components/billing-job-list.tsx`** - History of billing executions
- **`/app/dashboard/billing/page.tsx`** - Billing management page

#### Billing History
- **`/components/billing-history.tsx`** - Student billing timeline with expandable periods
- **`/components/billing-period-detail.tsx`** - Detailed view of single billing period
- Added "Billing History" tab to student detail modal

#### Enhanced Components
- **Updated `/app/dashboard/fee-types/page.tsx`**:
  - Added billing frequency field (Monthly/Termly)
  - Display billing frequency in management table

- **Updated `/components/student-enrollment-form.tsx`**:
  - Save billing frequency to student record
  - Create initial billing period on enrollment
  - Set up student summary fields

- **Updated `/components/student-payment-dialog.tsx`**:
  - Integrate FIFO payment service
  - Payment method selection
  - Payment reference field
  - Automatic distribution across billing periods

- **Updated `/components/admin-sidebar.tsx`**:
  - Added "Terms" navigation link
  - Added "Billing" navigation link

### 4. Data Migration
**File: `/lib/migrations/migrate-to-billing-periods.ts`**
- Convert existing students to new billing periods structure
- Create "Legacy Period" for existing students
- Migrate payment history
- Update student summary fields
- Rollback capability

## Data Structure

### Student Document (Enhanced)
```typescript
{
  // Existing fields...
  feeTypeId: string,
  billingFrequency: 'monthly' | 'termly',

  // Summary fields
  totalLifetimePaid: number,
  totalLifetimeDue: number,
  overallBalance: number,
  isActive: boolean,

  // Legacy fields (maintained for backward compatibility)
  amountDue: number,
  totalPaid: number,
  balance: number,
  payments: Payment[]
}
```

### Billing Period Subcollection
**Path**: `schools/{schoolId}/students/{studentId}/billingPeriods/{periodId}`
```typescript
{
  periodType: 'term' | 'month',
  periodIdentifier: string,  // "Term 1 2024" or "January 2024"
  periodStart: Timestamp,
  periodEnd: Timestamp,
  baseAmount: number,         // Fee for this period
  previousBalance: number,    // Carried forward
  totalDue: number,           // baseAmount + previousBalance
  totalPaid: number,
  balance: number,
  feeTypeName: string,
  feeTypeId: string,
  status: 'pending' | 'partial' | 'paid',
  billedAt: Timestamp,
  payments: Payment[]
}
```

### Terms Collection
**Path**: `schools/{schoolId}/terms/{termId}`
```typescript
{
  name: string,              // "Term 1 2024"
  termNumber: number,        // 1, 2, 3
  academicYear: string,      // "2024"
  startDate: Timestamp,
  endDate: Timestamp,
  status: 'upcoming' | 'current' | 'past',
  createdAt: Timestamp
}
```

### Billing Jobs Collection
**Path**: `schools/{schoolId}/billingJobs/{jobId}`
```typescript
{
  jobType: 'monthly' | 'termly',
  periodIdentifier: string,
  executedAt: Timestamp,
  executedBy: string,
  studentsProcessed: number,
  studentsBilled: number,
  status: 'completed' | 'failed',
  error?: string
}
```

## User Workflows

### 1. Setup Academic Terms
1. Navigate to Terms page
2. Create terms with dates (e.g., "Term 1 2024", Jan 1 - Apr 30)
3. Terms automatically update status based on dates

### 2. Configure Fee Types
1. Navigate to Fee Types page
2. Create fee types with billing frequency
3. Select "Termly" or "Monthly" for each fee type

### 3. Enroll Students
1. Navigate to Students > Enroll
2. Select student details and fee type
3. System automatically:
   - Creates student record with billing frequency
   - Creates initial billing period
   - Sets up summary fields

### 4. Generate Bills
1. Navigate to Billing page
2. Select billing type (Term or Monthly)
3. Choose period from dropdown
4. Preview count of students to be billed
5. Click "Generate Bills"
6. System automatically:
   - Calculates previous outstanding balances
   - Creates new billing periods with carry-forward
   - Updates student summaries
   - Records billing job

### 5. Record Payments
1. Open student detail modal
2. Go to Payments tab
3. Enter payment amount and method
4. System automatically:
   - Applies payment to oldest unpaid period (FIFO)
   - Updates billing period totals and status
   - If payment exceeds period balance, applies to next period
   - Updates student lifetime totals

### 6. View Billing History
1. Open student detail modal
2. Go to Billing History tab
3. View all billing periods chronologically
4. Expand periods to see payment details

## Key Features Implemented

✅ Term management with automatic status updates
✅ Billing frequency on fee types (monthly/termly)
✅ Initial billing period creation on enrollment
✅ Automatic billing generation with preview
✅ Outstanding balance carry-forward
✅ FIFO payment allocation (oldest period first)
✅ Overpayment handling (applies to next period)
✅ Billing period subcollection (unlimited history)
✅ Billing job history and tracking
✅ Duplicate billing prevention
✅ Student billing history timeline
✅ Payment tracking per billing period
✅ Backward compatibility with legacy fields
✅ Data migration script

## Security Considerations

### Firestore Security Rules Needed
Add to `firestore.rules`:
```javascript
match /schools/{schoolId}/terms/{termId} {
  allow read: if isAuthenticated();
  allow write: if isAdmin(schoolId);
}

match /schools/{schoolId}/students/{studentId}/billingPeriods/{periodId} {
  allow read: if isAuthenticated();
  allow write: if isAdmin(schoolId);
}

match /schools/{schoolId}/billingJobs/{jobId} {
  allow read: if isAuthenticated();
  allow write: if isAdmin(schoolId);
}
```

## Migration Guide

### For Existing Schools

1. **Backup Data**: Export all student and payment data before migration

2. **Run Migration Script**:
```typescript
import { migrateStudentsToBillingPeriods } from '@/lib/migrations/migrate-to-billing-periods';

const result = await migrateStudentsToBillingPeriods(schoolId);
console.log(`Migrated ${result.studentsProcessed} students`);
if (result.errors.length > 0) {
  console.error('Errors:', result.errors);
}
```

3. **Verify Migration**:
   - Check billing history for sample students
   - Verify balances match
   - Test payment recording

4. **Create Terms**: Set up academic terms for the current year

5. **Update Fee Types**: Add billing frequency to existing fee types

6. **Start Using**: Begin generating bills for new periods

### Rollback (if needed)
```typescript
import { rollbackBillingPeriodsMigration } from '@/lib/migrations/migrate-to-billing-periods';

const result = await rollbackBillingPeriodsMigration(schoolId);
```

## Testing Checklist

- [ ] Create and manage terms
- [ ] Create fee types with different frequencies
- [ ] Enroll new student - verify billing period created
- [ ] Generate term bills - verify all termly students billed
- [ ] Generate monthly bills - verify all monthly students billed
- [ ] Record payment - verify FIFO allocation
- [ ] Record overpayment - verify applies to next period
- [ ] View billing history - verify all periods shown
- [ ] Test duplicate billing prevention
- [ ] Verify inactive students not billed
- [ ] Test mid-term enrollment (full fee charged)
- [ ] Verify backward compatibility (legacy reports still work)

## Performance Notes

- Billing generation uses Firestore batch writes (500 operations limit)
- For schools with 1000+ students, billing runs in batches
- Billing periods stored in subcollections to keep student documents lean
- Queries use compound indexes for optimal performance

## Future Enhancements

Potential improvements:
- Email/SMS notifications on billing
- Payment reminders for outstanding balances
- Pro-rated fees for mid-term enrollment
- Bulk payment import
- Payment receipt generation
- Financial reports filtered by billing period
- Parent portal to view billing history
- Automatic late fees
- Payment plans/installments
- Multi-currency support

## Support

For issues or questions about the billing system:
1. Check this documentation
2. Review the plan in the project files
3. Examine the service implementations
4. Test with sample data first
