'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StudentEnrollmentForm } from '@/components/student-enrollment-form';
import { StudentList, type Student } from '@/components/student-list';
import { StudentDetailModal } from '@/components/student-detail-modal';

export default function StudentsPage() {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleEnrollmentSuccess = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Student Management
        </h1>
        <p className="text-muted-foreground">
          Enroll new students or manage existing student records
        </p>
      </div>

      <Tabs defaultValue="list" className="space-y-6">
        <TabsList>
          <TabsTrigger value="list">Student List</TabsTrigger>
          <TabsTrigger value="enroll">Enroll New Student</TabsTrigger>
        </TabsList>

        <TabsContent value="list">
          <StudentList
            key={refreshTrigger}
            onSelectStudent={setSelectedStudent}
            showActions={true}
          />
        </TabsContent>

        <TabsContent value="enroll">
          <StudentEnrollmentForm onSuccess={handleEnrollmentSuccess} />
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
            setRefreshTrigger((prev) => prev + 1);
          }}
        />
      )}
    </div>
  );
}
