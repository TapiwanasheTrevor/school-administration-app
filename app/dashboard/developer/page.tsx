'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { db, auth } from '@/lib/firebase';
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  addDoc,
  query,
  orderBy,
  Timestamp,
} from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Shield, AlertTriangle, CheckCircle, Plus, Building, UserPlus, Edit, DollarSign, Receipt, CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface SchoolAccount {
  id: string;
  name: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
  isActive: boolean;
  createdAt?: any;
  adminCount?: number;
  studentCount?: number;
}

interface AdminUser {
  id: string;
  schoolId: string;
  schoolName: string;
  email: string;
  displayName: string;
  role: string;
  isActive: boolean;
}

interface SchoolBill {
  id: string;
  schoolId: string;
  schoolName: string;
  amount: number;
  billingPeriod: string;
  dueDate: any;
  status: 'pending' | 'paid' | 'overdue';
  paidAt?: any;
  paidAmount?: number;
  notes?: string;
  createdAt: any;
}

export default function DeveloperPage() {
  const { userData, loading: authLoading } = useAuth();
  const [schools, setSchools] = useState<SchoolAccount[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [schoolBills, setSchoolBills] = useState<SchoolBill[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // School registration form
  const [showSchoolDialog, setShowSchoolDialog] = useState(false);
  const [schoolFormData, setSchoolFormData] = useState({
    name: '',
    email: '',
    phoneNumber: '',
    address: '',
    adminName: '',
    adminEmail: '',
    adminPassword: '',
  });

  // Admin creation form
  const [showAdminDialog, setShowAdminDialog] = useState(false);
  const [adminFormData, setAdminFormData] = useState({
    schoolId: '',
    displayName: '',
    email: '',
    password: '',
  });

  // Edit school form
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editSchoolData, setEditSchoolData] = useState<SchoolAccount | null>(null);

  // Billing form
  const [showBillDialog, setShowBillDialog] = useState(false);
  const [billFormData, setBillFormData] = useState({
    schoolId: '',
    amount: '',
    billingPeriod: '',
    dueDate: '',
    notes: '',
  });

  // Mark as paid dialog
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [selectedBill, setSelectedBill] = useState<SchoolBill | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');

  useEffect(() => {
    if (!authLoading) {
      fetchData();
    }
  }, [authLoading]);

  const fetchData = async () => {
    try {
      // Fetch all schools
      const schoolsRef = collection(db, 'schools');
      const schoolsSnapshot = await getDocs(schoolsRef);
      const schoolsList: SchoolAccount[] = [];

      for (const schoolDoc of schoolsSnapshot.docs) {
        const schoolData = schoolDoc.data();

        // Get admin count
        const adminsRef = collection(db, 'schools', schoolDoc.id, 'admins');
        const adminsSnapshot = await getDocs(adminsRef);

        // Get student count
        const studentsRef = collection(db, 'schools', schoolDoc.id, 'students');
        const studentsSnapshot = await getDocs(studentsRef);

        schoolsList.push({
          id: schoolDoc.id,
          ...schoolData,
          adminCount: adminsSnapshot.size,
          studentCount: studentsSnapshot.size,
        } as SchoolAccount);
      }

      setSchools(schoolsList);

      // Fetch all admin users
      const usersRef = collection(db, 'users');
      const q = query(usersRef, orderBy('createdAt', 'desc'));
      const usersSnapshot = await getDocs(q);

      const adminsList: AdminUser[] = [];
      for (const userDoc of usersSnapshot.docs) {
        const userData = userDoc.data();

        if (userData.isSystemAccount === true) continue;

        if (userData.role === 'school-admin' || userData.role === 'super-admin') {
          let schoolName = userData.role === 'super-admin' ? 'System' : 'Unknown School';
          if (userData.schoolId) {
            const school = schoolsList.find(s => s.id === userData.schoolId);
            if (school) schoolName = school.name;
          }

          adminsList.push({
            id: userDoc.id,
            schoolId: userData.schoolId || 'N/A',
            schoolName,
            email: userData.email,
            displayName: userData.displayName,
            role: userData.role,
            isActive: userData.isActive !== false,
          });
        }
      }

      setAdminUsers(adminsList);

      // Fetch school bills
      const billsRef = collection(db, 'schoolBills');
      const billsQuery = query(billsRef, orderBy('createdAt', 'desc'));
      const billsSnapshot = await getDocs(billsQuery);

      const billsList: SchoolBill[] = billsSnapshot.docs.map(billDoc => {
        const billData = billDoc.data();
        const school = schoolsList.find(s => s.id === billData.schoolId);

        // Determine status based on payment and due date
        let status: 'pending' | 'paid' | 'overdue' = billData.status || 'pending';
        if (status !== 'paid' && billData.dueDate) {
          const dueDate = billData.dueDate.toDate();
          if (dueDate < new Date()) {
            status = 'overdue';
          }
        }

        return {
          id: billDoc.id,
          schoolId: billData.schoolId,
          schoolName: school?.name || 'Unknown School',
          amount: billData.amount || 0,
          billingPeriod: billData.billingPeriod || '',
          dueDate: billData.dueDate,
          status,
          paidAt: billData.paidAt,
          paidAmount: billData.paidAmount,
          notes: billData.notes || '',
          createdAt: billData.createdAt,
        };
      });

      setSchoolBills(billsList);
    } catch (error) {
      console.error('Error fetching developer data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUpdating(true);

    try {
      // Validation
      if (!schoolFormData.name || !schoolFormData.adminName || !schoolFormData.adminEmail || !schoolFormData.adminPassword) {
        setError('Please fill in all required fields');
        setUpdating(false);
        return;
      }

      if (schoolFormData.adminPassword.length < 6) {
        setError('Password must be at least 6 characters');
        setUpdating(false);
        return;
      }

      // Create school account
      const schoolsRef = collection(db, 'schools');
      const schoolDoc = await addDoc(schoolsRef, {
        name: schoolFormData.name,
        email: schoolFormData.email || '',
        phoneNumber: schoolFormData.phoneNumber || '',
        address: schoolFormData.address || '',
        isActive: true,
        createdAt: Timestamp.now(),
      });

      // Create admin user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        schoolFormData.adminEmail,
        schoolFormData.adminPassword
      );

      // Add admin to school's admins subcollection
      const adminsRef = collection(db, 'schools', schoolDoc.id, 'admins');
      await addDoc(adminsRef, {
        uid: userCredential.user.uid,
        email: schoolFormData.adminEmail,
        displayName: schoolFormData.adminName,
        role: 'school-admin',
        isActive: true,
        createdAt: Timestamp.now(),
      });

      // Add admin to users collection
      const usersRef = collection(db, 'users');
      await addDoc(usersRef, {
        uid: userCredential.user.uid,
        email: schoolFormData.adminEmail,
        displayName: schoolFormData.adminName,
        schoolId: schoolDoc.id,
        role: 'school-admin',
        isActive: true,
        createdAt: Timestamp.now(),
      });

      setSuccess(true);
      setShowSchoolDialog(false);
      setSchoolFormData({
        name: '',
        email: '',
        phoneNumber: '',
        address: '',
        adminName: '',
        adminEmail: '',
        adminPassword: '',
      });

      await fetchData();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Error registering school:', err);
      if (err.code === 'auth/email-already-in-use') {
        setError('This email is already in use');
      } else {
        setError(err.message || 'Failed to register school');
      }
    } finally {
      setUpdating(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUpdating(true);

    try {
      if (!adminFormData.schoolId || !adminFormData.displayName || !adminFormData.email || !adminFormData.password) {
        setError('Please fill in all required fields');
        setUpdating(false);
        return;
      }

      if (adminFormData.password.length < 6) {
        setError('Password must be at least 6 characters');
        setUpdating(false);
        return;
      }

      // Create admin user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        adminFormData.email,
        adminFormData.password
      );

      // Add admin to school's admins subcollection
      const adminsRef = collection(db, 'schools', adminFormData.schoolId, 'admins');
      await addDoc(adminsRef, {
        uid: userCredential.user.uid,
        email: adminFormData.email,
        displayName: adminFormData.displayName,
        role: 'school-admin',
        isActive: true,
        createdAt: Timestamp.now(),
      });

      // Add admin to users collection
      const usersRef = collection(db, 'users');
      await addDoc(usersRef, {
        uid: userCredential.user.uid,
        email: adminFormData.email,
        displayName: adminFormData.displayName,
        schoolId: adminFormData.schoolId,
        role: 'school-admin',
        isActive: true,
        createdAt: Timestamp.now(),
      });

      setSuccess(true);
      setShowAdminDialog(false);
      setAdminFormData({
        schoolId: '',
        displayName: '',
        email: '',
        password: '',
      });

      await fetchData();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Error creating admin:', err);
      if (err.code === 'auth/email-already-in-use') {
        setError('This email is already in use');
      } else {
        setError(err.message || 'Failed to create admin');
      }
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSchoolData) return;

    setError(null);
    setUpdating(true);

    try {
      const schoolRef = doc(db, 'schools', editSchoolData.id);
      await updateDoc(schoolRef, {
        name: editSchoolData.name,
        email: editSchoolData.email || '',
        phoneNumber: editSchoolData.phoneNumber || '',
        address: editSchoolData.address || '',
      });

      setSuccess(true);
      setShowEditDialog(false);
      setEditSchoolData(null);

      await fetchData();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Error updating school:', err);
      setError(err.message || 'Failed to update school');
    } finally {
      setUpdating(false);
    }
  };

  const handleToggleSchoolStatus = async (schoolId: string, currentStatus: boolean) => {
    setUpdating(true);

    try {
      const schoolRef = doc(db, 'schools', schoolId);
      await updateDoc(schoolRef, {
        isActive: !currentStatus,
      });

      await fetchData();
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (error) {
      console.error('Error updating school status:', error);
    } finally {
      setUpdating(false);
    }
  };

  const handleToggleAdminStatus = async (adminId: string, currentStatus: boolean) => {
    setUpdating(true);

    try {
      const adminRef = doc(db, 'users', adminId);
      await updateDoc(adminRef, {
        isActive: !currentStatus,
      });

      await fetchData();
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (error) {
      console.error('Error updating admin status:', error);
    } finally {
      setUpdating(false);
    }
  };

  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUpdating(true);

    try {
      if (!billFormData.schoolId || !billFormData.amount || !billFormData.billingPeriod || !billFormData.dueDate) {
        setError('Please fill in all required fields');
        setUpdating(false);
        return;
      }

      const amount = parseFloat(billFormData.amount);
      if (isNaN(amount) || amount <= 0) {
        setError('Please enter a valid amount');
        setUpdating(false);
        return;
      }

      const billsRef = collection(db, 'schoolBills');
      await addDoc(billsRef, {
        schoolId: billFormData.schoolId,
        amount,
        billingPeriod: billFormData.billingPeriod,
        dueDate: Timestamp.fromDate(new Date(billFormData.dueDate)),
        status: 'pending',
        notes: billFormData.notes || '',
        createdAt: Timestamp.now(),
      });

      setSuccess(true);
      setShowBillDialog(false);
      setBillFormData({
        schoolId: '',
        amount: '',
        billingPeriod: '',
        dueDate: '',
        notes: '',
      });

      await fetchData();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Error creating bill:', err);
      setError(err.message || 'Failed to create bill');
    } finally {
      setUpdating(false);
    }
  };

  const handleMarkAsPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBill) return;

    setError(null);
    setUpdating(true);

    try {
      const amount = parseFloat(paymentAmount);
      if (isNaN(amount) || amount <= 0) {
        setError('Please enter a valid payment amount');
        setUpdating(false);
        return;
      }

      const billRef = doc(db, 'schoolBills', selectedBill.id);
      await updateDoc(billRef, {
        status: 'paid',
        paidAt: Timestamp.now(),
        paidAmount: amount,
      });

      setSuccess(true);
      setShowPaymentDialog(false);
      setSelectedBill(null);
      setPaymentAmount('');

      await fetchData();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Error marking bill as paid:', err);
      setError(err.message || 'Failed to update bill');
    } finally {
      setUpdating(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!authLoading && userData?.role !== 'super-admin') {
    return (
      <div className="p-6 md:p-8">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            You do not have permission to access this page. Only super administrators can access the developer dashboard.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">Developer Dashboard</h1>
            <p className="text-muted-foreground">
              Manage schools, admins, and system-wide settings
            </p>
          </div>
        </div>
      </div>

      {success && (
        <Alert className="mb-6 bg-green-50 border-green-200 text-green-800">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>Operation completed successfully!</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="schools" className="space-y-6">
        <TabsList>
          <TabsTrigger value="schools">
            Schools ({schools.length})
          </TabsTrigger>
          <TabsTrigger value="admins">
            Admin Users ({adminUsers.length})
          </TabsTrigger>
          <TabsTrigger value="billing">
            School Billing ({schoolBills.length})
          </TabsTrigger>
          <TabsTrigger value="analytics">System Analytics</TabsTrigger>
        </TabsList>

        {/* Schools Tab */}
        <TabsContent value="schools">
          <div className="flex justify-end mb-4">
            <Button onClick={() => setShowSchoolDialog(true)} className="gap-2">
              <Building className="h-4 w-4" />
              Register New School
            </Button>
          </div>

          <Card>
            <div className="p-6">
              <h2 className="text-2xl font-bold text-foreground mb-6">
                School Accounts
              </h2>

              {schools.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No school accounts registered
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-border bg-muted">
                      <TableHead>School Name</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>Admins</TableHead>
                      <TableHead>Students</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schools.map((school) => (
                      <TableRow key={school.id} className="border-border hover:bg-muted/50">
                        <TableCell className="font-semibold">
                          {school.name}
                        </TableCell>
                        <TableCell className="text-sm">
                          <div>{school.email || 'N/A'}</div>
                          <div className="text-muted-foreground">
                            {school.phoneNumber || 'N/A'}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {school.address || 'N/A'}
                        </TableCell>
                        <TableCell>
                          <span className="font-semibold">
                            {school.adminCount || 0}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="font-semibold">
                            {school.studentCount || 0}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              'px-3 py-1 rounded-full text-xs font-semibold',
                              school.isActive
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                            )}
                          >
                            {school.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditSchoolData(school);
                                setShowEditDialog(true);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handleToggleSchoolStatus(school.id, school.isActive)
                              }
                              disabled={updating}
                              className={cn(
                                school.isActive
                                  ? 'text-red-600 hover:bg-red-100'
                                  : 'text-green-600 hover:bg-green-100'
                              )}
                            >
                              {school.isActive ? 'Deactivate' : 'Activate'}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Admins Tab */}
        <TabsContent value="admins">
          <div className="flex justify-end mb-4">
            <Button onClick={() => setShowAdminDialog(true)} className="gap-2">
              <UserPlus className="h-4 w-4" />
              Create Admin Account
            </Button>
          </div>

          <Card>
            <div className="p-6">
              <h2 className="text-2xl font-bold text-foreground mb-6">
                Administrator Users
              </h2>

              {adminUsers.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No admin users found
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-border bg-muted">
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>School</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {adminUsers.map((admin) => (
                      <TableRow key={admin.id} className="border-border hover:bg-muted/50">
                        <TableCell className="font-semibold">
                          {admin.displayName}
                        </TableCell>
                        <TableCell className="text-sm">
                          {admin.email}
                        </TableCell>
                        <TableCell className="text-sm">
                          {admin.schoolName}
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              'px-3 py-1 rounded-full text-xs font-semibold',
                              admin.role === 'super-admin'
                                ? 'bg-purple-100 text-purple-700'
                                : 'bg-blue-100 text-blue-700'
                            )}
                          >
                            {admin.role === 'super-admin'
                              ? 'Super Admin'
                              : 'School Admin'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              'px-3 py-1 rounded-full text-xs font-semibold',
                              admin.isActive
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                            )}
                          >
                            {admin.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </TableCell>
                        <TableCell>
                          {admin.role !== 'super-admin' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handleToggleAdminStatus(admin.id, admin.isActive)
                              }
                              disabled={updating}
                              className={cn(
                                admin.isActive
                                  ? 'text-red-600 hover:bg-red-100'
                                  : 'text-green-600 hover:bg-green-100'
                              )}
                            >
                              {admin.isActive ? 'Deactivate' : 'Activate'}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* School Billing Tab */}
        <TabsContent value="billing">
          <div className="flex justify-end mb-4">
            <Button onClick={() => setShowBillDialog(true)} className="gap-2">
              <Receipt className="h-4 w-4" />
              Create New Bill
            </Button>
          </div>

          {/* Billing Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-blue-700">Total Bills</p>
                <Receipt className="h-5 w-5 text-blue-600" />
              </div>
              <p className="text-3xl font-bold text-blue-900">{schoolBills.length}</p>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-green-700">Paid Bills</p>
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <p className="text-3xl font-bold text-green-900">
                {schoolBills.filter(b => b.status === 'paid').length}
              </p>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-orange-700">Pending</p>
                <AlertTriangle className="h-5 w-5 text-orange-600" />
              </div>
              <p className="text-3xl font-bold text-orange-900">
                {schoolBills.filter(b => b.status === 'pending').length}
              </p>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-red-50 to-red-100 border-red-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-red-700">Overdue</p>
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <p className="text-3xl font-bold text-red-900">
                {schoolBills.filter(b => b.status === 'overdue').length}
              </p>
            </Card>
          </div>

          <Card>
            <div className="p-6">
              <h2 className="text-2xl font-bold text-foreground mb-6">
                School Billing Records
              </h2>

              {schoolBills.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No billing records found
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-border bg-muted">
                      <TableHead>School Name</TableHead>
                      <TableHead>Billing Period</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Paid At</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schoolBills.map((bill) => {
                      const dueDate = bill.dueDate ? bill.dueDate.toDate() : null;
                      const paidDate = bill.paidAt ? bill.paidAt.toDate() : null;

                      return (
                        <TableRow key={bill.id} className="border-border hover:bg-muted/50">
                          <TableCell className="font-semibold">
                            {bill.schoolName}
                          </TableCell>
                          <TableCell>{bill.billingPeriod}</TableCell>
                          <TableCell className="text-right font-semibold">
                            {new Intl.NumberFormat('en-US', {
                              style: 'currency',
                              currency: 'USD',
                            }).format(bill.amount)}
                          </TableCell>
                          <TableCell className="text-sm">
                            {dueDate ? dueDate.toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            }) : 'N/A'}
                          </TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'px-3 py-1 rounded-full text-xs font-semibold',
                                bill.status === 'paid'
                                  ? 'bg-green-100 text-green-700'
                                  : bill.status === 'overdue'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-orange-100 text-orange-700'
                              )}
                            >
                              {bill.status === 'paid' ? 'Paid' : bill.status === 'overdue' ? 'Overdue' : 'Pending'}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm">
                            {paidDate ? (
                              <div>
                                {paidDate.toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                })}
                                <div className="text-xs text-green-600">
                                  ${bill.paidAmount?.toFixed(2) || bill.amount.toFixed(2)}
                                </div>
                              </div>
                            ) : (
                              '-'
                            )}
                          </TableCell>
                          <TableCell>
                            {bill.status !== 'paid' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedBill(bill);
                                  setPaymentAmount(bill.amount.toString());
                                  setShowPaymentDialog(true);
                                }}
                                disabled={updating}
                                className="gap-2 text-green-600 hover:bg-green-100"
                              >
                                <CreditCard className="h-4 w-4" />
                                Mark as Paid
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Total Schools</p>
              <p className="text-3xl font-bold text-foreground">
                {schools.length}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                {schools.filter((s) => s.isActive).length} active
              </p>
            </Card>

            <Card className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Total Students</p>
              <p className="text-3xl font-bold text-blue-600">
                {schools.reduce((sum, s) => sum + (s.studentCount || 0), 0)}
              </p>
            </Card>

            <Card className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Total Admins</p>
              <p className="text-3xl font-bold text-primary">
                {adminUsers.length}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                {adminUsers.filter((a) => a.isActive).length} active
              </p>
            </Card>

            <Card className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Avg Students/School</p>
              <p className="text-3xl font-bold text-green-600">
                {schools.length > 0
                  ? Math.round(
                      schools.reduce((sum, s) => sum + (s.studentCount || 0), 0) /
                        schools.length
                    )
                  : 0}
              </p>
            </Card>
          </div>

          {/* Billing Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
            <Card className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Total Revenue (Paid)</p>
              <p className="text-3xl font-bold text-green-600">
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                }).format(
                  schoolBills
                    .filter(b => b.status === 'paid')
                    .reduce((sum, b) => sum + (b.paidAmount || b.amount), 0)
                )}
              </p>
            </Card>

            <Card className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Outstanding Amount</p>
              <p className="text-3xl font-bold text-orange-600">
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                }).format(
                  schoolBills
                    .filter(b => b.status !== 'paid')
                    .reduce((sum, b) => sum + b.amount, 0)
                )}
              </p>
            </Card>

            <Card className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Payment Rate</p>
              <p className="text-3xl font-bold text-blue-600">
                {schoolBills.length > 0
                  ? Math.round((schoolBills.filter(b => b.status === 'paid').length / schoolBills.length) * 100)
                  : 0}%
              </p>
            </Card>
          </div>

          <Card className="p-6 mt-6">
            <h3 className="text-lg font-semibold text-foreground mb-6">
              System Health
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                <span className="text-foreground font-semibold">
                  Database Connection
                </span>
                <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                  Healthy
                </span>
              </div>
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                <span className="text-foreground font-semibold">
                  Authentication Service
                </span>
                <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                  Operational
                </span>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Register School Dialog */}
      <Dialog open={showSchoolDialog} onOpenChange={setShowSchoolDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Register New School</DialogTitle>
            <DialogDescription>
              Create a new school account and its first admin user
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRegisterSchool} className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-semibold">School Information</h3>

              <div>
                <Label htmlFor="schoolName">School Name *</Label>
                <Input
                  id="schoolName"
                  value={schoolFormData.name}
                  onChange={(e) => setSchoolFormData({ ...schoolFormData, name: e.target.value })}
                  placeholder="e.g., Springfield High School"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="schoolEmail">Email</Label>
                  <Input
                    id="schoolEmail"
                    type="email"
                    value={schoolFormData.email}
                    onChange={(e) => setSchoolFormData({ ...schoolFormData, email: e.target.value })}
                    placeholder="info@school.com"
                  />
                </div>

                <div>
                  <Label htmlFor="schoolPhone">Phone Number</Label>
                  <Input
                    id="schoolPhone"
                    value={schoolFormData.phoneNumber}
                    onChange={(e) => setSchoolFormData({ ...schoolFormData, phoneNumber: e.target.value })}
                    placeholder="+1234567890"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="schoolAddress">Address</Label>
                <Input
                  id="schoolAddress"
                  value={schoolFormData.address}
                  onChange={(e) => setSchoolFormData({ ...schoolFormData, address: e.target.value })}
                  placeholder="123 Main St, City, State"
                />
              </div>
            </div>

            <div className="border-t pt-4 space-y-4">
              <h3 className="font-semibold">First Admin Account</h3>

              <div>
                <Label htmlFor="adminName">Admin Name *</Label>
                <Input
                  id="adminName"
                  value={schoolFormData.adminName}
                  onChange={(e) => setSchoolFormData({ ...schoolFormData, adminName: e.target.value })}
                  placeholder="John Doe"
                  required
                />
              </div>

              <div>
                <Label htmlFor="adminEmail">Admin Email *</Label>
                <Input
                  id="adminEmail"
                  type="email"
                  value={schoolFormData.adminEmail}
                  onChange={(e) => setSchoolFormData({ ...schoolFormData, adminEmail: e.target.value })}
                  placeholder="admin@school.com"
                  required
                />
              </div>

              <div>
                <Label htmlFor="adminPassword">Admin Password *</Label>
                <Input
                  id="adminPassword"
                  type="password"
                  value={schoolFormData.adminPassword}
                  onChange={(e) => setSchoolFormData({ ...schoolFormData, adminPassword: e.target.value })}
                  placeholder="••••••••"
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Must be at least 6 characters
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={updating} className="flex-1">
                {updating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Registering...
                  </>
                ) : (
                  'Register School'
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowSchoolDialog(false)}
                disabled={updating}
              >
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Admin Dialog */}
      <Dialog open={showAdminDialog} onOpenChange={setShowAdminDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Admin Account</DialogTitle>
            <DialogDescription>
              Create a new administrator account for a school
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateAdmin} className="space-y-4">
            <div>
              <Label htmlFor="selectSchool">School *</Label>
              <Select
                value={adminFormData.schoolId}
                onValueChange={(value) => setAdminFormData({ ...adminFormData, schoolId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a school" />
                </SelectTrigger>
                <SelectContent>
                  {schools.map((school) => (
                    <SelectItem key={school.id} value={school.id}>
                      {school.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="adminDisplayName">Full Name *</Label>
              <Input
                id="adminDisplayName"
                value={adminFormData.displayName}
                onChange={(e) => setAdminFormData({ ...adminFormData, displayName: e.target.value })}
                placeholder="John Doe"
                required
              />
            </div>

            <div>
              <Label htmlFor="adminEmailInput">Email *</Label>
              <Input
                id="adminEmailInput"
                type="email"
                value={adminFormData.email}
                onChange={(e) => setAdminFormData({ ...adminFormData, email: e.target.value })}
                placeholder="admin@school.com"
                required
              />
            </div>

            <div>
              <Label htmlFor="adminPasswordInput">Password *</Label>
              <Input
                id="adminPasswordInput"
                type="password"
                value={adminFormData.password}
                onChange={(e) => setAdminFormData({ ...adminFormData, password: e.target.value })}
                placeholder="••••••••"
                required
              />
              <p className="text-xs text-muted-foreground mt-1">
                Must be at least 6 characters
              </p>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={updating} className="flex-1">
                {updating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Admin'
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAdminDialog(false)}
                disabled={updating}
              >
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit School Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit School Information</DialogTitle>
            <DialogDescription>
              Update school details
            </DialogDescription>
          </DialogHeader>

          {editSchoolData && (
            <form onSubmit={handleUpdateSchool} className="space-y-4">
              <div>
                <Label htmlFor="editSchoolName">School Name *</Label>
                <Input
                  id="editSchoolName"
                  value={editSchoolData.name}
                  onChange={(e) => setEditSchoolData({ ...editSchoolData, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="editSchoolEmail">Email</Label>
                <Input
                  id="editSchoolEmail"
                  type="email"
                  value={editSchoolData.email || ''}
                  onChange={(e) => setEditSchoolData({ ...editSchoolData, email: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="editSchoolPhone">Phone Number</Label>
                <Input
                  id="editSchoolPhone"
                  value={editSchoolData.phoneNumber || ''}
                  onChange={(e) => setEditSchoolData({ ...editSchoolData, phoneNumber: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="editSchoolAddress">Address</Label>
                <Input
                  id="editSchoolAddress"
                  value={editSchoolData.address || ''}
                  onChange={(e) => setEditSchoolData({ ...editSchoolData, address: e.target.value })}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" disabled={updating} className="flex-1">
                  {updating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update School'
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowEditDialog(false);
                    setEditSchoolData(null);
                  }}
                  disabled={updating}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Bill Dialog */}
      <Dialog open={showBillDialog} onOpenChange={setShowBillDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create School Bill</DialogTitle>
            <DialogDescription>
              Generate a new billing invoice for a school
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBill} className="space-y-4">
            <div>
              <Label htmlFor="billSchool">School *</Label>
              <Select
                value={billFormData.schoolId}
                onValueChange={(value) => setBillFormData({ ...billFormData, schoolId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a school" />
                </SelectTrigger>
                <SelectContent>
                  {schools.filter(s => s.isActive).map((school) => (
                    <SelectItem key={school.id} value={school.id}>
                      {school.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="billingPeriod">Billing Period *</Label>
              <Input
                id="billingPeriod"
                value={billFormData.billingPeriod}
                onChange={(e) => setBillFormData({ ...billFormData, billingPeriod: e.target.value })}
                placeholder="e.g., January 2024, Q1 2024, Annual 2024"
                required
              />
            </div>

            <div>
              <Label htmlFor="billAmount">Amount (USD) *</Label>
              <Input
                id="billAmount"
                type="number"
                step="0.01"
                value={billFormData.amount}
                onChange={(e) => setBillFormData({ ...billFormData, amount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>

            <div>
              <Label htmlFor="dueDate">Due Date *</Label>
              <Input
                id="dueDate"
                type="date"
                value={billFormData.dueDate}
                onChange={(e) => setBillFormData({ ...billFormData, dueDate: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="billNotes">Notes (Optional)</Label>
              <Input
                id="billNotes"
                value={billFormData.notes}
                onChange={(e) => setBillFormData({ ...billFormData, notes: e.target.value })}
                placeholder="Additional notes or description"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={updating} className="flex-1">
                {updating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Bill...
                  </>
                ) : (
                  <>
                    <Receipt className="mr-2 h-4 w-4" />
                    Create Bill
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowBillDialog(false)}
                disabled={updating}
              >
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Mark as Paid Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Bill as Paid</DialogTitle>
            <DialogDescription>
              Record payment for this billing invoice
            </DialogDescription>
          </DialogHeader>

          {selectedBill && (
            <form onSubmit={handleMarkAsPaid} className="space-y-4">
              <div className="bg-muted p-4 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">School:</span>
                  <span className="font-semibold">{selectedBill.schoolName}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Billing Period:</span>
                  <span className="font-semibold">{selectedBill.billingPeriod}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Bill Amount:</span>
                  <span className="font-semibold">
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                    }).format(selectedBill.amount)}
                  </span>
                </div>
              </div>

              <div>
                <Label htmlFor="paymentAmount">Payment Amount (USD) *</Label>
                <Input
                  id="paymentAmount"
                  type="number"
                  step="0.01"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="0.00"
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Enter the amount received
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" disabled={updating} className="flex-1">
                  {updating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Confirm Payment
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowPaymentDialog(false);
                    setSelectedBill(null);
                    setPaymentAmount('');
                  }}
                  disabled={updating}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
