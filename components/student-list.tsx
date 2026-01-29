'use client';

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import {
  collection,
  getDocs,
  query,
  orderBy,
  QueryConstraint,
} from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Search, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  entryNumber: string;
  parentCellphone: string;
  class: string;
  balance: number;
  amountDue: number;
  totalPaid: number;
  feeType?: string;
}

interface StudentListProps {
  onSelectStudent?: (student: Student) => void;
  showActions?: boolean;
}

export function StudentList({ onSelectStudent, showActions = false }: StudentListProps) {
  const { userData } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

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

        const constraints: QueryConstraint[] = [orderBy('enrollmentDate', 'desc')];
        const q = query(studentsRef, ...constraints);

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

  // Search and filter logic
  const filteredStudents = useMemo(() => {
    if (!searchTerm) return students;

    const term = searchTerm.toLowerCase();
    return students.filter(
      (student) =>
        student.fullName.toLowerCase().includes(term) ||
        student.firstName.toLowerCase().includes(term) ||
        student.lastName.toLowerCase().includes(term) ||
        student.entryNumber.toLowerCase().includes(term) ||
        student.parentCellphone.includes(term)
    );
  }, [students, searchTerm]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name, entry number, or phone..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Results Count */}
      <p className="text-sm text-muted-foreground">
        {filteredStudents.length} of {students.length} students
      </p>

      {/* Table */}
      <Card>
        {filteredStudents.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-muted-foreground">
              {searchTerm
                ? 'No students found matching your search'
                : 'No students enrolled yet'}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted">
                <TableHead>Student Name</TableHead>
                <TableHead>Entry Number</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Status</TableHead>
                {showActions && <TableHead>Action</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.map((student) => (
                <TableRow
                  key={student.id}
                  className="hover:bg-muted/50 cursor-pointer border-border"
                  onClick={() => onSelectStudent?.(student)}
                >
                  <TableCell>
                    <div>
                      <p className="font-semibold text-foreground">
                        {student.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {student.parentCellphone}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {student.entryNumber}
                  </TableCell>
                  <TableCell className="text-sm">{student.class}</TableCell>
                  <TableCell>
                    <div className="text-right">
                      <p
                        className={cn(
                          'font-semibold text-sm',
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
                      </p>
                      {student.balance > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Outstanding
                        </p>
                      )}
                      {student.balance < 0 && (
                        <p className="text-xs text-green-600">
                          Paid in Advance
                        </p>
                      )}
                      {student.balance === 0 && (
                        <p className="text-xs text-muted-foreground">
                          Fully Paid
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        'px-2 py-1 rounded text-xs font-semibold',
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
                        : 'Pending'}
                    </span>
                  </TableCell>
                  {showActions && (
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectStudent?.(student);
                        }}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
