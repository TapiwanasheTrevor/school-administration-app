'use client';

import React from "react"

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { db, auth } from '@/lib/firebase';
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  Timestamp,
  query,
  orderBy,
} from 'firebase/firestore';
import { createUserWithEmailAndPassword, deleteUser } from 'firebase/auth';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Trash2, CheckCircle } from 'lucide-react';

interface AdminAccount {
  id: string;
  email: string;
  displayName: string;
  createdAt?: any;
  role: 'school-admin';
}

export default function AdminsPage() {
  const { userData } = useAuth();
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    displayName: '',
    password: '',
    confirmPassword: '',
  });

  useEffect(() => {
    const fetchAdmins = async () => {
      if (!userData?.schoolId) return;

      try {
        const adminsRef = collection(
          db,
          'schools',
          userData.schoolId,
          'admins'
        );
        const q = query(adminsRef, orderBy('createdAt', 'desc'));
        const snapshot = await getDocs(q);
        const adminsList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as AdminAccount));

        setAdmins(adminsList);
      } catch (err) {
        console.error('Error fetching admins:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAdmins();
  }, [userData?.schoolId]);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validation
    if (!formData.email || !formData.displayName || !formData.password) {
      setError('Please fill in all required fields');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setSaving(true);

    try {
      if (!userData?.schoolId) {
        setError('School ID not found');
        setSaving(false);
        return;
      }

      // Create Firebase authentication user
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        formData.email,
        formData.password
      );

      // Add admin record to Firestore
      const adminsRef = collection(
        db,
        'schools',
        userData.schoolId,
        'admins'
      );

      await addDoc(adminsRef, {
        uid: userCredential.user.uid,
        email: formData.email,
        displayName: formData.displayName,
        role: 'school-admin',
        isActive: true,
        createdAt: Timestamp.now(),
      });

      // Also add to users collection
      const usersRef = collection(db, 'users');
      await addDoc(usersRef, {
        uid: userCredential.user.uid,
        email: formData.email,
        displayName: formData.displayName,
        schoolId: userData.schoolId,
        role: 'school-admin',
        isActive: true,
        createdAt: Timestamp.now(),
      });

      setSuccess(true);
      setFormData({
        email: '',
        displayName: '',
        password: '',
        confirmPassword: '',
      });

      // Refresh list
      const snapshot = await getDocs(adminsRef);
      const adminsList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as AdminAccount));
      setAdmins(adminsList);

      setTimeout(() => setSuccess(false), 2000);
    } catch (err: any) {
      console.error('Error adding admin:', err);
      if (err.code === 'auth/email-already-in-use') {
        setError('This email is already in use');
      } else if (err.code === 'auth/weak-password') {
        setError('Password is too weak');
      } else {
        setError(err.message || 'Failed to add admin account');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAdmin = async (adminId: string) => {
    if (!userData?.schoolId) return;

    if (!confirm('Are you sure you want to delete this admin account?')) {
      return;
    }

    try {
      const adminRef = doc(db, 'schools', userData.schoolId, 'admins', adminId);
      await deleteDoc(adminRef);

      setAdmins((prev) => prev.filter((a) => a.id !== adminId));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to delete admin account');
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
          Admin Account Management
        </h1>
        <p className="text-muted-foreground">
          Create and manage school administrator accounts
        </p>
      </div>

      <Tabs defaultValue="create" className="space-y-6">
        <TabsList>
          <TabsTrigger value="create">Create Admin</TabsTrigger>
          <TabsTrigger value="manage">Manage Admins</TabsTrigger>
        </TabsList>

        {/* Create Tab */}
        <TabsContent value="create">
          <Card className="p-6 max-w-2xl">
            <h2 className="text-2xl font-bold text-foreground mb-6">
              Create New Admin Account
            </h2>

            {success && (
              <Alert className="mb-6 bg-green-50 border-green-200 text-green-800">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>Admin account created successfully!</AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleAddAdmin} className="space-y-4">
              <div>
                <Label htmlFor="displayName" className="text-sm font-medium">
                  Full Name *
                </Label>
                <Input
                  id="displayName"
                  type="text"
                  placeholder="e.g., John Smith"
                  value={formData.displayName}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      displayName: e.target.value,
                    }))
                  }
                  disabled={saving}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="email" className="text-sm font-medium">
                  Email Address *
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@school.com"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, email: e.target.value }))
                  }
                  disabled={saving}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="password" className="text-sm font-medium">
                  Password *
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
                  }
                  disabled={saving}
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Must be at least 6 characters
                </p>
              </div>

              <div>
                <Label htmlFor="confirmPassword" className="text-sm font-medium">
                  Confirm Password *
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      confirmPassword: e.target.value,
                    }))
                  }
                  disabled={saving}
                  className="mt-2"
                />
              </div>

              <Button
                type="submit"
                disabled={saving}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground mt-6"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Admin Account'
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
                Existing Admin Accounts
              </h2>

              {error && (
                <Alert variant="destructive" className="mb-6">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert className="mb-6 bg-green-50 border-green-200 text-green-800">
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>Admin account deleted successfully!</AlertDescription>
                </Alert>
              )}

              {admins.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No admin accounts created yet
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-border bg-muted">
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {admins.map((admin) => (
                      <TableRow key={admin.id} className="border-border">
                        <TableCell className="font-semibold">
                          {admin.displayName}
                        </TableCell>
                        <TableCell>{admin.email}</TableCell>
                        <TableCell>
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                            School Admin
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {admin.createdAt
                            ? new Date(
                                admin.createdAt.toDate?.() ||
                                  admin.createdAt
                              ).toLocaleDateString()
                            : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteAdmin(admin.id)}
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
