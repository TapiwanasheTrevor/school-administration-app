# School Billing System - Developer Guide

## Overview
The school billing system allows developers (super-admins) to bill school accounts for using the platform and track payment status. This is separate from student billing - this is for billing the schools themselves.

## Features Implemented

### 1. Bill Creation
- ✅ Create billing invoices for individual schools
- ✅ Specify billing period (monthly, quarterly, annual, etc.)
- ✅ Set custom amounts
- ✅ Define due dates
- ✅ Add optional notes

### 2. Payment Tracking
- ✅ Mark bills as paid
- ✅ Record payment amounts
- ✅ Track payment dates
- ✅ Automatic overdue detection

### 3. Billing Dashboard
- ✅ View all billing records
- ✅ Filter by school
- ✅ See payment status at a glance
- ✅ Quick statistics overview

### 4. Billing Analytics
- ✅ Total revenue from paid bills
- ✅ Outstanding amounts
- ✅ Payment rate percentage
- ✅ Bill status distribution

## Data Structure

### School Bills Collection
**Path**: `schoolBills/{billId}`

```typescript
interface SchoolBill {
  id: string;
  schoolId: string;              // Reference to school
  amount: number;                // Billing amount in USD
  billingPeriod: string;         // "January 2024", "Q1 2024", etc.
  dueDate: Timestamp;            // When payment is due
  status: 'pending' | 'paid' | 'overdue';
  paidAt?: Timestamp;            // When payment was received
  paidAmount?: number;           // Amount actually paid
  notes?: string;                // Additional notes
  createdAt: Timestamp;          // Bill creation date
}
```

### Status Logic
- **Pending**: Bill created, not yet due or paid
- **Overdue**: Past due date and not paid
- **Paid**: Payment received and recorded

## User Workflow

### Creating a Bill

1. **Navigate to Developer Dashboard**
   - Only super-admin users can access this
   - Click "Developer" in sidebar

2. **Go to School Billing Tab**
   - Click "School Billing" tab
   - Shows all existing bills and statistics

3. **Create New Bill**
   - Click "Create New Bill" button
   - Fill in the form:
     - Select school (only active schools shown)
     - Enter billing period (e.g., "January 2024")
     - Enter amount in USD
     - Set due date
     - Add optional notes
   - Click "Create Bill"

4. **Bill Created**
   - Bill appears in the billing table
   - Status is initially "Pending"
   - If due date passes without payment, status becomes "Overdue"

### Recording Payment

1. **Locate Unpaid Bill**
   - In School Billing tab
   - Find bill with "Pending" or "Overdue" status

2. **Mark as Paid**
   - Click "Mark as Paid" button
   - Review bill details
   - Enter payment amount received
   - Click "Confirm Payment"

3. **Payment Recorded**
   - Bill status changes to "Paid"
   - Payment date and amount are recorded
   - Statistics update automatically

## Billing Dashboard Features

### Statistics Cards
The dashboard shows 4 key metrics:

1. **Total Bills**: Count of all billing records
2. **Paid Bills**: Count of bills marked as paid (green)
3. **Pending Bills**: Count of bills awaiting payment (orange)
4. **Overdue Bills**: Count of past-due unpaid bills (red)

### Billing Table Columns
- **School Name**: Which school the bill is for
- **Billing Period**: Time period being billed
- **Amount**: Bill amount in USD
- **Due Date**: Payment deadline
- **Status**: Current payment status (color-coded badge)
- **Paid At**: Payment date and amount (if paid)
- **Actions**: "Mark as Paid" button for unpaid bills

### Analytics Section
In the System Analytics tab, you'll see:
- **Total Revenue (Paid)**: Sum of all paid bills
- **Outstanding Amount**: Sum of unpaid bills
- **Payment Rate**: Percentage of bills that are paid

## Billing Periods

You can use any billing period format:
- **Monthly**: "January 2024", "February 2024"
- **Quarterly**: "Q1 2024", "Q2 2024"
- **Annual**: "Annual 2024", "2024"
- **Custom**: "Spring Term 2024", "First Half 2024"

## Best Practices

### Billing Frequency
- Set consistent billing periods for all schools
- Send bills at the beginning of each period
- Set due dates 15-30 days from bill creation

### Record Keeping
- Always add notes for special circumstances
- Record exact payment amount (may differ from bill amount)
- Mark as paid as soon as payment is received

### Overdue Management
- Check overdue bills regularly
- Contact schools with overdue payments
- Consider grace periods before service suspension

## Common Scenarios

### Scenario 1: Monthly Subscription
```
School: Springfield High
Billing Period: "January 2024"
Amount: $99.00
Due Date: January 31, 2024
```

### Scenario 2: Annual Plan
```
School: Riverside Academy
Billing Period: "Annual 2024"
Amount: $999.00
Due Date: January 15, 2024
Notes: "Annual plan - 12 months prepaid"
```

### Scenario 3: Custom Arrangement
```
School: Oak Valley School
Billing Period: "Q1 2024"
Amount: $250.00
Due Date: March 31, 2024
Notes: "Quarterly plan - covers Jan-Mar"
```

### Scenario 4: Partial Payment
```
Original Amount: $500.00
Payment Received: $300.00
Action: Mark as paid with $300.00 recorded
Notes: Can create new bill for remaining $200.00
```

## Firestore Security Rules

Add to `firestore.rules`:

```javascript
// School billing (super-admin only)
match /schoolBills/{billId} {
  allow read: if request.auth != null &&
                 get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'super-admin';
  allow write: if request.auth != null &&
                  get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'super-admin';
}
```

## Reporting

### Monthly Revenue Report
To calculate monthly revenue:
1. Filter bills by "Paid" status
2. Filter by payment date (paidAt) within month
3. Sum paidAmount values

### Outstanding Balances Report
To see what's owed:
1. Filter bills by "Pending" or "Overdue" status
2. Sum amount values
3. Group by school if needed

### Payment Rate Analysis
To track payment performance:
```
Payment Rate = (Paid Bills / Total Bills) × 100
```

## Integration with School Management

### School Deactivation
When a school has overdue bills:
1. View billing status in School Billing tab
2. Identify schools with overdue payments
3. Can deactivate school in Schools tab if needed
4. Deactivated schools cannot access the system

### School Activation
To reactivate after payment:
1. Mark overdue bills as paid in Billing tab
2. Activate school in Schools tab
3. School can resume operations

## Notifications (Future Enhancement)

Potential improvements:
- [ ] Email notifications for new bills
- [ ] Automatic reminders before due date
- [ ] Overdue payment alerts
- [ ] Payment confirmation emails
- [ ] Monthly billing summaries
- [ ] Invoice PDF generation
- [ ] Automatic recurring billing

## Troubleshooting

### Bill Not Showing
**Problem**: Created bill doesn't appear

**Solutions**:
- Refresh the page
- Check if school is active
- Verify you're on School Billing tab
- Check browser console for errors

### Can't Mark as Paid
**Problem**: "Mark as Paid" button not working

**Solutions**:
- Ensure you have super-admin role
- Check network connection
- Verify payment amount is valid number
- Try refreshing and retry

### Wrong Status
**Problem**: Bill shows wrong status

**Solutions**:
- Status is auto-calculated based on due date
- "Overdue" = past due date + not paid
- Refresh page to recalculate status
- Check system date/time is correct

### Analytics Not Updating
**Problem**: Statistics don't reflect recent changes

**Solutions**:
- Refresh the page
- Statistics calculate from all bills
- Check if bills were actually saved
- Verify filters aren't hiding bills

## FAQs

**Q: Can schools see their bills?**
A: Currently no - bills are only visible in developer dashboard. Future enhancement could add school portal.

**Q: Can I edit a bill after creation?**
A: Currently no - create a new bill if needed. Future enhancement could add edit functionality.

**Q: Can I delete bills?**
A: Currently no - all bills are kept for record keeping. Can mark as paid to resolve.

**Q: What happens if a school pays late?**
A: Bill shows as "Overdue" until marked as paid. Record the actual payment date when marking paid.

**Q: Can I bill multiple schools at once?**
A: Currently no - create bills one at a time. Future enhancement could add bulk billing.

**Q: How do I track partial payments?**
A: Record the partial amount when marking as paid, then create a new bill for the remainder.

## Summary

The school billing system provides:
- Complete billing invoice management
- Payment tracking and status monitoring
- Financial analytics and reporting
- Overdue payment detection
- Integration with school account management

This ensures proper monetization of the platform and clear financial records for all school accounts.
