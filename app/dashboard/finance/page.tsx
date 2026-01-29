'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import { collection, getDocs, Timestamp } from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Download, DollarSign, Users, TrendingUp, Search, Printer, Filter, Receipt as ReceiptIcon, Calendar } from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { cn } from '@/lib/utils';
import { receiptService, Receipt } from '@/lib/services/receipt-service';

interface Student {
  id: string;
  fullName: string;
  class: string;
  entryNumber: string;
  amountDue: number;
  totalPaid: number;
  balance: number;
  feeType?: string;
  billingPeriod?: string;
  payments?: Array<{
    amount: number;
    date: string;
    recordedBy: string;
  }>;
}

interface FinanceStats {
  totalStudents: number;
  totalRevenue: number;
  totalOutstanding: number;
  fullyPaidCount: number;
  pendingCount: number;
  totalExpected: number;
  collectionRate: number;
}

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function FinancePage() {
  const { userData } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Date range filters (default to current year)
  const currentYear = new Date().getFullYear();
  const [startDate, setStartDate] = useState(new Date(currentYear, 0, 1).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date(currentYear, 11, 31).toISOString().split('T')[0]);

  // Receipt filters
  const [receiptSearch, setReceiptSearch] = useState('');
  const [receiptStartDate, setReceiptStartDate] = useState(new Date(currentYear, 0, 1).toISOString().split('T')[0]);
  const [receiptEndDate, setReceiptEndDate] = useState(new Date(currentYear, 11, 31).toISOString().split('T')[0]);

  const [stats, setStats] = useState<FinanceStats>({
    totalStudents: 0,
    totalRevenue: 0,
    totalOutstanding: 0,
    fullyPaidCount: 0,
    pendingCount: 0,
    totalExpected: 0,
    collectionRate: 0,
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!userData?.schoolId) return;

      try {
        // Fetch students
        const studentsRef = collection(db, 'schools', userData.schoolId, 'students');
        const snapshot = await getDocs(studentsRef);
        const studentsList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as Student));

        setStudents(studentsList);

        // Fetch receipts
        const receiptsList = await receiptService.getSchoolReceipts(userData.schoolId);
        setReceipts(receiptsList);

        // Calculate statistics
        let totalRevenue = 0;
        let totalOutstanding = 0;
        let fullyPaidCount = 0;
        let pendingCount = 0;
        let totalExpected = 0;

        studentsList.forEach((student) => {
          totalRevenue += student.totalPaid || 0;
          totalOutstanding += student.balance > 0 ? student.balance : 0;
          totalExpected += student.amountDue || 0;

          if (student.balance === 0 && student.amountDue > 0) {
            fullyPaidCount++;
          } else if (student.balance > 0) {
            pendingCount++;
          }
        });
        const collectionRate = totalExpected > 0 ? Math.round((totalRevenue / totalExpected) * 100) : 0;

        setStats({
          totalStudents: studentsList.length,
          totalRevenue,
          totalOutstanding,
          fullyPaidCount,
          pendingCount,
          totalExpected,
          collectionRate,
        });
      } catch (error) {
        console.error('Error fetching finance data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [userData?.schoolId]);

  // Get unique classes
  const classes = useMemo(() => {
    const uniqueClasses = new Set(students.map(s => s.class));
    return Array.from(uniqueClasses).sort();
  }, [students]);

  // Filter students
  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const matchesSearch = searchTerm === '' ||
        student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.entryNumber.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesClass = selectedClass === 'all' || student.class === selectedClass;

      const matchesStatus = statusFilter === 'all' ||
        (statusFilter === 'paid' && student.balance === 0) ||
        (statusFilter === 'outstanding' && student.balance > 0);

      return matchesSearch && matchesClass && matchesStatus;
    });
  }, [students, searchTerm, selectedClass, statusFilter]);

  // Filter students by date (for detailed report with date filtering)
  const dateFilteredStudents = useMemo(() => {
    if (!startDate || !endDate) return filteredStudents;

    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    return filteredStudents.filter(student => {
      // Filter based on payments within date range
      if (student.payments && student.payments.length > 0) {
        return student.payments.some(payment => {
          const paymentDate = new Date(payment.date);
          return paymentDate >= start && paymentDate <= end;
        });
      }
      return true; // Include students with no payments
    });
  }, [filteredStudents, startDate, endDate]);

  // Filter receipts
  const filteredReceipts = useMemo(() => {
    if (!receiptStartDate || !receiptEndDate) return receipts;

    const start = new Date(receiptStartDate);
    const end = new Date(receiptEndDate);
    end.setHours(23, 59, 59, 999);

    return receipts.filter(receipt => {
      const receiptDate = receipt.date instanceof Timestamp
        ? receipt.date.toDate()
        : new Date(receipt.date);

      const matchesDate = receiptDate >= start && receiptDate <= end;

      const matchesSearch = receiptSearch === '' ||
        receipt.studentName.toLowerCase().includes(receiptSearch.toLowerCase()) ||
        receipt.receiptNumber.toLowerCase().includes(receiptSearch.toLowerCase()) ||
        receipt.studentEntryNumber.toLowerCase().includes(receiptSearch.toLowerCase());

      return matchesDate && matchesSearch;
    });
  }, [receipts, receiptStartDate, receiptEndDate, receiptSearch]);

  // Receipt statistics
  const receiptStats = useMemo(() => {
    const totalAmount = filteredReceipts.reduce((sum, receipt) => sum + receipt.amount, 0);
    const receiptCount = filteredReceipts.length;
    const averageAmount = receiptCount > 0 ? totalAmount / receiptCount : 0;

    return { totalAmount, receiptCount, averageAmount };
  }, [filteredReceipts]);

  const byFeeType = useMemo(() => {
    const feeTypeMap: { [key: string]: number } = {};
    students.forEach((student) => {
      const type = student.feeType || 'Unassigned';
      feeTypeMap[type] = (feeTypeMap[type] || 0) + (student.totalPaid || 0);
    });
    return Object.entries(feeTypeMap).map(([name, value]) => ({ name, value }));
  }, [students]);

  const byClass = useMemo(() => {
    const classMap: { [key: string]: { collected: number; outstanding: number } } = {};
    students.forEach((student) => {
      if (!classMap[student.class]) {
        classMap[student.class] = { collected: 0, outstanding: 0 };
      }
      classMap[student.class].collected += student.totalPaid || 0;
      classMap[student.class].outstanding += student.balance > 0 ? student.balance : 0;
    });
    return Object.entries(classMap).map(([name, values]) => ({
      name,
      ...values,
    }));
  }, [students]);

  const handleExportCSV = () => {
    const csvContent = [
      ['Student Name', 'Entry Number', 'Class', 'Fee Type', 'Billing Period', 'Amount Due', 'Total Paid', 'Balance', 'Status'],
      ...filteredStudents.map((s) => [
        s.fullName,
        s.entryNumber,
        s.class,
        s.feeType || 'N/A',
        s.billingPeriod || 'N/A',
        s.amountDue,
        s.totalPaid,
        s.balance,
        s.balance === 0 ? 'Fully Paid' : 'Outstanding',
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finance-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between print:mb-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Financial Reports
          </h1>
          <p className="text-muted-foreground">
            Real-time financial overview and analytics
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button onClick={handlePrint} variant="outline" className="gap-2">
            <Printer className="h-4 w-4" />
            Print
          </Button>
          <Button onClick={handleExportCSV} variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Key Metrics Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 print:mb-4">
        <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-blue-700">Total Students</p>
            <Users className="h-5 w-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-blue-900">{stats.totalStudents}</p>
          <p className="text-xs text-blue-600 mt-2">
            {stats.fullyPaidCount} paid · {stats.pendingCount} pending
          </p>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-green-700">Total Collected</p>
            <TrendingUp className="h-5 w-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-green-900">
            {new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: 'USD',
              maximumFractionDigits: 0,
            }).format(stats.totalRevenue)}
          </p>
          <p className="text-xs text-green-600 mt-2">
            of ${stats.totalExpected.toLocaleString()} expected
          </p>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-orange-700">Outstanding</p>
            <DollarSign className="h-5 w-5 text-orange-600" />
          </div>
          <p className="text-3xl font-bold text-orange-900">
            {new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: 'USD',
              maximumFractionDigits: 0,
            }).format(stats.totalOutstanding)}
          </p>
          <p className="text-xs text-orange-600 mt-2">
            {stats.pendingCount} students with balance
          </p>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-purple-700">Collection Rate</p>
            <TrendingUp className="h-5 w-5 text-purple-600" />
          </div>
          <p className="text-3xl font-bold text-purple-900">{stats.collectionRate}%</p>
          <div className="mt-2 bg-purple-200 rounded-full h-2">
            <div
              className="bg-purple-600 h-2 rounded-full transition-all"
              style={{ width: `${stats.collectionRate}%` }}
            />
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="print:hidden">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="detailed">Detailed Report</TabsTrigger>
          <TabsTrigger value="receipts">Receipts ({filteredReceipts.length})</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue by Fee Type */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-primary" />
                Revenue by Fee Type
              </h3>
              {byFeeType.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={byFeeType}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) =>
                        `${entry.name}: $${entry.value.toLocaleString()}`
                      }
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {byFeeType.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) =>
                        new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: 'USD',
                        }).format(value as number)
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-muted-foreground text-center py-12">No data available</p>
              )}
            </Card>

            {/* Collection by Class */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Collection by Class</h3>
              {byClass.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={byClass}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip
                      formatter={(value) =>
                        new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: 'USD',
                        }).format(value as number)
                      }
                    />
                    <Legend />
                    <Bar dataKey="collected" fill="#10b981" name="Collected" />
                    <Bar dataKey="outstanding" fill="#ef4444" name="Outstanding" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-muted-foreground text-center py-12">No data available</p>
              )}
            </Card>
          </div>
        </TabsContent>

        {/* Detailed Report Tab */}
        <TabsContent value="detailed" className="space-y-6">
          {/* Filters */}
          <Card className="p-4 print:hidden">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-sm mb-2 block">Search Student</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Name or entry number..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label className="text-sm mb-2 block">Filter by Class</Label>
                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Classes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Classes</SelectItem>
                    {classes.map((cls) => (
                      <SelectItem key={cls} value={cls}>
                        {cls}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm mb-2 block">Filter by Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="paid">Fully Paid</SelectItem>
                    <SelectItem value="outstanding">Outstanding</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Date Range Filter */}
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm mb-2 block flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Start Date
                </Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <Label className="text-sm mb-2 block flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  End Date
                </Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {dateFilteredStudents.length} of {students.length} students
              </p>
              {(searchTerm || selectedClass !== 'all' || statusFilter !== 'all') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedClass('all');
                    setStatusFilter('all');
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </Card>

          {/* Detailed Table */}
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">Student Payment Details</h3>
              {dateFilteredStudents.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  {students.length === 0 ? 'No student data available' : 'No students match your filters'}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border bg-muted">
                        <TableHead>Student Name</TableHead>
                        <TableHead>Entry #</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Fee Type</TableHead>
                        <TableHead>Period</TableHead>
                        <TableHead className="text-right">Amount Due</TableHead>
                        <TableHead className="text-right">Paid</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dateFilteredStudents.map((student) => (
                        <TableRow key={student.id} className="border-border">
                          <TableCell className="font-semibold">
                            {student.fullName}
                          </TableCell>
                          <TableCell className="text-sm">{student.entryNumber}</TableCell>
                          <TableCell>{student.class}</TableCell>
                          <TableCell className="text-sm">
                            {student.feeType || 'Not Assigned'}
                          </TableCell>
                          <TableCell className="text-sm capitalize">
                            {student.billingPeriod || 'N/A'}
                          </TableCell>
                          <TableCell className="text-right">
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
                          <TableCell className="text-right">
                            <span
                              className={cn(
                                'font-semibold',
                                student.balance > 0
                                  ? 'text-red-600'
                                  : student.balance < 0
                                  ? 'text-green-600'
                                  : 'text-green-600'
                              )}
                            >
                              {new Intl.NumberFormat('en-US', {
                                style: 'currency',
                                currency: 'USD',
                              }).format(Math.abs(student.balance))}
                            </span>
                            {student.balance < 0 && (
                              <p className="text-xs text-green-600 mt-1">Advance</p>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={cn(
                                'px-3 py-1 rounded-full text-xs font-semibold',
                                student.balance === 0
                                  ? 'bg-green-100 text-green-700'
                                  : student.balance < 0
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-red-100 text-red-700'
                              )}
                            >
                              {student.balance === 0
                                ? 'Paid'
                                : student.balance < 0
                                ? 'Advance'
                                : 'Outstanding'}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Receipts Tab */}
        <TabsContent value="receipts" className="space-y-6">
          {/* Receipt Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-blue-700">Total Receipts</p>
                <ReceiptIcon className="h-5 w-5 text-blue-600" />
              </div>
              <p className="text-3xl font-bold text-blue-900">{receiptStats.receiptCount}</p>
              <p className="text-xs text-blue-600 mt-2">
                {receiptStartDate} to {receiptEndDate}
              </p>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-green-700">Total Amount</p>
                <DollarSign className="h-5 w-5 text-green-600" />
              </div>
              <p className="text-3xl font-bold text-green-900">
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  maximumFractionDigits: 0,
                }).format(receiptStats.totalAmount)}
              </p>
              <p className="text-xs text-green-600 mt-2">
                Collected via receipts
              </p>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-purple-700">Average Amount</p>
                <TrendingUp className="h-5 w-5 text-purple-600" />
              </div>
              <p className="text-3xl font-bold text-purple-900">
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  maximumFractionDigits: 0,
                }).format(receiptStats.averageAmount)}
              </p>
              <p className="text-xs text-purple-600 mt-2">
                Per receipt
              </p>
            </Card>
          </div>

          {/* Receipt Filters */}
          <Card className="p-4 print:hidden">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-sm mb-2 block">Search Receipt</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Receipt #, student name..."
                    value={receiptSearch}
                    onChange={(e) => setReceiptSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label className="text-sm mb-2 block flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Start Date
                </Label>
                <Input
                  type="date"
                  value={receiptStartDate}
                  onChange={(e) => setReceiptStartDate(e.target.value)}
                />
              </div>

              <div>
                <Label className="text-sm mb-2 block flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  End Date
                </Label>
                <Input
                  type="date"
                  value={receiptEndDate}
                  onChange={(e) => setReceiptEndDate(e.target.value)}
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {filteredReceipts.length} of {receipts.length} receipts
              </p>
              {receiptSearch && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setReceiptSearch('')}
                >
                  Clear Search
                </Button>
              )}
            </div>
          </Card>

          {/* Receipts Table */}
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <ReceiptIcon className="h-5 w-5 text-primary" />
                Receipt History
              </h3>
              {filteredReceipts.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  {receipts.length === 0 ? 'No receipts available' : 'No receipts match your filters'}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border bg-muted">
                        <TableHead>Receipt #</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Student Name</TableHead>
                        <TableHead>Entry #</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredReceipts.map((receipt) => {
                        const receiptDate = receipt.date instanceof Timestamp
                          ? receipt.date.toDate()
                          : new Date(receipt.date);

                        return (
                          <TableRow key={receipt.id} className="border-border">
                            <TableCell className="font-mono text-sm font-semibold">
                              {receipt.receiptNumber}
                            </TableCell>
                            <TableCell className="text-sm">
                              {receiptDate.toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })}
                              <br />
                              <span className="text-xs text-muted-foreground">
                                {receiptDate.toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </TableCell>
                            <TableCell className="font-semibold">
                              {receipt.studentName}
                            </TableCell>
                            <TableCell className="text-sm">
                              {receipt.studentEntryNumber}
                            </TableCell>
                            <TableCell className="text-sm">
                              {receipt.studentClass}
                            </TableCell>
                            <TableCell className="text-right font-semibold text-green-600">
                              {new Intl.NumberFormat('en-US', {
                                style: 'currency',
                                currency: 'USD',
                              }).format(receipt.amount)}
                            </TableCell>
                            <TableCell>
                              <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full capitalize">
                                {receipt.paymentMethod.replace('_', ' ')}
                              </span>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {receipt.paymentReference || '-'}
                            </TableCell>
                            <TableCell className="text-right">
                              <span className={cn(
                                'font-semibold',
                                receipt.newBalance > 0 ? 'text-red-600' : 'text-green-600'
                              )}>
                                {new Intl.NumberFormat('en-US', {
                                  style: 'currency',
                                  currency: 'USD',
                                }).format(receipt.newBalance)}
                              </span>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Payment Status Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Fully Paid', value: stats.fullyPaidCount },
                      { name: 'Outstanding', value: stats.pendingCount },
                    ]}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    <Cell fill="#10b981" />
                    <Cell fill="#ef4444" />
                  </Pie>
                  <Tooltip formatter={(value) => `${value} students`} />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Financial Summary</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-4 border-b">
                  <span className="text-muted-foreground">Total Expected Revenue</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                    }).format(stats.totalExpected)}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b">
                  <span className="text-muted-foreground">Total Collected</span>
                  <span className="text-2xl font-bold text-green-600">
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                    }).format(stats.totalRevenue)}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b">
                  <span className="text-muted-foreground">Total Outstanding</span>
                  <span className="text-2xl font-bold text-red-600">
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                    }).format(stats.totalOutstanding)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Collection Efficiency</span>
                  <span className="text-2xl font-bold text-purple-600">
                    {stats.collectionRate}%
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          .print\\:hidden {
            display: none !important;
          }
          .print\\:mb-4 {
            margin-bottom: 1rem !important;
          }
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>
    </div>
  );
}
