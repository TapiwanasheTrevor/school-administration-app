'use client';

import React from "react"

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import { collection, addDoc, Timestamp, getDocs, doc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { StudentPaymentDialog } from './student-payment-dialog';
import { BillingPeriod } from '@/lib/types/billing';

interface FeeType {
  id: string;
  name: string;
  amount: number;
  description?: string;
  billingFrequency?: 'monthly' | 'termly';
  isActive?: boolean;
}

interface StudentFormData {
  firstName: string;
  lastName: string;
  birthDate: string;
  entryNumber: string;
  parentFullName: string;
  parentCellphone: string;
  houseAddress: string;
  class: string;
  feeType: string;
  billingPeriod: string;
}

interface EnrolledStudent {
  id: string;
  fullName: string;
  entryNumber: string;
  class: string;
  feeType: string;
  billingPeriod: string;
  amountDue: number;
  totalPaid: number;
  balance: number;
}

interface StudentEnrollmentFormProps {
  onSuccess?: () => void;
}

export function StudentEnrollmentForm({ onSuccess }: StudentEnrollmentFormProps) {
  const { userData } = useAuth();
  const [loading, setLoading] = useState(false);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingFeeTypes, setLoadingFeeTypes] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [classes, setClasses] = useState<string[]>([]);
  const [feeTypes, setFeeTypes] = useState<FeeType[]>([]);
  const [selectedFeeAmount, setSelectedFeeAmount] = useState(0);
  const [enrolledStudent, setEnrolledStudent] = useState<EnrolledStudent | null>(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);

  const [formData, setFormData] = useState<StudentFormData>({
    firstName: '',
    lastName: '',
    birthDate: '',
    entryNumber: '',
    parentFullName: '',
    parentCellphone: '',
    houseAddress: '',
    class: '',
    feeType: '',
    billingPeriod: 'term',
  });

  // Fetch classes from Firestore
  useEffect(() => {
    if (userData?.schoolId) {
      fetchClasses();
      fetchFeeTypes();
    }
  }, [userData?.schoolId]);

  const fetchClasses = async () => {
    if (!userData?.schoolId) return;

    setLoadingClasses(true);
    try {
      const classesRef = collection(db, 'schools', userData.schoolId, 'classes');
      const snapshot = await getDocs(classesRef);

      const classList = snapshot.docs.map(doc => doc.data().name as string);

      // Sort classes
      classList.sort((a, b) => {
        const numA = parseInt(a.match(/\d+/)?.[0] || '999');
        const numB = parseInt(b.match(/\d+/)?.[0] || '999');
        if (numA !== numB) return numA - numB;
        return a.localeCompare(b);
      });

      setClasses(classList);
    } catch (err) {
      console.error('Error fetching classes:', err);
      setClasses(['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6']);
    } finally {
      setLoadingClasses(false);
    }
  };

  const fetchFeeTypes = async () => {
    if (!userData?.schoolId) return;

    setLoadingFeeTypes(true);
    try {
      const feesRef = collection(db, 'schools', userData.schoolId, 'fees');
      const snapshot = await getDocs(feesRef);

      const feeTypesList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as FeeType));

      setFeeTypes(feeTypesList);
    } catch (err) {
      console.error('Error fetching fee types:', err);
    } finally {
      setLoadingFeeTypes(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: keyof StudentFormData
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const handleClassChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      class: value,
    }));
  };

  const handleFeeTypeChange = (value: string) => {
    const selectedFee = feeTypes.find(f => f.name === value);
    setFormData((prev) => ({
      ...prev,
      feeType: value,
    }));
    setSelectedFeeAmount(selectedFee?.amount || 0);
  };

  const handleBillingPeriodChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      billingPeriod: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validate form
    if (
      !formData.firstName ||
      !formData.lastName ||
      !formData.entryNumber ||
      !formData.parentFullName ||
      !formData.parentCellphone ||
      !formData.class ||
      !formData.feeType ||
      !formData.billingPeriod
    ) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);

    try {
      if (!userData?.schoolId) {
        setError('School ID not found');
        return;
      }

      const selectedFee = feeTypes.find(f => f.name === formData.feeType);
      if (!selectedFee) {
        setError('Invalid fee type selected');
        return;
      }

      // Add student to Firestore
      const studentsRef = collection(
        db,
        'schools',
        userData.schoolId,
        'students'
      );

      const billingFrequency = selectedFee.billingFrequency || 'termly';

      const studentData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        fullName: `${formData.firstName} ${formData.lastName}`,
        birthDate: formData.birthDate || null,
        entryNumber: formData.entryNumber,
        parentFullName: formData.parentFullName,
        parentCellphone: formData.parentCellphone,
        houseAddress: formData.houseAddress,
        class: formData.class,
        feeType: formData.feeType,
        feeTypeId: selectedFee.id,
        feeAmount: selectedFee.amount,
        billingFrequency: billingFrequency,
        billingPeriod: formData.billingPeriod,
        enrollmentDate: Timestamp.now(),
        status: 'active',
        isActive: true,

        // Summary fields
        totalLifetimePaid: 0,
        totalLifetimeDue: selectedFee.amount,
        overallBalance: selectedFee.amount,

        // Legacy fields (backward compatibility)
        amountDue: selectedFee.amount,
        balance: selectedFee.amount,
        totalPaid: 0,
        payments: [],
        lastPaymentDate: null,
      };

      const docRef = await addDoc(studentsRef, studentData);

      // Create initial billing period
      const now = new Date();
      const enrollmentPeriod: Omit<BillingPeriod, 'id'> = {
        periodType: billingFrequency === 'termly' ? 'term' : 'month',
        periodIdentifier: 'Initial Enrollment',
        periodStart: Timestamp.now(),
        periodEnd: Timestamp.fromDate(new Date(now.getFullYear(), now.getMonth() + 3, now.getDate())), // 3 months default
        baseAmount: selectedFee.amount,
        previousBalance: 0,
        totalDue: selectedFee.amount,
        totalPaid: 0,
        balance: selectedFee.amount,
        feeTypeName: selectedFee.name,
        feeTypeId: selectedFee.id,
        status: 'pending',
        billedAt: Timestamp.now(),
        payments: [],
      };

      const billingPeriodsRef = collection(
        db,
        'schools',
        userData.schoolId,
        'students',
        docRef.id,
        'billingPeriods'
      );
      await addDoc(billingPeriodsRef, enrollmentPeriod);

      // Prepare enrolled student data for payment dialog
      const newStudent: EnrolledStudent = {
        id: docRef.id,
        fullName: studentData.fullName,
        entryNumber: studentData.entryNumber,
        class: studentData.class,
        feeType: studentData.feeType,
        billingPeriod: studentData.billingPeriod,
        amountDue: studentData.amountDue,
        totalPaid: 0,
        balance: studentData.balance,
      };

      setEnrolledStudent(newStudent);
      setSuccess(true);

      // Reset form
      setFormData({
        firstName: '',
        lastName: '',
        birthDate: '',
        entryNumber: '',
        parentFullName: '',
        parentCellphone: '',
        houseAddress: '',
        class: '',
        feeType: '',
        billingPeriod: 'term',
      });
      setSelectedFeeAmount(0);

      // Show payment dialog after 1 second
      setTimeout(() => {
        setShowPaymentDialog(true);
        setSuccess(false);
      }, 1000);

    } catch (err: any) {
      console.error('Error enrolling student:', err);
      setError(err.message || 'Failed to enroll student');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentDialogClose = () => {
    setShowPaymentDialog(false);
    setEnrolledStudent(null);
    if (onSuccess) {
      onSuccess();
    }
  };

  return (
    <>
      <Card className="p-6 max-w-2xl">
        <h2 className="text-2xl font-bold text-foreground mb-6">Enroll New Student</h2>

        {success && (
          <Alert className="mb-6 bg-green-50 border-green-200 text-green-800">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>Student enrolled successfully! Opening payment dialog...</AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Student Information */}
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Student Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName" className="text-sm font-medium">
                  First Name *
                </Label>
                <Input
                  id="firstName"
                  type="text"
                  placeholder="John"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange(e, 'firstName')}
                  disabled={loading}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="lastName" className="text-sm font-medium">
                  Last Name *
                </Label>
                <Input
                  id="lastName"
                  type="text"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChange={(e) => handleInputChange(e, 'lastName')}
                  disabled={loading}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="birthDate" className="text-sm font-medium">
                  Date of Birth
                </Label>
                <Input
                  id="birthDate"
                  type="date"
                  value={formData.birthDate}
                  onChange={(e) => handleInputChange(e, 'birthDate')}
                  disabled={loading}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="entryNumber" className="text-sm font-medium">
                  Entry Number *
                </Label>
                <Input
                  id="entryNumber"
                  type="text"
                  placeholder="ENT-001"
                  value={formData.entryNumber}
                  onChange={(e) => handleInputChange(e, 'entryNumber')}
                  disabled={loading}
                  className="mt-2"
                />
              </div>
            </div>
          </div>

          {/* Class & Fee Assignment */}
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Class & Fee Assignment
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="class" className="text-sm font-medium">
                  Class *
                </Label>
                <Select value={formData.class} onValueChange={handleClassChange} disabled={loading || loadingClasses}>
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder={loadingClasses ? "Loading classes..." : "Select class"} />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.length === 0 ? (
                      <div className="p-2 text-sm text-muted-foreground">
                        No classes found. <Link href="/dashboard/classes" className="text-primary underline">Create classes</Link>
                      </div>
                    ) : (
                      classes.map((cls) => (
                        <SelectItem key={cls} value={cls}>
                          {cls}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {classes.length === 0 && !loadingClasses && (
                  <p className="text-xs text-orange-600 mt-1">
                    Please <Link href="/dashboard/classes" className="underline">create classes</Link> first
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="feeType" className="text-sm font-medium">
                  Fee Type *
                </Label>
                <Select value={formData.feeType} onValueChange={handleFeeTypeChange} disabled={loading || loadingFeeTypes}>
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder={loadingFeeTypes ? "Loading fee types..." : "Select fee type"} />
                  </SelectTrigger>
                  <SelectContent>
                    {feeTypes.length === 0 ? (
                      <div className="p-2 text-sm text-muted-foreground">
                        No fee types found. <Link href="/dashboard/fee-types" className="text-primary underline">Create fee types</Link>
                      </div>
                    ) : (
                      feeTypes.map((fee) => (
                        <SelectItem key={fee.id} value={fee.name}>
                          {fee.name} - ${fee.amount.toFixed(2)}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {feeTypes.length === 0 && !loadingFeeTypes && (
                  <p className="text-xs text-orange-600 mt-1">
                    Please <Link href="/dashboard/fee-types" className="underline">create fee types</Link> first
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="billingPeriod" className="text-sm font-medium">
                  Billing Period *
                </Label>
                <Select value={formData.billingPeriod} onValueChange={handleBillingPeriodChange} disabled={loading}>
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder="Select billing period" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="term">Per Term</SelectItem>
                    <SelectItem value="month">Per Month</SelectItem>
                    <SelectItem value="semester">Per Semester</SelectItem>
                    <SelectItem value="year">Per Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {selectedFeeAmount > 0 && (
                <div className="flex items-end">
                  <div className="w-full">
                    <Label className="text-sm font-medium">
                      Amount to Bill
                    </Label>
                    <div className="mt-2 p-3 bg-primary/10 border border-primary/20 rounded-md">
                      <p className="text-2xl font-bold text-primary">
                        ${selectedFeeAmount.toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize">
                        per {formData.billingPeriod}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Parent Information */}
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Parent/Guardian Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="parentFullName" className="text-sm font-medium">
                  Full Name *
                </Label>
                <Input
                  id="parentFullName"
                  type="text"
                  placeholder="Jane Doe"
                  value={formData.parentFullName}
                  onChange={(e) => handleInputChange(e, 'parentFullName')}
                  disabled={loading}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="parentCellphone" className="text-sm font-medium">
                  Cell Phone Number *
                </Label>
                <Input
                  id="parentCellphone"
                  type="tel"
                  placeholder="+1 234 567 8900"
                  value={formData.parentCellphone}
                  onChange={(e) => handleInputChange(e, 'parentCellphone')}
                  disabled={loading}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="houseAddress" className="text-sm font-medium">
                  House Address
                </Label>
                <Input
                  id="houseAddress"
                  type="text"
                  placeholder="123 Main St, City"
                  value={formData.houseAddress}
                  onChange={(e) => handleInputChange(e, 'houseAddress')}
                  disabled={loading}
                  className="mt-2"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-3 pt-6 border-t border-border">
            <Button
              type="submit"
              disabled={loading || feeTypes.length === 0 || classes.length === 0}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enrolling...
                </>
              ) : (
                'Enroll Student'
              )}
            </Button>
            <Button
              type="reset"
              variant="outline"
              disabled={loading}
              onClick={() => {
                setFormData({
                  firstName: '',
                  lastName: '',
                  birthDate: '',
                  entryNumber: '',
                  parentFullName: '',
                  parentCellphone: '',
                  houseAddress: '',
                  class: '',
                  feeType: '',
                  billingPeriod: 'term',
                });
                setSelectedFeeAmount(0);
              }}
            >
              Clear Form
            </Button>
          </div>
        </form>
      </Card>

      {/* Payment Dialog */}
      {enrolledStudent && userData?.schoolId && (
        <StudentPaymentDialog
          isOpen={showPaymentDialog}
          onClose={handlePaymentDialogClose}
          student={enrolledStudent}
          schoolId={userData.schoolId}
          onPaymentSuccess={() => {
            // Refresh the student list
            if (onSuccess) {
              onSuccess();
            }
          }}
        />
      )}
    </>
  );
}
