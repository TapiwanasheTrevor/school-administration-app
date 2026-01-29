# Receipt & Printer System Implementation Guide

## Overview
Comprehensive receipt generation and printing system with dual printer support for receipts and A4 documents.

## Features Implemented

### 1. Automatic Receipt Generation
- ✅ Receipts auto-generated when payments are processed
- ✅ Unique receipt numbers (`RCP-{timestamp}-{random}`)
- ✅ Receipts saved to Firestore for record-keeping
- ✅ Print preview dialog with all information
- ✅ One-click printing to configured printer

### 2. School Information Display
- ✅ Dashboard shows complete school information
- ✅ School name, email, phone, address displayed prominently
- ✅ School info automatically included in receipts
- ✅ Editable in Settings page

### 3. Receipt Content
Each receipt includes:
- School name (header)
- School email, phone, address
- Receipt number
- Student name and entry number
- Student class
- Date and time of payment
- Previous balance
- Amount paid
- Payment method
- Payment reference (if any)
- New remaining balance
- Signature sections
- Footer with "Thank you" message

### 4. Dual Printer System
Two independent printer configurations:

#### Receipt Printer (Small Paper)
- For payment receipts
- Paper width: 58mm or 80mm
- Connection types:
  - USB Cable
  - Bluetooth
  - Network (IP Address)
- Optimized for thermal printers
- Fast, compact receipt format

#### A4 Printer (Standard Documents)
- For financial reports
- Standard A4 paper size
- Connection types:
  - USB Cable
  - Bluetooth
  - Network (IP Address)
- For monthly reports, summaries, etc.

### 5. Printer Settings Page
- Accessible via Settings menu
- Two tabs:
  - School Information
  - Printer Settings
- Enable/disable each printer
- Configure printer names
- Select connection type
- Set IP address for network printers
- Test print functionality

## File Structure

### New Files Created

1. **`/components/payment-receipt.tsx`**
   - Receipt display and print dialog
   - Thermal printer optimized formatting
   - Print function with popup window

2. **`/lib/services/receipt-service.ts`**
   - Receipt number generation
   - Save receipts to Firestore
   - Retrieve receipts by student/date
   - Receipt data model

3. **`/app/dashboard/settings/page.tsx`**
   - School information editor
   - Printer configuration UI
   - Test print functionality
   - Save settings to Firestore

### Modified Files

1. **`/components/student-payment-dialog.tsx`**
   - Integrated receipt generation
   - Fetches school information
   - Generates receipt after payment
   - Shows receipt dialog automatically
   - Saves receipt to Firestore

2. **`/app/dashboard/page.tsx`**
   - Enhanced school info display
   - Fetches and shows school details
   - Beautiful card with icons
   - Shows name, email, phone, address

## Data Structure

### Receipts Collection
**Path**: `schools/{schoolId}/receipts/{receiptId}`

```typescript
{
  id: string,
  receiptNumber: string,          // "RCP-1234567890-123"
  studentId: string,
  studentName: string,
  studentEntryNumber: string,
  studentClass: string,
  amount: number,
  previousBalance: number,
  newBalance: number,
  paymentMethod: string,          // "cash", "bank_transfer", etc.
  paymentReference?: string,
  date: Timestamp,
  schoolId: string,
  generatedBy: string,            // Admin email
  createdAt: Timestamp
}
```

### School Settings (Enhanced)
**Path**: `schools/{schoolId}`

```typescript
{
  name: string,
  email: string,
  phoneNumber: string,
  address: string,
  printerSettings: {
    receiptPrinter: {
      enabled: boolean,
      name: string,               // "Epson TM-T88"
      connectionType: 'usb' | 'bluetooth' | 'network',
      ipAddress?: string,         // For network printers
      paperWidth: '58mm' | '80mm'
    },
    a4Printer: {
      enabled: boolean,
      name: string,               // "HP LaserJet"
      connectionType: 'usb' | 'bluetooth' | 'network',
      ipAddress?: string
    }
  }
}
```

## User Workflow

### Payment & Receipt Flow

1. **Admin records payment**
   - Opens student payment dialog
   - Enters payment amount, method, reference
   - Clicks "Record Payment"

2. **System processes payment**
   - FIFO payment allocation
   - Updates billing periods
   - Updates student balances
   - Generates unique receipt number

3. **Receipt generation**
   - Fetches school information
   - Creates receipt with all details
   - Saves receipt to Firestore
   - Opens receipt preview dialog

4. **Receipt printing**
   - Admin reviews receipt
   - Clicks "Print Receipt"
   - Opens in popup window
   - Prints to configured receipt printer
   - Auto-formatted for thermal printer

5. **Receipt saved**
   - Receipt stored in database
   - Accessible via student history
   - Can be reprinted anytime

### Printer Setup Flow

1. **Navigate to Settings**
   - Click Settings in sidebar
   - Go to "Printer Settings" tab

2. **Configure Receipt Printer**
   - Enable receipt printer
   - Enter printer name
   - Select connection type
   - Enter IP address (if network)
   - Choose paper width
   - Click "Test Receipt Printer"
   - Save settings

3. **Configure A4 Printer**
   - Enable A4 printer
   - Enter printer name
   - Select connection type
   - Enter IP address (if network)
   - Click "Test A4 Printer"
   - Save settings

4. **Update School Info**
   - Go to "School Information" tab
   - Update name, email, phone, address
   - Click "Save Information"

## Receipt Format

### Thermal Printer Format (58mm/80mm)
```
================================
        SCHOOL NAME
    123 Main Street
    Tel: +1234567890
    Email: school@email.com
================================

     FEE PAYMENT RECEIPT

Receipt No: RCP-1234567890-123

Student Name: John Doe
Entry Number: ENT-001
Class: Grade 5

Date: January 29, 2026
Time: 10:30 AM

--------------------------------
Previous Balance:  KES 50,000.00
Amount Paid:       KES 20,000.00
Payment Method:    M-Pesa
Reference:         TXN123456
--------------------------------

╔════════════════════════════╗
║ AMOUNT PAID: KES 20,000.00 ║
╚════════════════════════════╝

Remaining Balance: KES 30,000.00

________________________________


Received By        Parent/Guardian


================================
Thank you for your payment
Keep this receipt for your records

Printed on: Jan 29, 2026 10:30 AM
================================
```

## Printing Implementation

### Browser Print API
The system uses `window.print()` with custom styling:

```typescript
const printWindow = window.open('', '_blank');
printWindow.document.write(`
  <html>
    <head>
      <title>Payment Receipt</title>
      <style>
        @media print {
          @page {
            size: 80mm auto;
            margin: 5mm;
          }
        }
        /* Custom styling for receipt */
      </style>
    </head>
    <body>
      ${receiptHTML}
      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
  </html>
`);
```

### Printer Connection Types

1. **USB Cable**
   - Direct connection to computer
   - Most reliable
   - Uses system default printer
   - Configure printer name in settings

2. **Bluetooth**
   - Wireless connection
   - Requires pairing first
   - Good for mobile printers
   - May have range limitations

3. **Network (IP Address)**
   - Connect via network
   - Requires IP address
   - Good for shared printers
   - Can print from multiple computers

## Recommended Printers

### Receipt Printers (Thermal)
- **Epson TM-T88 Series**
  - Industry standard
  - Fast printing
  - USB/Ethernet options
  - 80mm paper width

- **Star TSP100 Series**
  - Affordable option
  - USB/Bluetooth/Ethernet
  - 80mm paper width
  - Auto-cutter

- **MUNBYN IMP001**
  - Budget-friendly
  - 80mm thermal
  - USB/Bluetooth
  - Compact design

### A4 Printers
- **HP LaserJet Series**
  - Fast printing
  - Low cost per page
  - Network capable
  - Reliable

- **Canon PIXMA Series**
  - Good for color reports
  - Wireless printing
  - Affordable
  - Multi-function options

## Testing

### Test Receipt Generation

1. Enroll a test student
2. Record a payment
3. Verify receipt dialog appears
4. Check all information is correct
5. Test print functionality
6. Verify receipt saved to Firestore

### Test Receipt Retrieval

```typescript
// Get all receipts
const receipts = await receiptService.getSchoolReceipts(schoolId);

// Get student receipts
const studentReceipts = await receiptService.getStudentReceipts(
  schoolId,
  studentId
);

// Get receipts by date range
const receipts = await receiptService.getReceiptsByDateRange(
  schoolId,
  startDate,
  endDate
);
```

### Test Printer Settings

1. Navigate to Settings > Printer Settings
2. Enable receipt printer
3. Configure settings
4. Click "Test Receipt Printer"
5. Verify print dialog opens
6. Check print preview
7. Print to actual printer (if available)

## Troubleshooting

### Receipt Not Printing

**Problem**: Receipt dialog shows but print doesn't work

**Solutions**:
- Check printer is connected and powered on
- Verify printer is set as default in system
- Ensure printer drivers are installed
- Try different connection type
- Check paper is loaded correctly
- Verify IP address (for network printers)

### Incorrect Receipt Format

**Problem**: Receipt prints but formatting is wrong

**Solutions**:
- Check paper width setting (58mm vs 80mm)
- Verify printer supports the format
- Update printer firmware
- Adjust CSS in receipt component
- Check printer settings in system

### School Information Not Showing

**Problem**: School details missing from dashboard/receipts

**Solutions**:
- Go to Settings > School Information
- Fill in all details
- Click "Save Information"
- Refresh the dashboard
- Check Firestore rules allow reading school data

### Printer Not Detected

**Problem**: System can't find the printer

**Solutions**:
- **USB**: Check cable connection, try different USB port
- **Bluetooth**: Pair printer in system settings first
- **Network**: Verify IP address, check network connection
- Restart printer and computer
- Check printer is powered on
- Install/update printer drivers

## Future Enhancements

Potential improvements:
- [ ] Email receipts to parents
- [ ] SMS receipt notifications
- [ ] QR code on receipts for verification
- [ ] Bulk receipt printing
- [ ] Custom receipt templates
- [ ] Receipt logo upload
- [ ] Multi-language receipt support
- [ ] Barcode support
- [ ] Receipt analytics dashboard
- [ ] ESC/POS commands for direct printer control

## Security Considerations

### Receipt Access
- Only authenticated users can generate receipts
- Receipts scoped to school ID
- Admin email logged for audit trail
- Receipt numbers are unique and traceable

### Firestore Rules for Receipts
```javascript
match /schools/{schoolId}/receipts/{receiptId} {
  allow read: if hasSchoolAccess(schoolId);
  allow write: if hasSchoolAccess(schoolId);
}
```

## Support

### Common Questions

**Q: Can I reprint old receipts?**
A: Yes, receipts are saved to Firestore and can be reprinted anytime from the student's billing history.

**Q: Do I need both printers?**
A: No, you can enable only the printers you have. Receipt printer is recommended for quick payment receipts.

**Q: Can I use a regular printer for receipts?**
A: Yes, the system will work with any printer, but thermal receipt printers provide the best experience.

**Q: How do I change school information?**
A: Go to Settings > School Information, update the details, and click Save.

**Q: Can parents get copies of receipts?**
A: Yes, print multiple copies or implement the email receipt feature (future enhancement).

## Summary

The receipt system provides:
- Automatic receipt generation on every payment
- Complete payment and balance tracking
- Professional thermal printer support
- Dual printer configuration
- School branding on receipts
- Permanent receipt storage
- Easy reprinting capability
- Comprehensive audit trail

This ensures transparency, professionalism, and complete payment documentation for both the school and parents.
