'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import {
  doc,
  updateDoc,
  getDoc,
  Timestamp,
  collection,
  getDocs,
} from 'firebase/firestore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Loader2, CheckCircle, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Student } from './student-list';
import { BillingHistory } from './billing-history';

interface StudentDetailModalProps {
  student: Student;
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess?: () => void;
}

interface FeeType {
  id: string;
  name: string;
  amount: number;
}

export function StudentDetailModal({
  student,
  isOpen,
  onClose,
  onPaymentSuccess,
}: StudentDetailModalProps) {
  const { userData } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingFees, setLoadingFees] = useState(true);
  const [currentStudent, setCurrentStudent] = useState(student);
  const [feeType, setFeeType] = useState(student.feeType || '');
  const [feeTypes, setFeeTypes] = useState<FeeType[]>([]);
  const [amountPaid, setAmountPaid] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Fetch fee types from Firestore
  useEffect(() => {
    const fetchFeeTypes = async () => {
      if (!userData?.schoolId) return;

      setLoadingFees(true);
      try {
        const feesRef = collection(db, 'schools', userData.schoolId, 'fees');
        const snapshot = await getDocs(feesRef);

        const feesList = snapshot.docs.map(doc => ({
          id: doc.id,
          name: doc.data().name,
          amount: doc.data().amount,
        } as FeeType));

        setFeeTypes(feesList);
      } catch (err) {
        console.error('Error fetching fee types:', err);
      } finally {
        setLoadingFees(false);
      }
    };

    if (isOpen) {
      fetchFeeTypes();
    }
  }, [userData?.schoolId, isOpen]);

  useEffect(() => {
    setCurrentStudent(student);
    setFeeType(student.feeType || '');
    setAmountPaid('');
    setError(null);
    setSuccess(false);
  }, [student, isOpen]);

  const handleSaveFeeType = async () => {
    if (!feeType || !userData?.schoolId) {
      setError('Please select a fee type');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const studentRef = doc(
        db,
        'schools',
        userData.schoolId,
        'students',
        student.id
      );

      // Find the selected fee type from the loaded fee types
      const selectedFeeType = feeTypes.find(f => f.name === feeType);

      if (!selectedFeeType) {
        setError('Selected fee type not found');
        setSaving(false);
        return;
      }

      const amountDue = selectedFeeType.amount;
      const totalPaid = currentStudent.totalPaid || 0;
      const newBalance = amountDue - totalPaid;

      await updateDoc(studentRef, {
        feeType: selectedFeeType.name,
        feeAmount: amountDue,
        amountDue: amountDue,
        balance: newBalance,
      });

      setSuccess(true);
      setCurrentStudent((prev) => ({
        ...prev,
        feeType: selectedFeeType.name,
        amountDue: amountDue,
        balance: newBalance,
      }));

      setTimeout(() => setSuccess(false), 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to save fee type');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async () => {
    if (!amountPaid || parseFloat(amountPaid) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    if (!userData?.schoolId) {
      setError('School ID not found');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const paid = parseFloat(amountPaid);
      const studentRef = doc(
        db,
        'schools',
        userData.schoolId,
        'students',
        student.id
      );

      const newTotalPaid = (currentStudent.totalPaid || 0) + paid;
      // Balance can be negative (advance payment)
      const newBalance = (currentStudent.amountDue || 0) - newTotalPaid;

      // Record payment
      const payments = currentStudent.payments || [];
      payments.push({
        amount: paid,
        date: new Date().toISOString(),
        timestamp: Timestamp.now(),
        recordedBy: userData.displayName || userData.email,
        billingPeriod: currentStudent.billingPeriod || 'N/A',
      });

      await updateDoc(studentRef, {
        totalPaid: newTotalPaid,
        balance: newBalance, // Can be negative for advance payments
        payments,
        lastPaymentDate: new Date().toISOString(),
      });

      setPaymentSuccess(true);
      setAmountPaid('');

      setCurrentStudent((prev) => ({
        ...prev,
        totalPaid: newTotalPaid,
        balance: newBalance,
      }));

      setTimeout(() => {
        setPaymentSuccess(false);
        if (onPaymentSuccess) {
          onPaymentSuccess();
        }
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to record payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-4 border-b border-border">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl">
                {currentStudent.fullName}
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Entry #: {currentStudent.entryNumber}
              </p>
            </div>
            <button onClick={onClose} className="p-1">
              <X className="h-5 w-5" />
            </button>
          </div>
        </DialogHeader>

        <Tabs defaultValue="info" className="space-y-4">
          <TabsList>
            <TabsTrigger value="info">Information</TabsTrigger>
            <TabsTrigger value="fees">Fees</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="billing">Billing History</TabsTrigger>
          </TabsList>

          {/* Information Tab */}
          <TabsContent value="info">
            <Card className="p-6 space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-4">
                  Student Details
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      First Name
                    </Label>
                    <p className="font-semibold text-foreground">
                      {currentStudent.firstName}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Last Name
                    </Label>
                    <p className="font-semibold text-foreground">
                      {currentStudent.lastName}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Class
                    </Label>
                    <p className="font-semibold text-foreground">
                      {currentStudent.class}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Entry Number
                    </Label>
                    <p className="font-semibold text-foreground">
                      {currentStudent.entryNumber}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-border pt-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">
                  Parent/Guardian Contact
                </h3>
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Phone Number
                    </Label>
                    <a
                      href={`tel:${currentStudent.parentCellphone}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {currentStudent.parentCellphone}
                    </a>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* Fees Tab */}
          <TabsContent value="fees">
            <Card className="p-6 space-y-6">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert className="bg-green-50 border-green-200 text-green-800">
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>Fee type assigned successfully!</AlertDescription>
                </Alert>
              )}

              <div>
                <h3 className="text-lg font-semibold text-foreground mb-4">
                  Assign Fee Type
                </h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="feeType" className="text-sm font-medium">
                      Fee Type *
                    </Label>
                    <Select value={feeType} onValueChange={setFeeType} disabled={loadingFees}>
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder={loadingFees ? "Loading..." : "Select fee type"} />
                      </SelectTrigger>
                      <SelectContent>
                        {feeTypes.length === 0 ? (
                          <div className="p-2 text-sm text-muted-foreground">
                            No fee types found
                          </div>
                        ) : (
                          feeTypes.map((type) => (
                            <SelectItem key={type.id} value={type.name}>
                              {type.name} - ${type.amount.toFixed(2)}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    onClick={handleSaveFeeType}
                    disabled={saving || !feeType}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Assign Fee Type'
                    )}
                  </Button>
                </div>
              </div>

              <div className="border-t border-border pt-6">
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <p className="text-xs text-blue-700 mb-1 font-medium">
                      Amount Due (Bill)
                    </p>
                    <p className="text-2xl font-bold text-blue-900">
                      {new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: 'USD',
                      }).format(currentStudent.amountDue || 0)}
                    </p>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <p className="text-xs text-green-700 mb-1 font-medium">
                      Total Paid
                    </p>
                    <p className="text-2xl font-bold text-green-900">
                      {new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: 'USD',
                      }).format(currentStudent.totalPaid || 0)}
                    </p>
                  </div>
                  <div className={cn(
                    'p-4 rounded-lg border',
                    currentStudent.balance > 0
                      ? 'bg-red-50 border-red-200'
                      : currentStudent.balance < 0
                      ? 'bg-green-50 border-green-200'
                      : 'bg-gray-50 border-gray-200'
                  )}>
                    <p className={cn(
                      'text-xs mb-1 font-medium',
                      currentStudent.balance > 0
                        ? 'text-red-700'
                        : currentStudent.balance < 0
                        ? 'text-green-700'
                        : 'text-gray-700'
                    )}>
                      {currentStudent.balance > 0
                        ? 'Outstanding Balance'
                        : currentStudent.balance < 0
                        ? 'Paid in Advance'
                        : 'Fully Paid'}
                    </p>
                    <p className={cn(
                      'text-2xl font-bold',
                      currentStudent.balance > 0
                        ? 'text-red-900'
                        : currentStudent.balance < 0
                        ? 'text-green-900'
                        : 'text-gray-900'
                    )}>
                      {new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: 'USD',
                      }).format(Math.abs(currentStudent.balance || 0))}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments">
            <Card className="p-6 space-y-6">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {paymentSuccess && (
                <Alert className="bg-green-50 border-green-200 text-green-800">
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>Payment recorded successfully!</AlertDescription>
                </Alert>
              )}

              <div>
                <h3 className="text-lg font-semibold text-foreground mb-4">
                  Record Payment
                </h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                      <p className="text-xs text-blue-600 mb-1 font-medium">Bill Amount</p>
                      <p className="text-xl font-bold text-blue-900">
                        {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: 'USD',
                        }).format(currentStudent.amountDue || 0)}
                      </p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                      <p className="text-xs text-green-600 mb-1 font-medium">Total Paid</p>
                      <p className="text-xl font-bold text-green-900">
                        {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: 'USD',
                        }).format(currentStudent.totalPaid || 0)}
                      </p>
                    </div>
                    <div
                      className={cn(
                        'p-4 rounded-lg border',
                        currentStudent.balance > 0
                          ? 'bg-red-50 border-red-200'
                          : currentStudent.balance < 0
                          ? 'bg-green-50 border-green-200'
                          : 'bg-gray-50 border-gray-200'
                      )}
                    >
                      <p
                        className={cn(
                          'text-xs mb-1 font-medium',
                          currentStudent.balance > 0
                            ? 'text-red-600'
                            : currentStudent.balance < 0
                            ? 'text-green-600'
                            : 'text-gray-600'
                        )}
                      >
                        {currentStudent.balance > 0
                          ? 'Outstanding'
                          : currentStudent.balance < 0
                          ? 'Advance Payment'
                          : 'Fully Paid'}
                      </p>
                      <p
                        className={cn(
                          'text-xl font-bold',
                          currentStudent.balance > 0
                            ? 'text-red-900'
                            : currentStudent.balance < 0
                            ? 'text-green-900'
                            : 'text-gray-900'
                        )}
                      >
                        {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: 'USD',
                        }).format(Math.abs(currentStudent.balance || 0))}
                      </p>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="amountPaid" className="text-sm font-medium">
                      Amount Paid *
                    </Label>
                    <Input
                      id="amountPaid"
                      type="number"
                      placeholder="0.00"
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      disabled={loading}
                      step="0.01"
                      min="0"
                      className="mt-2"
                    />
                  </div>

                  <Button
                    onClick={handleRecordPayment}
                    disabled={loading || !amountPaid}
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Recording Payment...
                      </>
                    ) : (
                      'Record Payment'
                    )}
                  </Button>
                </div>
              </div>

              {currentStudent.payments && currentStudent.payments.length > 0 && (
                <div className="border-t border-border pt-6">
                  <h4 className="font-semibold text-foreground mb-4">
                    Payment History
                  </h4>
                  <div className="space-y-2">
                    {(currentStudent.payments as any[]).map((payment, index) => (
                      <div
                        key={index}
                        className="flex justify-between items-center p-3 bg-muted rounded-lg"
                      >
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {new Intl.NumberFormat('en-US', {
                              style: 'currency',
                              currency: 'USD',
                            }).format(payment.amount)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            By: {payment.recordedBy}
                          </p>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(payment.date).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* Billing History Tab */}
          <TabsContent value="billing">
            <BillingHistory studentId={student.id} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
