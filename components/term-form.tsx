'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Timestamp } from 'firebase/firestore';
import { Term } from '@/lib/types/billing';
import { termService } from '@/lib/services/term-service';
import { useAuth } from '@/lib/auth-context';
import { toast } from 'sonner';

interface TermFormProps {
  onSuccess?: () => void;
  editTerm?: Term;
}

export function TermForm({ onSuccess, editTerm }: TermFormProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: editTerm?.name || '',
    termNumber: editTerm?.termNumber || 1,
    academicYear: editTerm?.academicYear || new Date().getFullYear().toString(),
    startDate: editTerm?.startDate
      ? new Date(editTerm.startDate.toMillis()).toISOString().split('T')[0]
      : '',
    endDate: editTerm?.endDate
      ? new Date(editTerm.endDate.toMillis()).toISOString().split('T')[0]
      : '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user?.schoolId) {
      toast.error('No school ID found');
      return;
    }

    // Validation
    if (!formData.name || !formData.startDate || !formData.endDate) {
      toast.error('Please fill in all required fields');
      return;
    }

    const startDate = new Date(formData.startDate);
    const endDate = new Date(formData.endDate);

    if (endDate <= startDate) {
      toast.error('End date must be after start date');
      return;
    }

    setLoading(true);

    try {
      if (editTerm) {
        // Update existing term
        await termService.updateTerm(user.schoolId, editTerm.id, {
          name: formData.name,
          termNumber: formData.termNumber,
          academicYear: formData.academicYear,
          startDate: Timestamp.fromDate(startDate),
          endDate: Timestamp.fromDate(endDate),
        });
        toast.success('Term updated successfully');
      } else {
        // Create new term
        await termService.createTerm(user.schoolId, {
          name: formData.name,
          termNumber: formData.termNumber,
          academicYear: formData.academicYear,
          startDate: Timestamp.fromDate(startDate),
          endDate: Timestamp.fromDate(endDate),
        });
        toast.success('Term created successfully');
      }

      // Reset form
      if (!editTerm) {
        setFormData({
          name: '',
          termNumber: 1,
          academicYear: new Date().getFullYear().toString(),
          startDate: '',
          endDate: '',
        });
      }

      onSuccess?.();
    } catch (error) {
      console.error('Error saving term:', error);
      toast.error(editTerm ? 'Failed to update term' : 'Failed to create term');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{editTerm ? 'Edit Term' : 'Create New Term'}</CardTitle>
        <CardDescription>
          {editTerm ? 'Update term information' : 'Add a new academic term to the system'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Term Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Term 1 2024"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="termNumber">Term Number *</Label>
              <Input
                id="termNumber"
                type="number"
                min="1"
                max="3"
                value={formData.termNumber}
                onChange={(e) =>
                  setFormData({ ...formData, termNumber: parseInt(e.target.value) })
                }
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="academicYear">Academic Year *</Label>
            <Input
              id="academicYear"
              value={formData.academicYear}
              onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
              placeholder="e.g., 2024"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date *</Label>
              <Input
                id="startDate"
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="endDate">End Date *</Label>
              <Input
                id="endDate"
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                required
              />
            </div>
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Saving...' : editTerm ? 'Update Term' : 'Create Term'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
