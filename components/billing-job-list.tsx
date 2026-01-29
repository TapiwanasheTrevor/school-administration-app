'use client';

import { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BillingJob } from '@/lib/types/billing';
import { autoBillingService } from '@/lib/services/auto-billing-service';
import { useAuth } from '@/lib/auth-context';
import { toast } from 'sonner';

export function BillingJobList() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<BillingJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadJobs();
  }, [user?.schoolId]);

  const loadJobs = async () => {
    if (!user?.schoolId) return;

    try {
      setLoading(true);
      const fetchedJobs = await autoBillingService.getBillingJobs(user.schoolId);
      setJobs(fetchedJobs);
    } catch (error) {
      console.error('Error loading billing jobs:', error);
      toast.error('Failed to load billing history');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <p className="text-center text-muted-foreground">Loading billing history...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Billing History</CardTitle>
        <CardDescription>View past billing job executions</CardDescription>
      </CardHeader>
      <CardContent>
        {jobs.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            No billing jobs found. Generate your first bills above.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Executed At</TableHead>
                <TableHead>Executed By</TableHead>
                <TableHead>Processed</TableHead>
                <TableHead>Billed</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="font-medium">{job.periodIdentifier}</TableCell>
                  <TableCell className="capitalize">{job.jobType}</TableCell>
                  <TableCell>{formatDate(job.executedAt)}</TableCell>
                  <TableCell>{job.executedBy}</TableCell>
                  <TableCell>{job.studentsProcessed}</TableCell>
                  <TableCell>{job.studentsBilled}</TableCell>
                  <TableCell>
                    <Badge
                      variant={job.status === 'completed' ? 'default' : 'destructive'}
                      className={job.status === 'completed' ? 'bg-green-500 hover:bg-green-600' : ''}
                    >
                      {job.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
