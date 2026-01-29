'use client';

import React from "react"

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
  Timestamp,
} from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Trash2, CheckCircle } from 'lucide-react';

interface FeeType {
  id: string;
  name: string;
  amount: number;
  description?: string;
  billingFrequency: 'monthly' | 'termly';
  isActive: boolean;
  createdAt?: any;
}

export default function FeeTypesPage() {
  const { userData } = useAuth();
  const [feeTypes, setFeeTypes] = useState<FeeType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    description: '',
    billingFrequency: 'termly' as 'monthly' | 'termly',
  });

  useEffect(() => {
    const fetchFeeTypes = async () => {
      if (!userData?.schoolId) return;

      try {
        const feesRef = collection(db, 'schools', userData.schoolId, 'fees');
        const snapshot = await getDocs(feesRef);
        const fees = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as FeeType));

        setFeeTypes(fees);
      } catch (err) {
        console.error('Error fetching fee types:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchFeeTypes();
  }, [userData?.schoolId]);

  const handleAddFeeType = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!formData.name || !formData.amount) {
      setError('Please fill in all required fields');
      return;
    }

    if (parseFloat(formData.amount) <= 0) {
      setError('Amount must be greater than 0');
      return;
    }

    setSaving(true);

    try {
      if (!userData?.schoolId) {
        setError('School ID not found');
        return;
      }

      const feesRef = collection(db, 'schools', userData.schoolId, 'fees');
      await addDoc(feesRef, {
        name: formData.name,
        amount: parseFloat(formData.amount),
        description: formData.description || '',
        billingFrequency: formData.billingFrequency,
        isActive: true,
        createdAt: Timestamp.now(),
      });

      setSuccess(true);
      setFormData({ name: '', amount: '', description: '', billingFrequency: 'termly' });

      // Refresh list
      const snapshot = await getDocs(feesRef);
      const fees = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as FeeType));
      setFeeTypes(fees);

      setTimeout(() => setSuccess(false), 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to add fee type');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFeeType = async (feeId: string) => {
    if (!userData?.schoolId) return;

    try {
      const feeRef = doc(db, 'schools', userData.schoolId, 'fees', feeId);
      await deleteDoc(feeRef);

      setFeeTypes((prev) => prev.filter((f) => f.id !== feeId));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to delete fee type');
    }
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Fee Types Management
        </h1>
        <p className="text-muted-foreground">
          Create and manage school fee types (Day, Boarding, etc.)
        </p>
      </div>

      <Tabs defaultValue="create" className="space-y-6">
        <TabsList>
          <TabsTrigger value="create">Create Fee Type</TabsTrigger>
          <TabsTrigger value="manage">Manage Fee Types</TabsTrigger>
        </TabsList>

        {/* Create Tab */}
        <TabsContent value="create">
          <Card className="p-6 max-w-2xl">
            <h2 className="text-2xl font-bold text-foreground mb-6">
              Add New Fee Type
            </h2>

            {success && (
              <Alert className="mb-6 bg-green-50 border-green-200 text-green-800">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>Fee type added successfully!</AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleAddFeeType} className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-sm font-medium">
                  Fee Type Name *
                </Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="e.g., Day, Boarding, Extra Lessons"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  disabled={saving}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="amount" className="text-sm font-medium">
                  Amount (USD) *
                </Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="1000.00"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, amount: e.target.value }))
                  }
                  disabled={saving}
                  step="0.01"
                  min="0"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="description" className="text-sm font-medium">
                  Description
                </Label>
                <Input
                  id="description"
                  type="text"
                  placeholder="Optional description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  disabled={saving}
                  className="mt-2"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">
                  Billing Frequency *
                </Label>
                <div className="flex gap-4 mt-2">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="billingFrequency"
                      value="termly"
                      checked={formData.billingFrequency === 'termly'}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          billingFrequency: 'termly',
                        }))
                      }
                      disabled={saving}
                      className="h-4 w-4"
                    />
                    <span>Termly</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="billingFrequency"
                      value="monthly"
                      checked={formData.billingFrequency === 'monthly'}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          billingFrequency: 'monthly',
                        }))
                      }
                      disabled={saving}
                      className="h-4 w-4"
                    />
                    <span>Monthly</span>
                  </label>
                </div>
              </div>

              <Button
                type="submit"
                disabled={saving}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground mt-6"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding...
                  </>
                ) : (
                  'Add Fee Type'
                )}
              </Button>
            </form>
          </Card>
        </TabsContent>

        {/* Manage Tab */}
        <TabsContent value="manage">
          <Card>
            <div className="p-6">
              <h2 className="text-2xl font-bold text-foreground mb-6">
                Existing Fee Types
              </h2>

              {error && (
                <Alert variant="destructive" className="mb-6">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert className="mb-6 bg-green-50 border-green-200 text-green-800">
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>Fee type deleted successfully!</AlertDescription>
                </Alert>
              )}

              {feeTypes.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No fee types created yet
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-border bg-muted">
                      <TableHead>Fee Type</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Billing Frequency</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {feeTypes.map((fee) => (
                      <TableRow key={fee.id} className="border-border">
                        <TableCell className="font-semibold">
                          {fee.name}
                        </TableCell>
                        <TableCell>
                          {new Intl.NumberFormat('en-US', {
                            style: 'currency',
                            currency: 'USD',
                          }).format(fee.amount)}
                        </TableCell>
                        <TableCell>
                          <span className="capitalize">{fee.billingFrequency || 'termly'}</span>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {fee.description || '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteFeeType(fee.id)}
                            className="text-red-600 hover:bg-red-100"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
