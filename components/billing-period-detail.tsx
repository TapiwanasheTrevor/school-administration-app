'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { BillingPeriod } from '@/lib/types/billing';

interface BillingPeriodDetailProps {
  period: BillingPeriod;
}

export function BillingPeriodDetail({ period }: BillingPeriodDetailProps) {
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
        className={
          status === 'paid'
            ? 'bg-green-500 hover:bg-green-600'
            : status === 'partial'
            ? 'bg-yellow-500 hover:bg-yellow-600'
            : ''
        }
      >
        {config.label}
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle>{period.periodIdentifier}</CardTitle>
            <CardDescription>
              {formatDate(period.periodStart)} - {formatDate(period.periodEnd)}
            </CardDescription>
          </div>
          {getStatusBadge(period.status)}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Fee Type</p>
            <p className="text-base">{period.feeTypeName}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Period Type</p>
            <p className="text-base capitalize">{period.periodType}</p>
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Base Amount</span>
            <span className="font-medium">{formatCurrency(period.baseAmount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Previous Balance</span>
            <span className="font-medium">{formatCurrency(period.previousBalance)}</span>
          </div>
          <Separator />
          <div className="flex justify-between">
            <span className="font-semibold">Total Due</span>
            <span className="font-semibold">{formatCurrency(period.totalDue)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-green-600">Total Paid</span>
            <span className="font-medium text-green-600">
              {formatCurrency(period.totalPaid)}
            </span>
          </div>
          <Separator />
          <div className="flex justify-between items-center">
            <span className="text-lg font-bold">Balance</span>
            <span className="text-lg font-bold text-red-600">
              {formatCurrency(period.balance)}
            </span>
          </div>
        </div>

        {period.payments.length > 0 && (
          <>
            <Separator />
            <div className="space-y-3">
              <h4 className="font-semibold">Payments ({period.payments.length})</h4>
              {period.payments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between p-3 bg-muted rounded-md"
                >
                  <div className="space-y-1">
                    <p className="font-medium">{formatCurrency(payment.amount)}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(payment.date)} via {payment.method}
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

        <div className="pt-2">
          <p className="text-xs text-muted-foreground">
            Billed on {formatDate(period.billedAt)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
