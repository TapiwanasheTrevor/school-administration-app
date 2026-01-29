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
  query,
  orderBy,
} from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Trash2, CheckCircle } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import Link from 'next/link';

interface TripFee {
  id: string;
  name: string;
  amount: number;
  assignedClasses: string[];
  description?: string;
  createdAt?: any;
}

export default function TripFeesPage() {
  const { userData } = useAuth();
  const [tripFees, setTripFees] = useState<TripFee[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [availableClasses, setAvailableClasses] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    description: '',
  });

  // Fetch available classes
  useEffect(() => {
    const fetchClasses = async () => {
      if (!userData?.schoolId) return;

      setLoadingClasses(true);
      try {
        const classesRef = collection(db, 'schools', userData.schoolId, 'classes');
        const snapshot = await getDocs(classesRef);

        const classList = snapshot.docs.map(doc => doc.data().name as string);

        // Sort classes
        classList.sort((a, b) => {
          const numA = parseInt(a.match(/\d+/)?.[0] || '999');
          const numB = parseInt(b.match(/\d+/)?.[0] || '999');
          if (numA !== numB) return numA - numB;
          return a.localeCompare(b);
        });

        setAvailableClasses(classList);
      } catch (err) {
        console.error('Error fetching classes:', err);
        // Fallback to default classes if fetch fails
        setAvailableClasses(['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6']);
      } finally {
        setLoadingClasses(false);
      }
    };

    fetchClasses();
  }, [userData?.schoolId]);

  // Fetch trip fees
  useEffect(() => {
    const fetchTripFees = async () => {
      if (!userData?.schoolId) return;

      try {
        const tripFeesRef = collection(
          db,
          'schools',
          userData.schoolId,
          'tripFees'
        );
        const q = query(tripFeesRef, orderBy('createdAt', 'desc'));
        const snapshot = await getDocs(q);
        const fees = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as TripFee));

        setTripFees(fees);
      } catch (err) {
        console.error('Error fetching trip fees:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTripFees();
  }, [userData?.schoolId]);

  const handleAddTripFee = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!formData.name || !formData.amount || selectedClasses.length === 0) {
      setError('Please fill in all required fields and select at least one class');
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

      const tripFeesRef = collection(
        db,
        'schools',
        userData.schoolId,
        'tripFees'
      );
      await addDoc(tripFeesRef, {
        name: formData.name,
        amount: parseFloat(formData.amount),
        assignedClasses: selectedClasses,
        description: formData.description || '',
        createdAt: Timestamp.now(),
      });

      setSuccess(true);
      setFormData({ name: '', amount: '', description: '' });
      setSelectedClasses([]);

      // Refresh list
      const q = query(tripFeesRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const fees = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as TripFee));
      setTripFees(fees);

      setTimeout(() => setSuccess(false), 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to add trip fee');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTripFee = async (tripFeeId: string) => {
    if (!userData?.schoolId) return;

    try {
      const tripFeeRef = doc(
        db,
        'schools',
        userData.schoolId,
        'tripFees',
        tripFeeId
      );
      await deleteDoc(tripFeeRef);

      setTripFees((prev) => prev.filter((f) => f.id !== tripFeeId));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to delete trip fee');
    }
  };

  const toggleClass = (className: string) => {
    setSelectedClasses((prev) =>
      prev.includes(className)
        ? prev.filter((c) => c !== className)
        : [...prev, className]
    );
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
          Trip Fees Management
        </h1>
        <p className="text-muted-foreground">
          Create and assign trip fees to specific classes
        </p>
      </div>

      <Tabs defaultValue="create" className="space-y-6">
        <TabsList>
          <TabsTrigger value="create">Create Trip Fee</TabsTrigger>
          <TabsTrigger value="manage">Manage Trip Fees</TabsTrigger>
        </TabsList>

        {/* Create Tab */}
        <TabsContent value="create">
          <Card className="p-6 max-w-2xl">
            <h2 className="text-2xl font-bold text-foreground mb-6">
              Add New Trip Fee
            </h2>

            {success && (
              <Alert className="mb-6 bg-green-50 border-green-200 text-green-800">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>Trip fee added successfully!</AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleAddTripFee} className="space-y-6">
              <div>
                <Label htmlFor="name" className="text-sm font-medium">
                  Trip Name *
                </Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="e.g., Science Museum Visit, Sports Day"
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
                  Amount per Student (USD) *
                </Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="50.00"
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
                  placeholder="Trip details and destination"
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

              {/* Class Selection */}
              <div>
                <Label className="text-sm font-medium mb-4 block">
                  Assign to Classes *
                </Label>
                {loadingClasses ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Loading classes...</span>
                  </div>
                ) : availableClasses.length === 0 ? (
                  <Alert className="border-orange-200 bg-orange-50">
                    <AlertDescription className="text-orange-800">
                      No classes found. Please <Link href="/dashboard/classes" className="underline font-semibold">create classes</Link> first.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    {availableClasses.map((cls) => (
                      <div key={cls} className="flex items-center space-x-2">
                        <Checkbox
                          id={cls}
                          checked={selectedClasses.includes(cls)}
                          onCheckedChange={() => toggleClass(cls)}
                          disabled={saving}
                        />
                        <label
                          htmlFor={cls}
                          className="text-sm cursor-pointer text-foreground"
                        >
                          {cls}
                        </label>
                      </div>
                    ))}
                  </div>
                )}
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
                  'Add Trip Fee'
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
                Existing Trip Fees
              </h2>

              {error && (
                <Alert variant="destructive" className="mb-6">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert className="mb-6 bg-green-50 border-green-200 text-green-800">
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>Trip fee deleted successfully!</AlertDescription>
                </Alert>
              )}

              {tripFees.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No trip fees created yet
                </p>
              ) : (
                <div className="space-y-4">
                  {tripFees.map((tripFee) => (
                    <Card key={tripFee.id} className="p-6 border-l-4 border-l-accent">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-foreground">
                            {tripFee.name}
                          </h3>
                          {tripFee.description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {tripFee.description}
                            </p>
                          )}
                          <div className="mt-4 flex flex-wrap gap-2">
                            {tripFee.assignedClasses.map((cls) => (
                              <span
                                key={cls}
                                className="px-3 py-1 bg-accent text-accent-foreground rounded-full text-xs font-semibold"
                              >
                                {cls}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="text-right ml-4">
                          <p className="text-3xl font-bold text-primary">
                            {new Intl.NumberFormat('en-US', {
                              style: 'currency',
                              currency: 'USD',
                            }).format(tripFee.amount)}
                          </p>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteTripFee(tripFee.id)}
                            className="text-red-600 hover:bg-red-100 mt-3"
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
