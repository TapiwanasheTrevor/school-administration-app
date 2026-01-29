'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Term, BillingJob } from '@/lib/types/billing';
import { termService } from '@/lib/services/term-service';
import { autoBillingService } from '@/lib/services/auto-billing-service';
import { useAuth } from '@/lib/auth-context';
import { toast } from 'sonner';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export function BillingTrigger() {
  const { user } = useAuth();
  const [terms, setTerms] = useState<Term[]>([]);
  const [selectedTerm, setSelectedTerm] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [result, setResult] = useState<BillingJob | null>(null);

  useEffect(() => {
    loadTerms();
  }, [user?.schoolId]);

  const loadTerms = async () => {
    if (!user?.schoolId) return;

    try {
      const fetchedTerms = await termService.getTerms(user.schoolId);
      setTerms(fetchedTerms);
    } catch (error) {
      console.error('Error loading terms:', error);
      toast.error('Failed to load terms');
    }
  };

  const previewTermBilling = async () => {
    if (!user?.schoolId || !selectedTerm) return;

    setPreviewLoading(true);
    try {
      const studentsRef = collection(db, 'schools', user.schoolId, 'students');
      const q = query(
        studentsRef,
        where('isActive', '==', true),
        where('billingFrequency', '==', 'termly')
      );
      const snapshot = await getDocs(q);
      setPreviewCount(snapshot.size);
    } catch (error) {
      console.error('Error previewing billing:', error);
      toast.error('Failed to preview billing');
    } finally {
      setPreviewLoading(false);
    }
  };

  const previewMonthlyBilling = async () => {
    if (!user?.schoolId || !selectedMonth || !selectedYear) return;

    setPreviewLoading(true);
    try {
      const studentsRef = collection(db, 'schools', user.schoolId, 'students');
      const q = query(
        studentsRef,
        where('isActive', '==', true),
        where('billingFrequency', '==', 'monthly')
      );
      const snapshot = await getDocs(q);
      setPreviewCount(snapshot.size);
    } catch (error) {
      console.error('Error previewing billing:', error);
      toast.error('Failed to preview billing');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleTermBilling = async () => {
    if (!user?.schoolId || !selectedTerm || !user.email) return;

    const term = terms.find((t) => t.id === selectedTerm);
    if (!term) return;

    setLoading(true);
    setResult(null);

    try {
      const job = await autoBillingService.generateTermBills(
        user.schoolId,
        term,
        user.email
      );
      setResult(job);
      toast.success(`Successfully billed ${job.studentsBilled} students for ${term.name}`);
      setSelectedTerm('');
      setPreviewCount(null);
    } catch (error) {
      console.error('Error generating term bills:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to generate bills');
    } finally {
      setLoading(false);
    }
  };

  const handleMonthlyBilling = async () => {
    if (!user?.schoolId || !selectedMonth || !selectedYear || !user.email) return;

    setLoading(true);
    setResult(null);

    try {
      const month = parseInt(selectedMonth);
      const year = parseInt(selectedYear);

      const job = await autoBillingService.generateMonthlyBills(
        user.schoolId,
        year,
        month,
        user.email
      );
      setResult(job);
      toast.success(`Successfully billed ${job.studentsBilled} students for ${job.periodIdentifier}`);
      setSelectedMonth('');
      setPreviewCount(null);
    } catch (error) {
      console.error('Error generating monthly bills:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to generate bills');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedTerm) {
      previewTermBilling();
    } else {
      setPreviewCount(null);
    }
  }, [selectedTerm]);

  useEffect(() => {
    if (selectedMonth && selectedYear) {
      previewMonthlyBilling();
    } else {
      setPreviewCount(null);
    }
  }, [selectedMonth, selectedYear]);

  const months = [
    { value: '0', label: 'January' },
    { value: '1', label: 'February' },
    { value: '2', label: 'March' },
    { value: '3', label: 'April' },
    { value: '4', label: 'May' },
    { value: '5', label: 'June' },
    { value: '6', label: 'July' },
    { value: '7', label: 'August' },
    { value: '8', label: 'September' },
    { value: '9', label: 'October' },
    { value: '10', label: 'November' },
    { value: '11', label: 'December' },
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  return (
    <div className="space-y-6">
      <Tabs defaultValue="term" className="space-y-4">
        <TabsList>
          <TabsTrigger value="term">Term Billing</TabsTrigger>
          <TabsTrigger value="monthly">Monthly Billing</TabsTrigger>
        </TabsList>

        <TabsContent value="term">
          <Card>
            <CardHeader>
              <CardTitle>Generate Term Bills</CardTitle>
              <CardDescription>
                Create billing periods for all active students with termly fee types
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Select Term</Label>
                <Select value={selectedTerm} onValueChange={setSelectedTerm}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a term" />
                  </SelectTrigger>
                  <SelectContent>
                    {terms.map((term) => (
                      <SelectItem key={term.id} value={term.id}>
                        {term.name} ({term.status})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {previewLoading && (
                <Alert>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <AlertTitle>Loading preview...</AlertTitle>
                </Alert>
              )}

              {previewCount !== null && !previewLoading && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Preview</AlertTitle>
                  <AlertDescription>
                    {previewCount} active student(s) with termly billing will be billed
                  </AlertDescription>
                </Alert>
              )}

              <Button
                onClick={handleTermBilling}
                disabled={!selectedTerm || loading || previewCount === 0}
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating Bills...
                  </>
                ) : (
                  'Generate Term Bills'
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monthly">
          <Card>
            <CardHeader>
              <CardTitle>Generate Monthly Bills</CardTitle>
              <CardDescription>
                Create billing periods for all active students with monthly fee types
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Select Month</Label>
                  <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a month" />
                    </SelectTrigger>
                    <SelectContent>
                      {months.map((month) => (
                        <SelectItem key={month.value} value={month.value}>
                          {month.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Select Year</Label>
                  <Select value={selectedYear} onValueChange={setSelectedYear}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a year" />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {previewLoading && (
                <Alert>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <AlertTitle>Loading preview...</AlertTitle>
                </Alert>
              )}

              {previewCount !== null && !previewLoading && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Preview</AlertTitle>
                  <AlertDescription>
                    {previewCount} active student(s) with monthly billing will be billed
                  </AlertDescription>
                </Alert>
              )}

              <Button
                onClick={handleMonthlyBilling}
                disabled={!selectedMonth || !selectedYear || loading || previewCount === 0}
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating Bills...
                  </>
                ) : (
                  'Generate Monthly Bills'
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {result && (
        <Alert>
          <CheckCircle2 className="h-4 w-4" />
          <AlertTitle>Billing Complete</AlertTitle>
          <AlertDescription>
            <div className="mt-2 space-y-1">
              <p>Period: {result.periodIdentifier}</p>
              <p>Students Processed: {result.studentsProcessed}</p>
              <p>Students Billed: {result.studentsBilled}</p>
              <p>Status: {result.status}</p>
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
