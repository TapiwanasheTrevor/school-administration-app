'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { BillingPeriod } from '@/lib/types/billing';
import { billingService } from '@/lib/services/billing-service';
import { useAuth } from '@/lib/auth-context';
import { toast } from 'sonner';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BillingHistoryProps {
  studentId: string;
}

export function BillingHistory({ studentId }: BillingHistoryProps) {
  const { user } = useAuth();
  const [periods, setPeriods] = useState<BillingPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedPeriods, setExpandedPeriods] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadBillingPeriods();
  }, [studentId, user?.schoolId]);

  const loadBillingPeriods = async () => {
    if (!user?.schoolId || !studentId) return;

    try {
      setLoading(true);
      const fetchedPeriods = await billingService.getStudentBillingPeriods(
        user.schoolId,
        studentId
      );
      setPeriods(fetchedPeriods);
    } catch (error) {
      console.error('Error loading billing periods:', error);
      toast.error('Failed to load billing history');
    } finally {
      setLoading(false);
    }
  };

  const togglePeriod = (periodId: string) => {
    const newExpanded = new Set(expandedPeriods);
    if (newExpanded.has(periodId)) {
      newExpanded.delete(periodId);
    } else {
      newExpanded.add(periodId);
    }
    setExpandedPeriods(newExpanded);
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'KES',
    }).format(amount);
  };

  const getStatusBadge = (status: BillingPeriod['status']) => {
    const variants: Record<BillingPeriod['status'], { variant: any; label: string }> = {
      pending: { variant: 'destructive', label: 'Pending' },
      partial: { variant: 'default', label: 'Partial' },
      paid: { variant: 'default', label: 'Paid' },
    };

    const config = variants[status];
    return (
      <Badge
        variant={config.variant}
        className={status === 'paid' ? 'bg-green-500 hover:bg-green-600' : status === 'partial' ? 'bg-yellow-500 hover:bg-yellow-600' : ''}
      >
        {config.label}
      </Badge>
    );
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

  if (periods.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <p className="text-center text-muted-foreground">
            No billing periods found for this student.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {periods.map((period) => (
        <Card key={period.id}>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <CardTitle className="text-lg">{period.periodIdentifier}</CardTitle>
                <CardDescription>
                  {formatDate(period.periodStart)} - {formatDate(period.periodEnd)}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge(period.status)}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => togglePeriod(period.id)}
                >
                  {expandedPeriods.has(period.id) ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Base Amount</p>
                <p className="text-lg font-semibold">{formatCurrency(period.baseAmount)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Previous Balance</p>
                <p className="text-lg font-semibold">{formatCurrency(period.previousBalance)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Due</p>
                <p className="text-lg font-semibold">{formatCurrency(period.totalDue)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Paid</p>
                <p className="text-lg font-semibold text-green-600">
                  {formatCurrency(period.totalPaid)}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-sm text-muted-foreground">Balance</p>
                <p className="text-2xl font-bold text-red-600">{formatCurrency(period.balance)}</p>
              </div>
            </div>

            {expandedPeriods.has(period.id) && period.payments.length > 0 && (
              <>
                <Separator className="my-4" />
                <div className="space-y-2">
                  <h4 className="font-semibold">Payment History</h4>
                  {period.payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between p-2 bg-muted rounded-md"
                    >
                      <div>
                        <p className="font-medium">{formatCurrency(payment.amount)}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(payment.date)} - {payment.method}
                        </p>
                        {payment.reference && (
                          <p className="text-xs text-muted-foreground">Ref: {payment.reference}</p>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">By: {payment.recordedBy}</p>
                    </div>
                  ))}
                </div>
              </>
            )}

            {expandedPeriods.has(period.id) && period.payments.length === 0 && (
              <>
                <Separator className="my-4" />
                <p className="text-sm text-muted-foreground text-center py-4">
                  No payments recorded for this period
                </p>
              </>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
