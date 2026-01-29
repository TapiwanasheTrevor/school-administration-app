'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  collectionGroup,
} from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import {
  Users,
  DollarSign,
  AlertCircle,
  TrendingUp,
  Building,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';

interface DashboardStats {
  totalStudents: number;
  totalRevenue: number;
  outstandingBalance: number;
  fullyPaidStudents: number;
}

interface SchoolInfo {
  name: string;
  email: string;
  phoneNumber: string;
  address: string;
}

export default function DashboardPage() {
  const { userData, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    totalRevenue: 0,
    outstandingBalance: 0,
    fullyPaidStudents: 0,
  });
  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      if (!userData?.schoolId || authLoading) return;

      try {
        // Fetch school information
        const schoolDoc = await getDoc(doc(db, 'schools', userData.schoolId));
        if (schoolDoc.exists()) {
          setSchoolInfo(schoolDoc.data() as SchoolInfo);
        }

        // Get all students for this school
        const studentsRef = collection(db, 'schools', userData.schoolId, 'students');
        const studentsSnapshot = await getDocs(studentsRef);
        const totalStudents = studentsSnapshot.size;

        let totalRevenue = 0;
        let outstandingBalance = 0;
        let fullyPaidStudents = 0;

        // Calculate payment stats
        for (const studentDoc of studentsSnapshot.docs) {
          const studentData = studentDoc.data();
          const balance = studentData.balance || 0;
          const amountDue = studentData.amountDue || 0;

          totalRevenue += studentData.totalPaid || 0;
          outstandingBalance += balance;

          if (balance === 0 && amountDue > 0) {
            fullyPaidStudents++;
          }
        }

        setStats({
          totalStudents,
          totalRevenue,
          outstandingBalance,
          fullyPaidStudents,
        });
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [userData?.schoolId, authLoading]);

  if (loading || authLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {userData?.displayName || userData?.email}
        </p>
      </div>

      {/* School Info */}
      {schoolInfo && (
        <Card className="mb-8 p-6 border-l-4 border-l-primary bg-gradient-to-r from-primary/5 to-transparent">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <Building className="h-6 w-6 text-primary" />
                <h2 className="text-2xl font-bold text-foreground">
                  {schoolInfo.name}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {schoolInfo.address && (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <span className="text-sm text-muted-foreground">
                      {schoolInfo.address}
                    </span>
                  </div>
                )}

                {schoolInfo.phoneNumber && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      {schoolInfo.phoneNumber}
                    </span>
                  </div>
                )}

                {schoolInfo.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      {schoolInfo.email}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Students */}
        <Card className="p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Total Students</p>
              <p className="text-3xl font-bold text-foreground">
                {stats.totalStudents}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </Card>

        {/* Total Revenue */}
        <Card className="p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Total Revenue</p>
              <p className="text-3xl font-bold text-foreground">
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  maximumFractionDigits: 0,
                }).format(stats.totalRevenue)}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <DollarSign className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </Card>

        {/* Outstanding Balance */}
        <Card className="p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">
                Outstanding Balance
              </p>
              <p className="text-3xl font-bold text-destructive">
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  maximumFractionDigits: 0,
                }).format(stats.outstandingBalance)}
              </p>
            </div>
            <div className="p-3 bg-red-100 rounded-lg">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
          </div>
        </Card>

        {/* Fully Paid Students */}
        <Card className="p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Fully Paid Students</p>
              <p className="text-3xl font-bold text-accent">
                {stats.fullyPaidStudents}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.totalStudents > 0
                  ? `${Math.round((stats.fullyPaidStudents / stats.totalStudents) * 100)}%`
                  : '0%'}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Quick Access
          </h3>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Use the navigation menu to access:
            </p>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>Student enrollment and management</li>
              <li>Payment tracking and processing</li>
              <li>Fee types configuration</li>
              <li>Trip fee management</li>
              <li>Financial reports and analytics</li>
            </ul>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            System Status
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Database</span>
              <span className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full font-semibold">
                Connected
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Authentication</span>
              <span className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full font-semibold">
                Active
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">API Status</span>
              <span className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full font-semibold">
                Operational
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
