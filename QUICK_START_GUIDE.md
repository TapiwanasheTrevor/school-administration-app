# Automatic Billing System - Quick Start Guide

## Initial Setup (One-time)

### Step 1: Create Academic Terms
1. Navigate to **Dashboard > Terms**
2. Click **"Create Term"** tab
3. Fill in term details:
   - **Term Name**: "Term 1 2024"
   - **Term Number**: 1
   - **Academic Year**: "2024"
   - **Start Date**: Select start date
   - **End Date**: Select end date
4. Click **"Create Term"**
5. Repeat for all 3 terms

### Step 2: Configure Fee Types
1. Navigate to **Dashboard > Fee Types**
2. Click **"Create Fee Type"** tab
3. Fill in fee details:
   - **Fee Type Name**: "Day Student"
   - **Amount**: 50000
   - **Description**: "Day student fees"
   - **Billing Frequency**: Select "Termly" or "Monthly"
4. Click **"Add Fee Type"**
5. Repeat for other fee types (Boarding, etc.)

## Daily Operations

### Enrolling a New Student
1. Navigate to **Dashboard > Students > Enroll**
2. Fill in student information
3. Select **Class** and **Fee Type**
4. System automatically:
   - Sets billing frequency from fee type
   - Creates initial billing period
   - Sets up student account
5. Click **"Enroll Student"**
6. Payment dialog appears - record initial payment if made

### Generating Bills for a New Term/Month

#### For Term Billing:
1. Navigate to **Dashboard > Billing**
2. Click **"Term Billing"** tab
3. Select the term from dropdown (e.g., "Term 2 2024")
4. Preview shows how many students will be billed
5. Click **"Generate Term Bills"**
6. System automatically:
   - Finds all students with "Termly" billing
   - Calculates outstanding balances from previous periods
   - Creates new billing periods with carry-forward
   - Records billing job

#### For Monthly Billing:
1. Navigate to **Dashboard > Billing**
2. Click **"Monthly Billing"** tab
3. Select **Month** and **Year**
4. Preview shows how many students will be billed
5. Click **"Generate Monthly Bills"**
6. System automatically:
   - Finds all students with "Monthly" billing
   - Calculates outstanding balances
   - Creates new billing periods
   - Records billing job

### Recording a Payment
1. Navigate to **Dashboard > Students**
2. Click on a student to open details
3. Go to **"Payments"** tab
4. Enter payment amount
5. Select payment method (Cash, Bank Transfer, M-Pesa, Cheque)
6. Add reference (optional)
7. Click **"Record Payment"**
8. System automatically:
   - Applies payment to oldest unpaid period first (FIFO)
   - Updates billing period status
   - If payment exceeds period balance, applies remainder to next period
   - Updates student totals

### Viewing Student Billing History
1. Navigate to **Dashboard > Students**
2. Click on a student to open details
3. Go to **"Billing History"** tab
4. View all billing periods chronologically
5. Click expand icon to see:
   - Payment details for each period
   - Base amount vs. carried forward amounts
   - Total due, paid, and balance

### Checking Billing Job History
1. Navigate to **Dashboard > Billing**
2. Scroll to **"Billing History"** section
3. View all past billing executions:
   - Period billed
   - Date and time
   - Who executed it
   - Number of students processed
   - Number of students billed

## Understanding Billing Periods

### What is a Billing Period?
A billing period represents a specific time frame (term or month) for which a student is billed.

### Fields Explained:
- **Base Amount**: The fee amount for this period only
- **Previous Balance**: Outstanding amount carried forward from past periods
- **Total Due**: Base Amount + Previous Balance
- **Total Paid**: Sum of all payments made to this period
- **Balance**: Remaining amount (Total Due - Total Paid)

### Status Types:
- **Pending**: No payments made
- **Partial**: Some payment made, but not full amount
- **Paid**: Fully paid

## Payment Allocation (FIFO)

### How Payments are Applied:
1. Payment is applied to the OLDEST unpaid period first
2. If payment exceeds that period's balance, remainder goes to next oldest period
3. Process continues until payment is fully allocated
4. Each period tracks its own payments

### Example:
Student has 3 unpaid periods:
- Term 1 2024: Balance KES 20,000
- Term 2 2024: Balance KES 30,000
- Term 3 2024: Balance KES 30,000

Payment of KES 45,000 is made:
1. KES 20,000 → Term 1 (now PAID)
2. KES 25,000 → Term 2 (now PARTIAL, balance KES 5,000)
3. KES 0 → Term 3 (still PENDING)

## Common Scenarios

### Student Pays Full Amount
- Payment equals current balance
- Oldest period(s) marked as PAID
- Student overall balance becomes 0

### Student Pays Partial Amount
- Payment applied to oldest period
- Period status becomes PARTIAL
- Student overall balance reduced

### Student Pays More Than Due
- Payment applied across multiple periods
- Excess can create credit (negative balance)
- Credit automatically applied to future periods

### Mid-Term Enrollment
- Student enrolls after term has started
- System charges FULL term fee (no pro-rating)
- Initial billing period created immediately

### Student Changes Fee Type
- Update fee type in student details
- Previous billing periods remain unchanged
- New periods use new fee amount
- Outstanding balance from old periods still applies

## Reports and Monitoring

### Viewing Outstanding Balances
1. Navigate to **Dashboard > Finance Reports**
2. View students with outstanding balances
3. Filter by class, fee type, or period

### Tracking Payments Over Time
1. Navigate to **Dashboard > Finance Reports**
2. Select date range
3. View payment collections
4. Export reports

## Troubleshooting

### "Billing job already exists for this period"
- You've already generated bills for this term/month
- Check Billing History to verify
- If needed, contact support to regenerate

### Payment Not Showing in Billing History
- Refresh the page
- Check if payment was recorded successfully
- Verify payment appears in Payments tab

### Student Not Billed
Possible reasons:
- Student's billing frequency doesn't match (termly vs monthly)
- Student marked as inactive
- Student already has a billing period for this term

### Balance Doesn't Match
- Check ALL billing periods in billing history
- Verify all payments are recorded
- Sum total due across all periods
- Contact support if discrepancy persists

## Best Practices

1. **Create Terms Early**: Set up all 3 terms at the start of the year
2. **Bill Consistently**: Generate bills at the same time each period
3. **Record Payments Promptly**: Record payments as soon as received
4. **Review Before Billing**: Always check the preview count before generating bills
5. **Monitor Billing History**: Check billing job history regularly
6. **Backup Data**: Export student and payment data regularly
7. **Train Staff**: Ensure all staff understand FIFO payment allocation

## Migration from Old System

If you have existing students:

1. **Backup Everything**: Export all current data
2. **Run Migration Script**: Contact your developer
3. **Verify Data**: Check sample students' billing history
4. **Set Up Terms**: Create current and future terms
5. **Update Fee Types**: Add billing frequency
6. **Start Using**: Begin with next billing cycle

## Support

For assistance:
- Check this guide
- Review the implementation documentation
- Contact your system administrator
- Submit issues through the support portal
