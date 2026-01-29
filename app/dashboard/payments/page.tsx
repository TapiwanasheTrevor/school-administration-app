'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import {
  collection,
  getDocs,
  orderBy,
  query,
} from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Search, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { StudentDetailModal } from '@/components/student-detail-modal';
import { Student } from '@/components/student-list';

export default function PaymentsPage() {
  const { userData } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  useEffect(() => {
    const fetchStudents = async () => {
      if (!userData?.schoolId) return;

      try {
        const studentsRef = collection(
          db,
          'schools',
          userData.schoolId,
          'students'
        );

        const q = query(studentsRef, orderBy('enrollmentDate', 'desc'));
        const snapshot = await getDocs(q);

        const studentsList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as Student));

        setStudents(studentsList);
      } catch (error) {
        console.error('Error fetching students:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, [userData?.schoolId]);

  const filteredStudents = useMemo(() => {
    if (!searchTerm) return students;

    const term = searchTerm.toLowerCase();
    return students.filter(
      (student) =>
        student.fullName.toLowerCase().includes(term) ||
        student.firstName.toLowerCase().includes(term) ||
        student.lastName.toLowerCase().includes(term) ||
        student.parentCellphone.includes(term)
    );
  }, [students, searchTerm]);

  const pendingPayments = useMemo(() => {
    return filteredStudents.filter((s) => s.balance > 0);
  }, [filteredStudents]);

  const fullyPaidStudents = useMemo(() => {
    return filteredStudents.filter((s) => s.balance === 0 && s.amountDue > 0);
  }, [filteredStudents]);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Payment Management
        </h1>
        <p className="text-muted-foreground">
          Track and manage student payments
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6">
          <p className="text-sm text-muted-foreground mb-2">Total Outstanding</p>
          <p className="text-3xl font-bold text-red-600">
            {new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: 'USD',
              maximumFractionDigits: 0,
            }).format(
              students.reduce((sum, s) => sum + Math.max(0, s.balance), 0)
            )}
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            {pendingPayments.length} students with pending payments
          </p>
        </Card>

        <Card className="p-6">
          <p className="text-sm text-muted-foreground mb-2">Total Collected</p>
          <p className="text-3xl font-bold text-green-600">
            {new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: 'USD',
              maximumFractionDigits: 0,
            }).format(
              students.reduce((sum, s) => sum + (s.totalPaid || 0), 0)
            )}
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            {fullyPaidStudents.length} students fully paid
          </p>
        </Card>

        <Card className="p-6">
          <p className="text-sm text-muted-foreground mb-2">Total Due</p>
          <p className="text-3xl font-bold text-blue-600">
            {new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: 'USD',
              maximumFractionDigits: 0,
            }).format(
              students.reduce((sum, s) => sum + (s.amountDue || 0), 0)
            )}
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            All registered students
          </p>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">
            Pending Payments ({pendingPayments.length})
          </TabsTrigger>
          <TabsTrigger value="paid">
            Fully Paid ({fullyPaidStudents.length})
          </TabsTrigger>
          <TabsTrigger value="all">All Students ({students.length})</TabsTrigger>
        </TabsList>

        {/* Pending Tab */}
        <TabsContent value="pending">
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search students..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {pendingPayments.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">
                  All payments are up to date!
                </p>
              </Card>
            ) : (
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow className="border-border bg-muted">
                      <TableHead>Student Name</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Amount Due</TableHead>
                      <TableHead>Total Paid</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingPayments.map((student) => (
                      <TableRow
                        key={student.id}
                        className="hover:bg-muted/50 cursor-pointer border-border"
                        onClick={() => setSelectedStudent(student)}
                      >
                        <TableCell>
                          <p className="font-semibold text-foreground">
                            {student.fullName}
                          </p>
                        </TableCell>
                        <TableCell className="text-sm">
                          {student.class}
                        </TableCell>
                        <TableCell>
                          {new Intl.NumberFormat('en-US', {
                            style: 'currency',
                            currency: 'USD',
                          }).format(student.amountDue || 0)}
                        </TableCell>
                        <TableCell className="text-green-600 font-semibold">
                          {new Intl.NumberFormat('en-US', {
                            style: 'currency',
                            currency: 'USD',
                          }).format(student.totalPaid || 0)}
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-semibold">
                            {new Intl.NumberFormat('en-US', {
                              style: 'currency',
                              currency: 'USD',
                            }).format(student.balance)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="flex items-center gap-1 text-red-600">
                            <AlertCircle className="h-4 w-4" />
                            Outstanding
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Paid Tab */}
        <TabsContent value="paid">
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search students..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {fullyPaidStudents.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">
                  No fully paid students yet
                </p>
              </Card>
            ) : (
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow className="border-border bg-muted">
                      <TableHead>Student Name</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Amount Due</TableHead>
                      <TableHead className="text-right">Total Paid</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fullyPaidStudents.map((student) => (
                      <TableRow
                        key={student.id}
                        className="hover:bg-muted/50 cursor-pointer border-border"
                        onClick={() => setSelectedStudent(student)}
                      >
                        <TableCell>
                          <p className="font-semibold text-foreground">
                            {student.fullName}
                          </p>
                        </TableCell>
                        <TableCell className="text-sm">
                          {student.class}
                        </TableCell>
                        <TableCell>
                          {new Intl.NumberFormat('en-US', {
                            style: 'currency',
                            currency: 'USD',
                          }).format(student.amountDue || 0)}
                        </TableCell>
                        <TableCell className="text-right text-green-600 font-semibold">
                          {new Intl.NumberFormat('en-US', {
                            style: 'currency',
                            currency: 'USD',
                          }).format(student.totalPaid || 0)}
                        </TableCell>
                        <TableCell>
                          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                            Fully Paid
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* All Tab */}
        <TabsContent value="all">
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search students..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Card>
              <Table>
                <TableHeader>
                  <TableRow className="border-border bg-muted">
                    <TableHead>Student Name</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Amount Due</TableHead>
                    <TableHead>Total Paid</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map((student) => (
                    <TableRow
                      key={student.id}
                      className="hover:bg-muted/50 cursor-pointer border-border"
                      onClick={() => setSelectedStudent(student)}
                    >
                      <TableCell>
                        <p className="font-semibold text-foreground">
                          {student.fullName}
                        </p>
                      </TableCell>
                      <TableCell className="text-sm">{student.class}</TableCell>
                      <TableCell>
                        {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: 'USD',
                        }).format(student.amountDue || 0)}
                      </TableCell>
                      <TableCell className="text-green-600 font-semibold">
                        {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: 'USD',
                        }).format(student.totalPaid || 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        <span
                          className={cn(
                            'px-3 py-1 rounded-full text-sm font-semibold',
                            student.balance > 0
                              ? 'bg-red-100 text-red-700'
                              : 'bg-green-100 text-green-700'
                          )}
                        >
                          {new Intl.NumberFormat('en-US', {
                            style: 'currency',
                            currency: 'USD',
                          }).format(student.balance)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            'px-3 py-1 rounded-full text-xs font-semibold',
                            student.balance > 0
                              ? 'bg-red-100 text-red-700'
                              : 'bg-green-100 text-green-700'
                          )}
                        >
                          {student.balance > 0 ? 'Pending' : 'Paid'}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <StudentDetailModal
          student={selectedStudent}
          isOpen={!!selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onPaymentSuccess={() => {
            setSelectedStudent(null);
            // Refresh students data
            window.location.reload();
          }}
        />
      )}
    </div>
  );
}
