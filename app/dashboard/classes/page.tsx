'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Plus, Trash2, Edit2, Check, X, GraduationCap } from 'lucide-react';

interface Class {
  id: string;
  name: string;
  description?: string;
  order: number;
  isActive: boolean;
  createdAt: string;
}

export default function ClassesPage() {
  const { userData } = useAuth();
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [newClassName, setNewClassName] = useState('');
  const [newClassDescription, setNewClassDescription] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  useEffect(() => {
    if (userData?.schoolId) {
      fetchClasses();
    }
  }, [userData?.schoolId]);

  const fetchClasses = async () => {
    if (!userData?.schoolId) return;

    setLoading(true);
    setError(null);

    try {
      const classesRef = collection(db, 'schools', userData.schoolId, 'classes');
      const snapshot = await getDocs(classesRef);

      const classesList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Class[];

      // Sort by order
      classesList.sort((a, b) => a.order - b.order);
      setClasses(classesList);
    } catch (err: any) {
      console.error('Error fetching classes:', err);
      setError(err.message || 'Failed to load classes');
    } finally {
      setLoading(false);
    }
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newClassName.trim()) {
      setError('Please enter a class name');
      return;
    }

    if (!userData?.schoolId) {
      setError('School ID not found');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const classesRef = collection(db, 'schools', userData.schoolId, 'classes');

      await addDoc(classesRef, {
        name: newClassName.trim(),
        description: newClassDescription.trim() || null,
        order: classes.length,
        isActive: true,
        createdAt: new Date().toISOString(),
      });

      setSuccess(`Class "${newClassName}" added successfully!`);
      setNewClassName('');
      setNewClassDescription('');
      fetchClasses();

      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      console.error('Error adding class:', err);
      setError(err.message || 'Failed to add class');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClass = async (classId: string, className: string) => {
    if (!confirm(`Are you sure you want to delete "${className}"? This action cannot be undone.`)) {
      return;
    }

    if (!userData?.schoolId) return;

    try {
      await deleteDoc(doc(db, 'schools', userData.schoolId, 'classes', classId));
      setSuccess(`Class "${className}" deleted successfully!`);
      fetchClasses();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      console.error('Error deleting class:', err);
      setError(err.message || 'Failed to delete class');
    }
  };

  const startEditing = (cls: Class) => {
    setEditingId(cls.id);
    setEditName(cls.name);
    setEditDescription(cls.description || '');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditName('');
    setEditDescription('');
  };

  const handleUpdateClass = async (classId: string) => {
    if (!editName.trim()) {
      setError('Class name cannot be empty');
      return;
    }

    if (!userData?.schoolId) return;

    try {
      await updateDoc(doc(db, 'schools', userData.schoolId, 'classes', classId), {
        name: editName.trim(),
        description: editDescription.trim() || null,
        updatedAt: new Date().toISOString(),
      });

      setSuccess('Class updated successfully!');
      cancelEditing();
      fetchClasses();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      console.error('Error updating class:', err);
      setError(err.message || 'Failed to update class');
    }
  };

  if (loading) {
    return (
      <div className="p-6 md:p-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Class Management
        </h1>
        <p className="text-muted-foreground">
          Create and manage classes for your school (e.g., ECD, Class 1A, Class 2B)
        </p>
      </div>

      {success && (
        <Alert className="mb-6 bg-green-50 border-green-200 text-green-800">
          <Check className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Add New Class Form */}
      <Card className="p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Add New Class
        </h2>
        <form onSubmit={handleAddClass} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="className">Class Name *</Label>
              <Input
                id="className"
                type="text"
                placeholder="e.g., ECD, Class 1A, Class 3B"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                disabled={saving}
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Examples: ECD, Pre-K, Class 1, Class 3A, Grade 5B
              </p>
            </div>
            <div>
              <Label htmlFor="classDescription">Description (Optional)</Label>
              <Input
                id="classDescription"
                type="text"
                placeholder="e.g., Early Childhood Development"
                value={newClassDescription}
                onChange={(e) => setNewClassDescription(e.target.value)}
                disabled={saving}
                className="mt-2"
              />
            </div>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <Plus className="mr-2 h-4 w-4" />
                Add Class
              </>
            )}
          </Button>
        </form>
      </Card>

      {/* Classes List */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <GraduationCap className="h-5 w-5" />
          Existing Classes ({classes.length})
        </h2>

        {classes.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <GraduationCap className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No classes created yet. Add your first class above.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {classes.map((cls) => (
              <div
                key={cls.id}
                className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-accent/50 transition-colors"
              >
                {editingId === cls.id ? (
                  // Edit Mode
                  <div className="flex-1 flex items-center gap-3">
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Class name"
                      className="max-w-xs"
                    />
                    <Input
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Description (optional)"
                      className="max-w-md"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => handleUpdateClass(cls.id)}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={cancelEditing}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  // View Mode
                  <>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">{cls.name}</p>
                      {cls.description && (
                        <p className="text-sm text-muted-foreground">{cls.description}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => startEditing(cls)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeleteClass(cls.id, cls.name)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
