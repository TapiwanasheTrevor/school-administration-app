'use client';

import React, { useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, updateDoc, arrayUnion, Timestamp } from 'firebase/firestore';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, DollarSign, CheckCircle2, AlertCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { paymentService } from '@/lib/services/payment-service';
import { useAuth } from '@/lib/auth-context';
import { receiptService } from '@/lib/services/receipt-service';
import { PaymentReceipt } from './payment-receipt';
import { getDoc } from 'firebase/firestore';

interface StudentPaymentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  student: {
    id: string;
    fullName: string;
    entryNumber: string;
    class: string;
    feeType: string;
    billingPeriod: string;
    amountDue: number;
    totalPaid: number;
    balance: number;
  };
  schoolId: string;
  onPaymentSuccess?: () => void;
}

export function StudentPaymentDialog({
  isOpen,
  onClose,
  student,
  schoolId,
  onPaymentSuccess,
}: StudentPaymentDialogProps) {
  const { user, userData } = useAuth();
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentReference, setPaymentReference] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<any>(null);
  const [schoolInfo, setSchoolInfo] = useState<any>(null);

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const amount = parseFloat(paymentAmount);

    // Validation
    if (!amount || amount <= 0) {
      setError('Please enter a valid payment amount');
      return;
    }

    if (!user?.email) {
      setError('User information not found');
      return;
    }

    setLoading(true);

    try {
      const previousBalance = student.balance;

      // Use the new payment service with FIFO logic
      await paymentService.recordPayment(
        schoolId,
        student.id,
        amount,
        paymentMethod,
        paymentReference,
        user.email
      );

      // Update local state
      const newBalance = previousBalance - amount;
      student.totalPaid += amount;
      student.balance = newBalance;

      // Fetch school information if not already loaded
      let school = schoolInfo;
      if (!school) {
        const schoolDoc = await getDoc(doc(db, 'schools', schoolId));
        school = schoolDoc.data();
        setSchoolInfo(school);
      }

      // Generate receipt
      const receiptNumber = receiptService.generateReceiptNumber();

      // Save receipt to Firestore
      await receiptService.saveReceipt(schoolId, {
        receiptNumber,
        studentId: student.id,
        studentName: student.fullName,
        studentEntryNumber: student.entryNumber,
        studentClass: student.class,
        amount,
        previousBalance,
        newBalance,
        paymentMethod,
        paymentReference,
        date: Timestamp.now(),
        schoolId,
        generatedBy: user.email,
      });

      // Prepare receipt data
      setReceiptData({
        schoolInfo: {
          name: school?.name || 'School Name',
          email: school?.email || '',
          phoneNumber: school?.phoneNumber || '',
          address: school?.address || '',
        },
        studentInfo: {
          firstName: student.fullName.split(' ')[0],
          lastName: student.fullName.split(' ').slice(1).join(' '),
          fullName: student.fullName,
          entryNumber: student.entryNumber,
          class: student.class,
        },
        paymentInfo: {
          amount,
          date: Timestamp.now(),
          method: paymentMethod,
          reference: paymentReference,
          previousBalance,
          newBalance,
          receiptNumber,
        },
      });

      setSuccess(true);
      setPaymentAmount('');
      setPaymentReference('');

      // Show receipt after a short delay
      setTimeout(() => {
        setShowReceipt(true);
      }, 500);

      if (onPaymentSuccess) {
        onPaymentSuccess();
      }
    } catch (err: any) {
      console.error('Payment error:', err);
      setError(err.message || 'Failed to process payment');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPayment = (percentage: number) => {
    const amount = (student.balance * percentage) / 100;
    setPaymentAmount(amount.toFixed(2));
  };

  return (
    <>
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Record Payment
          </DialogTitle>
          <DialogDescription>
            Record payment for {student.fullName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Student Info */}
          <Card className="p-4 bg-muted/50">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Entry Number:</span>
                <span className="font-semibold">{student.entryNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Class:</span>
                <span className="font-semibold">{student.class}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Fee Type:</span>
                <span className="font-semibold">{student.feeType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Billing Period:</span>
                <span className="font-semibold capitalize">{student.billingPeriod}</span>
              </div>
              <div className="border-t border-border pt-2 mt-2">
                <div className="flex justify-between text-base">
                  <span className="text-muted-foreground">Amount Due:</span>
                  <span className="font-bold text-primary">
                    ${student.amountDue.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm mt-1">
                  <span className="text-muted-foreground">Total Paid:</span>
                  <span className="font-semibold text-green-600">
                    ${student.totalPaid.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-base mt-1">
                  <span className="text-muted-foreground">Balance:</span>
                  <span className="font-bold text-orange-600">
                    ${student.balance.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Success Alert */}
          {success && (
            <Alert className="bg-green-50 border-green-200 text-green-800">
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                Payment of ${parseFloat(paymentAmount).toFixed(2)} recorded successfully!
                {student.balance === 0 && ' Account is now fully paid.'}
              </AlertDescription>
            </Alert>
          )}

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Payment Form */}
          {student.balance > 0 && (
            <form onSubmit={handlePayment} className="space-y-4">
              <div>
                <Label htmlFor="paymentAmount">Payment Amount</Label>
                <Input
                  id="paymentAmount"
                  type="number"
                  placeholder="0.00"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  disabled={loading}
                  step="0.01"
                  min="0.01"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="paymentMethod">Payment Method</Label>
                <select
                  id="paymentMethod"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={loading}
                  className="mt-2 w-full px-3 py-2 border border-input rounded-md"
                >
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="mpesa">M-Pesa</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>

              <div>
                <Label htmlFor="paymentReference">Reference (Optional)</Label>
                <Input
                  id="paymentReference"
                  type="text"
                  placeholder="Transaction ID, cheque number, etc."
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  disabled={loading}
                  className="mt-2"
                />
              </div>

              {/* Quick Payment Buttons */}
              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">
                  Quick Select
                </Label>
                <div className="grid grid-cols-4 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickPayment(25)}
                    disabled={loading}
                  >
                    25%
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickPayment(50)}
                    disabled={loading}
                  >
                    50%
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickPayment(75)}
                    disabled={loading}
                  >
                    75%
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPaymentAmount(student.balance.toFixed(2))}
                    disabled={loading}
                  >
                    Full
                  </Button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <Button
                  type="submit"
                  disabled={loading || !paymentAmount}
                  className="flex-1"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Record Payment'
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  disabled={loading}
                >
                  {student.balance === 0 ? 'Close' : 'Later'}
                </Button>
              </div>
            </form>
          )}

          {student.balance === 0 && !success && (
            <div className="text-center py-4">
              <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-2" />
              <p className="text-lg font-semibold text-green-600">Fully Paid!</p>
              <p className="text-sm text-muted-foreground">
                This student has paid all fees for this {student.billingPeriod}.
              </p>
              <Button onClick={onClose} className="mt-4">
                Close
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>

    {/* Receipt Dialog */}
    {receiptData && (
      <PaymentReceipt
        isOpen={showReceipt}
        onClose={() => {
          setShowReceipt(false);
          if (student.balance <= 0) {
            onClose();
          }
        }}
        schoolInfo={receiptData.schoolInfo}
        studentInfo={receiptData.studentInfo}
        paymentInfo={receiptData.paymentInfo}
      />
    )}
    </>
  );
}
