'use client';

import React, { useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, Download, X } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';

interface SchoolInfo {
  name: string;
  email: string;
  phoneNumber: string;
  address: string;
}

interface StudentInfo {
  firstName: string;
  lastName: string;
  fullName: string;
  entryNumber: string;
  class: string;
}

interface PaymentInfo {
  amount: number;
  date: Timestamp | Date;
  method: string;
  reference?: string;
  previousBalance: number;
  newBalance: number;
  receiptNumber: string;
}

interface PaymentReceiptProps {
  isOpen: boolean;
  onClose: () => void;
  schoolInfo: SchoolInfo;
  studentInfo: StudentInfo;
  paymentInfo: PaymentInfo;
}

export function PaymentReceipt({
  isOpen,
  onClose,
  schoolInfo,
  studentInfo,
  paymentInfo,
}: PaymentReceiptProps) {
  const receiptRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    if (receiptRef.current) {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Payment Receipt - ${paymentInfo.receiptNumber}</title>
              <style>
                @media print {
                  @page {
                    size: 80mm auto;
                    margin: 5mm;
                  }
                  body {
                    margin: 0;
                    padding: 0;
                  }
                }
                body {
                  font-family: 'Courier New', monospace;
                  font-size: 12px;
                  line-height: 1.4;
                  max-width: 80mm;
                  margin: 0 auto;
                  padding: 10px;
                }
                .receipt-header {
                  text-align: center;
                  margin-bottom: 15px;
                  border-bottom: 2px dashed #000;
                  padding-bottom: 10px;
                }
                .school-name {
                  font-size: 16px;
                  font-weight: bold;
                  margin-bottom: 5px;
                }
                .school-info {
                  font-size: 10px;
                  line-height: 1.3;
                }
                .receipt-title {
                  font-size: 14px;
                  font-weight: bold;
                  text-align: center;
                  margin: 15px 0;
                  text-decoration: underline;
                }
                .receipt-number {
                  text-align: center;
                  font-size: 11px;
                  margin-bottom: 15px;
                }
                .info-row {
                  display: flex;
                  justify-content: space-between;
                  margin: 5px 0;
                  font-size: 11px;
                }
                .info-label {
                  font-weight: bold;
                }
                .divider {
                  border-bottom: 1px dashed #000;
                  margin: 10px 0;
                }
                .amount-section {
                  margin: 15px 0;
                }
                .total-paid {
                  font-size: 14px;
                  font-weight: bold;
                  text-align: center;
                  margin: 15px 0;
                  padding: 10px;
                  border: 2px solid #000;
                }
                .footer {
                  text-align: center;
                  margin-top: 20px;
                  padding-top: 10px;
                  border-top: 2px dashed #000;
                  font-size: 10px;
                }
                .signature-section {
                  margin-top: 30px;
                  display: flex;
                  justify-content: space-between;
                }
                .signature-line {
                  border-top: 1px solid #000;
                  width: 45%;
                  text-align: center;
                  padding-top: 5px;
                  font-size: 10px;
                }
              </style>
            </head>
            <body>
              ${receiptRef.current.innerHTML}
              <script>
                window.onload = function() {
                  window.print();
                  // window.close();
                };
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
      }
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
    }).format(amount);
  };

  const formatDate = (date: Timestamp | Date) => {
    const d = date instanceof Timestamp ? date.toDate() : date;
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (date: Timestamp | Date) => {
    const d = date instanceof Timestamp ? date.toDate() : date;
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Payment Receipt</span>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Receipt Preview */}
          <div
            ref={receiptRef}
            className="border rounded-lg p-6 bg-white text-black"
            style={{ fontFamily: 'Courier New, monospace' }}
          >
            {/* Header */}
            <div className="receipt-header">
              <div className="school-name">{schoolInfo.name.toUpperCase()}</div>
              <div className="school-info">
                {schoolInfo.address && <div>{schoolInfo.address}</div>}
                {schoolInfo.phoneNumber && <div>Tel: {schoolInfo.phoneNumber}</div>}
                {schoolInfo.email && <div>Email: {schoolInfo.email}</div>}
              </div>
            </div>

            {/* Receipt Title */}
            <div className="receipt-title">FEE PAYMENT RECEIPT</div>
            <div className="receipt-number">Receipt No: {paymentInfo.receiptNumber}</div>

            {/* Student Information */}
            <div className="info-row">
              <span className="info-label">Student Name:</span>
              <span>{studentInfo.fullName}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Entry Number:</span>
              <span>{studentInfo.entryNumber}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Class:</span>
              <span>{studentInfo.class}</span>
            </div>

            <div className="divider"></div>

            {/* Payment Date and Time */}
            <div className="info-row">
              <span className="info-label">Date:</span>
              <span>{formatDate(paymentInfo.date)}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Time:</span>
              <span>{formatTime(paymentInfo.date)}</span>
            </div>

            <div className="divider"></div>

            {/* Payment Details */}
            <div className="amount-section">
              <div className="info-row">
                <span className="info-label">Previous Balance:</span>
                <span>{formatCurrency(paymentInfo.previousBalance)}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Amount Paid:</span>
                <span>{formatCurrency(paymentInfo.amount)}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Payment Method:</span>
                <span>{paymentInfo.method}</span>
              </div>
              {paymentInfo.reference && (
                <div className="info-row">
                  <span className="info-label">Reference:</span>
                  <span>{paymentInfo.reference}</span>
                </div>
              )}
            </div>

            <div className="divider"></div>

            {/* Total Paid */}
            <div className="total-paid">
              AMOUNT PAID: {formatCurrency(paymentInfo.amount)}
            </div>

            {/* Remaining Balance */}
            <div className="info-row" style={{ fontSize: '13px', fontWeight: 'bold' }}>
              <span className="info-label">Remaining Balance:</span>
              <span>{formatCurrency(paymentInfo.newBalance)}</span>
            </div>

            {/* Signature Section */}
            <div className="signature-section">
              <div className="signature-line">
                Received By
              </div>
              <div className="signature-line">
                Parent/Guardian
              </div>
            </div>

            {/* Footer */}
            <div className="footer">
              <div>Thank you for your payment</div>
              <div>Keep this receipt for your records</div>
              <div style={{ marginTop: '10px' }}>
                Printed on: {new Date().toLocaleString()}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button onClick={handlePrint} className="flex-1 gap-2">
              <Printer className="h-4 w-4" />
              Print Receipt
            </Button>
            <Button variant="outline" onClick={onClose} className="flex-1">
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
